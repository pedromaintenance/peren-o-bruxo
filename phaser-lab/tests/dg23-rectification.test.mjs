import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {DG23_SCHEMA,THRESHOLDS,classifyDG23,createDG23,previewDG23,rectifyDG23,publicDG23} from '../src/alchemy-rectification-dg23.js';
import {createDG22} from '../src/alchemy-transformation-dg22.js';
import {createDG21} from '../src/alchemy-permanence-dg21.js';
import {createDG20} from '../src/equipment-treatments-dg20.js';
import {createDG19} from '../src/alchemy-delivery-dg19.js';
import {createDG18} from '../src/alchemy-conditions-dg18.js';
import {createDG16Bench,brewDG16,resolveDG16} from '../src/alchemy-bench-dg16.js';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup} from '../src/progress.js';
import {clockPosition} from '../src/carcaca-time.js';
const ref='e651f0aaa1e6881cc0123435e59de24717ae200d';
const gitJSON=p=>JSON.parse(execFileSync('git',['show',ref+':'+p],{maxBuffer:20*1024*1024}));
const equipment=gitJSON('data/contratos-identidade-equipamentos-v1.json'),combos=gitJSON('data/catalogo-combos-alquimicos.json');
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)]));
const c=buildCatalogs(data),copy=x=>JSON.parse(JSON.stringify(x));
const impure=['ing-blisterwort','ing-canis-root','ing-daedra-heart','ing-dragon-s-tongue'];
const triple=['ing-blisterwort','ing-butterfly-wing','ing-daedra-heart','ing-dragon-s-tongue'];
const health=['ing-blue-mountain-flower','ing-butterfly-wing'];
const lab=s=>s.transformation.permanence.equipment.delivery.lab;
function setup(pairs=[impure],skill=85,credits=10,catalog=c){
 const raw=newClassicState();raw.hp=50;raw.bag={...raw.bag,...Object.fromEntries(pairs.flat().map(id=>[id,4]))};
 let b=createDG16Bench(stageFromClassic(raw,catalog));
 pairs.forEach((ingredients,i)=>{b=brewDG16(b,catalog,combos,{txId:'flask-'+i,ingredients}).next;});
 b.envelope.character.skills.alquimia=Math.ceil((skill-1)**2/4);
 const s=createDG22(createDG21(createDG20(createDG19(createDG18(b)),equipment,[]),equipment),equipment);
 return createDG23(s,equipment,combos,credits);
}
const cmd=(p={})=>({txId:'one',preparation:'preparo-dg16-flask-0',context:'exploration',threshold:75,learned:true,instrument:true,scores:{aumentar_carisma:12,diminuir_forca:8},dominant:'aumentar_carisma',secondary:'diminuir_forca',cost:3,minutes:15,outcome:'success',...p});
const preview=(s,p={},catalog=c)=>previewDG23(s,equipment,catalog,combos,cmd(p));
const rectify=(s,p={},catalog=c)=>rectifyDG23(s,equipment,catalog,combos,cmd(p));
const confirmed=(s,p={},catalog=c)=>{const q=preview(s,p,catalog);assert.equal(q.ready,true);return {...p,confirmation:q.confirmation};};
const deny=(s,fn,pattern)=>{const old=JSON.stringify(s);assert.throws(fn,pattern);assert.equal(JSON.stringify(s),old);};
test('Canonical impure mixture retains every activated effect; reversed ingredients are equivalent',()=>{
 const m=resolveDG16(c.curadoria_ingredientes,combos,impure);
 assert.deepEqual(m.effects.map(e=>e.id),['aumentar_carisma','diminuir_forca']);
 assert.equal(m.classification.kind,'impuro');
 assert.deepEqual(m,resolveDG16(c.curadoria_ingredientes,combos,[...impure].reverse()));
 assert.deepEqual(classifyDG23(m.effects,combos),m.classification);
 const vector=ids=>ids.map(id=>({id}));
 assert.equal(classifyDG23(vector(['aumentar_carisma','aumentar_ilusao']),combos).name,'Poção da Fada');
 assert.equal(classifyDG23(vector(['aumentar_carisma','aumentar_ilusao','diminuir_forca']),combos).kind,'impuro');
 assert.equal(classifyDG23(vector(['aumentar_forca','resistencia_eletricidade']),combos).kind,'comum');
 assert.equal(classifyDG23(vector(['dano_saude','fraqueza_veneno']),combos).kind,'comum');
});
test('Real skill gates for 65/75/85, knowledge, training, instrument, station and credits',()=>{
 for(const threshold of THRESHOLDS){
  assert.equal(preview(setup([impure],threshold-1),{threshold}).ready,false);
  assert.equal(preview(setup([impure],threshold),{threshold}).ready,true);
 }
 const s=setup(),q=confirmed(s);
 for(const p of [{learned:false},{instrument:false},{threshold:70},{cost:11},{minutes:0},{context:'combat'}])assert.equal(preview(s,p).ready,false);
 const hidden=copy(s);lab(hidden).bench.envelope.character.alchemy.known={};
 assert.deepEqual(preview(hidden),{ready:false,message:'Retificação indisponível no laboratório.'});
 deny(hidden,()=>rectify(hidden,q),/Identificação/);
 const away=copy(s);lab(away).bench.envelope.character.city='thargrid';deny(away,()=>rectify(away,q),/Bancada/);
 const frozen=copy(s);lab(frozen).bench.envelope.worlds.clock.dimension='shadowfade';deny(frozen,()=>rectify(frozen,q),/fora da Carcaça/);
 const dead=copy(s);lab(dead).bench.envelope.character.survival.alive=false;deny(dead,()=>rectify(dead,q),/indisponível/);
});
test('Atomic separation preserves source, provenance, every effect and clock; products quarantined',()=>{
 const s=setup(),before=JSON.stringify(s),p=lab(s).bench.preparations[0],start=clockPosition(lab(s).bench.envelope.worlds.clock);
 const out=rectify(s,confirmed(s)),op=out.next.operations[0];
 assert.deepEqual(out.receipt,{outcome:'success',creditsSpent:3,elapsed:15,sourceReserved:1});
 assert.equal(out.next.credits,7);assert.equal(lab(out.next).bench.preparations.length,0);
 assert.equal(op.start,start);assert.equal(op.end,start+15);
 assert.deepEqual(op.source,p);
 assert.deepEqual(op.retained.effects,p.effects.filter(e=>e.id==='aumentar_carisma'));
 assert.deepEqual(op.residue.effects,p.effects.filter(e=>e.id==='diminuir_forca'));
 assert.equal(op.retained.classification.kind,'comum');assert.equal(op.retained.executable,false);assert.equal(op.residue.executable,false);
 assert.equal(out.next.schema,DG23_SCHEMA);assert.throws(()=>validatePhaserBackup(JSON.stringify(out.next),c));
 assert.equal(JSON.stringify(s),before);
});
test('A non-conflicting secondary can be separated without falsely clearing impurity',()=>{
 const s=setup([triple]),p=lab(s).bench.preparations[0];
 assert.deepEqual(p.effects.map(e=>e.id),['aumentar_carisma','diminuir_forca','restaurar_saude']);
 const q=confirmed(s,{scores:{aumentar_carisma:12,diminuir_forca:8,restaurar_saude:4},secondary:'restaurar_saude'});
 const op=rectify(s,q).next.operations[0];
 assert.equal(op.retained.classification.kind,'impuro');assert.equal(op.retained.effects.length,2);assert.equal(op.residue.effects[0].id,'restaurar_saude');
});
test('Explicit dominance ties and confirmation, no order-dependent implicit winner or non-impure rectification',()=>{
 const s=setup(),scores={aumentar_carisma:10,diminuir_forca:10};
 assert.equal(preview(s,{scores,dominant:null}).ready,false);
 for(const [dominant,secondary] of [['aumentar_carisma','diminuir_forca'],['diminuir_forca','aumentar_carisma']]){
  const q=confirmed(s,{scores,dominant,secondary}),op=rectify(s,q).next.operations[0];
  assert.equal(op.retained.effects[0].id,dominant);assert.equal(op.residue.effects[0].id,secondary);
 }
 deny(s,()=>rectify(s),/Confirmação/);
 const q=confirmed(s);deny(s,()=>rectify(s,{...q,cost:4}),/Confirmação divergente/);
 assert.equal(preview(s,{dominant:'diminuir_forca'}).ready,false);
 const common=setup([health]);assert.equal(preview(common).ready,false);
 const corrupted=copy(s);lab(corrupted).bench.preparations[0].effects[0].origens[0].intensidade=99;deny(corrupted,()=>rectify(corrupted,q),/divergente/);
});
test('Failure spends hypothetical credits/time, preserves source; unresolved is atomic; replay never debits twice',()=>{
 const s=setup(),q=confirmed(s,{outcome:'failure'}),out=rectify(s,q),op=out.next.operations[0];
 assert.deepEqual(out.receipt,{outcome:'failure',creditsSpent:3,elapsed:15,sourceReserved:0});
 assert.equal(op.retained,null);assert.equal(op.residue,null);
 assert.deepEqual(lab(out.next).bench.preparations,lab(s).bench.preparations);
 const round=copy(out.next);assert.equal(rectify(round,q).applied,false);assert.equal(round.credits,7);
 deny(round,()=>rectify(round,{...q,minutes:16}),/Colisão/);
 deny(s,()=>rectify(s,confirmed(s,{outcome:'unresolved'})),/indefinido/);
 const retry=confirmed(round,{txId:'retry'});
 const done=rectify(round,retry);assert.equal(done.next.credits,4);assert.equal(done.next.operations.length,2);
 assert.equal(rectify(copy(done.next),retry).applied,false);
 deny(done.next,()=>rectify(done.next,{...retry,txId:'again'}),/fora do laboratório/);
 assert.deepEqual(publicDG23(done),{applied:true,message:'Operação de Retificação registrada.'});
});
