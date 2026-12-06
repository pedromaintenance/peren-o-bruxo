import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolveDG16,createDG16Bench,previewDG16,brewDG16,MAX_PREPARATIONS,DG16_SCHEMA} from '../src/alchemy-bench-dg16.js';
import {resolveAlchemyPair} from '../src/alchemy.js';
import {inspectDG15} from '../src/alchemy-adapter-dg15.js';
import {inspectBattlePreparation} from '../src/prepared-use.js';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup} from '../src/progress.js';
import {clockPosition} from '../src/carcaca-time.js';
const ref='e651f0aaa1e6881cc0123435e59de24717ae200d';
const gitFile=path=>execFileSync('git',['show',ref+':'+path],{maxBuffer:20*1024*1024});
const combos=JSON.parse(gitFile('data/catalogo-combos-alquimicos.json'));
const {examineMixture}=await import('data:text/javascript;base64,'+gitFile('prototipos/estudo-fontes-adicionais.mjs').toString('base64'));
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)]));
const c=buildCatalogs(data),cur=data.curadoria_ingredientes,ids=Object.keys(cur.itens).sort();
const copy=x=>JSON.parse(JSON.stringify(x));
const a=(id,intensidade)=>({id,intensidade});
const health=['ing-blue-mountain-flower','ing-butterfly-wing'];
const sources=[...health,'ing-garlic','ing-white-cap'];
const [A,B,C,D]=sources;
const synthetic={itens:{
 [A]:{atributos:[a('aumentar_carisma',1),a('aumentar_ilusao',2)]},
 [B]:{atributos:[a('aumentar_carisma',3)]},
 [C]:{atributos:[a('aumentar_ilusao',3),a('diminuir_forca',1)]},
 [D]:{atributos:[a('diminuir_forca',2),a('aumentar_carisma',2)]}
}};
const fixtureCatalog=buildCatalogs({...data,curadoria_ingredientes:synthetic});
function fresh(catalog=c,ingredients=sources){
 const raw=newClassicState();raw.hp=50;raw.bag={...raw.bag,...Object.fromEntries(ingredients.map(i=>[i,3]))};
 return stageFromClassic(raw,catalog);
}
const brew=(state,ingredients,txId='one',catalog=fixtureCatalog,interactions=combos)=>brewDG16(state,catalog,interactions,{ingredients,txId});
const oldFormat=e=>e.effects.map(x=>({id:x.id,origins:x.origens.map(o=>[o.ingrediente,o.intensidade]).sort((a,b)=>a[0].localeCompare(b[0]))}));
const refFormat=e=>e.effects.map(x=>({id:x.id,origins:x.origins.map(o=>[o.ingredientId,o.intensity]).sort((a,b)=>a[0].localeCompare(b[0]))}));
function equivalence(list){
 const m=resolveDG16(cur,combos,list),r=examineMixture(cur,combos,list);
 assert.deepEqual(oldFormat(m),refFormat(r));
 assert.equal(m.classification.kind==='impuro',r.classification.impure);
 assert.deepEqual(m.classification.synergyIds,r.classification.approvedSynergyIds);
 assert.deepEqual(m.classification.incompatibilityIds,r.classification.approvedIncompatibilityIds);
 return m;
}
test('All 6105 real pairs agree exactly with the existing Phaser and DG06 resolvers',()=>{
 assert.deepEqual(readFileSync(new URL('../../data/curadoria_ingredientes.json',import.meta.url)),gitFile('data/curadoria_ingredientes.json'));
 let valid=0,invalid=0;
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const pair=[ids[i],ids[j]],m=equivalence(pair),old=resolveAlchemyPair(cur,pair);
  assert.deepEqual(m.effects,old.effects);
  assert.deepEqual(m.ingredientIds,old.ingredientIds);
  m.valid?valid++:invalid++;
 }
 assert.equal(valid,1365);assert.equal(invalid,4740);
});
test('Deterministic samples of 3 and 4 sources agree with DG06; permutation and monotonicity',()=>{
 let n=0;
 for(let i=0;i<ids.length;i++){
  const list=[ids[i],ids[(i+1)%ids.length],ids[(i+17)%ids.length],ids[(i+41)%ids.length]];
  const pair=equivalence(list.slice(0,2)),three=equivalence(list.slice(0,3)),four=equivalence(list);
  for(const [before,after] of [[pair,three],[three,four]])for(const e of before.effects){
   const match=after.effects.find(x=>x.id===e.id);
   assert.ok(match);assert.ok(match.origens.length>=e.origens.length);
  }
  assert.deepEqual(four,resolveDG16(cur,combos,[...list].reverse()));n+=2;
 }
 assert.equal(n,222);
});
test('Three sources create approved Fairy Potion; fourth makes Impure without deleting effects',()=>{
 const three=resolveDG16(synthetic,combos,[A,B,C]),four=resolveDG16(synthetic,combos,[A,B,C,D]);
 assert.equal(three.classification.name,'Poção da Fada');
 assert.equal(four.classification.name,'Impuro');
 assert.deepEqual(four.classification.synergyIds,['combo-pocao-da-fada']);
 assert.equal(four.effects.length,3);
 assert.equal(four.effects.find(e=>e.id==='aumentar_carisma').origens.length,3);
 const proposed={...combos,sinergias:[...combos.sinergias,{id:'test',nome:'Não aprovada',estado:'proposto_nao_aprovado',efeitos_necessarios:['aumentar_carisma']}]};
 assert.equal(resolveDG16(synthetic,proposed,[A,B]).classification.kind,'comum');
});
test('Preview does not leak hidden effects and discovery is limited to contributing sources',()=>{
 const s=createDG16Bench(fresh(fixtureCatalog)),before=JSON.stringify(s);
 const preview=previewDG16(s,fixtureCatalog,combos,[A,B,C]);
 assert.deepEqual(preview,{ingredientIds:[A,B,C].sort(),knownEffectIds:[],canAttempt:true});
 const tx=brew(s,[A,B,C]);
 assert.equal(tx.applied,true);assert.equal(tx.receipt.valid,true);assert.equal(tx.receipt.consumed,3);
 assert.equal(tx.receipt.minutes,50);assert.equal(tx.receipt.dailyActions,0);
 const k=tx.next.envelope.character.alchemy.known;
 assert.deepEqual(k[A],['aumentar_carisma','aumentar_ilusao']);
 assert.deepEqual(k[B],['aumentar_carisma']);assert.deepEqual(k[C],['aumentar_ilusao']);
 for(const id of [A,B,C])assert.equal(tx.next.envelope.character.bag[id],2);
 assert.equal(tx.next.envelope.character.bag[D],3);
 assert.equal(JSON.stringify(s),before);
 assert.equal(tx.next.envelope.character.alchemy.preparations.length,0);
 const p=tx.next.preparations[0];assert.equal(p.family,null);assert.equal(p.potency,null);assert.equal(p.duration,null);
 assert.equal(inspectBattlePreparation(p).ok,false);
 assert.equal(inspectDG15([p],p.id,synthetic,'combat').ready,false);
 assert.throws(()=>validatePhaserBackup(JSON.stringify(tx.next),fixtureCatalog));
 assert.equal(tx.next.schema,DG16_SCHEMA);
 assert.deepEqual(previewDG16(tx.next,fixtureCatalog,combos,[A,B,C]).knownEffectIds,['aumentar_carisma','aumentar_ilusao']);
});
test('Idempotent replay and collision detection survive serialization; no mutation on rejection',()=>{
 const s=createDG16Bench(fresh(fixtureCatalog)),tx=brew(s,[A,B,C]),round=copy(tx.next);
 const replay=brew(round,[C,B,A]);
 assert.equal(replay.applied,false);assert.strictEqual(replay.next,round);assert.deepEqual(replay.receipt,tx.receipt);
 const snapshot=JSON.stringify(round);
 assert.throws(()=>brew(round,[A,B]),/Colisão/);
 for(const invalid of [[A],[A,A],[A,B,C,D,'other'],[A,'unknown']])assert.throws(()=>brew(round,invalid,'bad'));
 assert.equal(JSON.stringify(round),snapshot);
 const second=brew(round,[A,B,C,D],'two');
 assert.notEqual(second.next.preparations[0].id,second.next.preparations[1].id);
 assert.deepEqual(second.next.preparations[0],round.preparations[0]);
});
test('Capacity: 400 existing real flasks never evicted; valid batch rejected atomically, failed attempt allowed',()=>{
 const e=fresh(fixtureCatalog);
 e.character.alchemy.preparations=Array.from({length:MAX_PREPARATIONS},(_,i)=>({id:'preparo-old-'+i,family:'pocao',ingredients:health,effects:[{id:'restaurar_saude'}]}));
 const s=createDG16Bench(e),before=JSON.stringify(s);
 assert.throws(()=>brew(s,[A,B,C]),/Limite/);assert.equal(JSON.stringify(s),before);
 // B and C share no property.
 const fail=brew(s,[B,C]);
 assert.equal(fail.receipt.valid,false);assert.equal(fail.next.envelope.character.alchemy.failed,s.envelope.character.alchemy.failed+1);
 assert.deepEqual(fail.next.envelope.character.alchemy.preparations,s.envelope.character.alchemy.preparations);
 assert.equal(fail.next.preparations.length,0);
 assert.equal(fail.next.envelope.character.bag[B],2);
 assert.equal(fail.receipt.minutes,50);
 assert.throws(()=>createDG16Bench({...e,character:{...e.character,alchemy:{...e.character.alchemy,preparations:[...e.character.alchemy.preparations,{id:'extra'}]}}}),/limite/);
});
test('Real clock and survival match existing passTime transaction, including timeless dimension',()=>{
 for(const dimension of ['carcaca','shadowfade']){
  const e=fresh(fixtureCatalog);e.worlds.clock.dimension=dimension;
  const s=createDG16Bench(e),out=brew(s,[A,B,C]);
  const reference=applyTransaction(e,{type:'passTime',minutes:50},fixtureCatalog);
  assert.deepEqual(out.next.envelope.worlds.clock,reference.next.worlds.clock);
  assert.deepEqual(out.next.envelope.character.survival,reference.next.character.survival);
  assert.equal(out.receipt.minutes,clockPosition(reference.next.worlds.clock)-clockPosition(e.worlds.clock));
  assert.equal(out.next.envelope.character.actions,e.character.actions);
 }
});
test('No station, insufficient stock, dead actor and preexisting duplicate ID fail without mutation',()=>{
 for(const edit of [e=>{e.character.city='thargrid'},e=>{delete e.character.bag[A]},e=>{e.character.survival.alive=false},e=>{e.character.alchemy.preparations=[{id:'preparo-dg16-one',ingredients:health,effects:[]}]}]){
  const e=fresh(fixtureCatalog);edit(e);const s=createDG16Bench(e),before=JSON.stringify(s);
  assert.throws(()=>brew(s,[A,B,C]));
  assert.equal(JSON.stringify(s),before);
 }
});
