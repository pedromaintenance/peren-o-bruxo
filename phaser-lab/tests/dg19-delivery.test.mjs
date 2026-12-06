import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {DG19_SCHEMA,FAILURE_POLICIES,createDG19,attemptDG19,advanceDG19,visibleDG19,publicDG19,routeDirectoryDG19} from '../src/alchemy-delivery-dg19.js';
import {createDG18,internalDG18} from '../src/alchemy-conditions-dg18.js';
import {createDG16Bench,brewDG16} from '../src/alchemy-bench-dg16.js';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup} from '../src/progress.js';
import {effectFamily} from '../src/alchemy.js';
import {inspectDG15} from '../src/alchemy-adapter-dg15.js';
import {clockPosition} from '../src/carcaca-time.js';
const ref='e651f0aaa1e6881cc0123435e59de24717ae200d';
const gitJSON=p=>JSON.parse(execFileSync('git',['show',ref+':'+p],{maxBuffer:20*1024*1024}));
const combos=gitJSON('data/catalogo-combos-alquimicos.json'),contracts=gitJSON('data/contratos-persistencia-alquimica-v1.json'),semantic=gitJSON('data/contratos-semanticos-alquimia-53-v1.json');
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)]));
const c=buildCatalogs(data),cur=data.curadoria_ingredientes,copy=x=>JSON.parse(JSON.stringify(x));
const poison=['ing-jarrin-root','ing-butterfly-wing'],tonic=['ing-vampire-dust','ing-nirnroot'],damage=['ing-nightshade','ing-deathbell'];
function setup(pairs=[poison],catalog=c){
 const raw=newClassicState();raw.hp=50;raw.bag={...raw.bag,...Object.fromEntries(pairs.flat().map(id=>[id,4]))};
 let bench=createDG16Bench(stageFromClassic(raw,catalog));
 pairs.forEach((ingredients,i)=>{bench=brewDG16(bench,catalog,combos,{txId:'flask-'+i,ingredients}).next;});
 return createDG19(createDG18(bench));
}
const cmd=(p={})=>({txId:'one',preparation:'preparo-dg16-flask-0',family:'veneno',route:'thrown_flask',context:'combat',target:'qa-target',model:'marginal',referenceMinutes:30,failurePolicy:'preserve',delivery:'hit',resistance:'pass',consent:'not_applicable',...p});
const attempt=(s,p={},catalog=c)=>attemptDG19(s,catalog.curadoria_ingredientes,combos,contracts,cmd(p));
const deny=(s,fn,pattern)=>{const before=JSON.stringify(s);assert.throws(fn,pattern);assert.equal(JSON.stringify(s),before);};
test('Route directory preserves all research routes and no route claims live availability',()=>{
 const routes=routeDirectoryDG19();
 assert.equal(routes.length,4);assert.ok(routes.every(r=>r.playable===false));
 assert.equal(routes.find(r=>r.route==='weapon_coating').status,'research_only');
 assert.deepEqual(routes.find(r=>r.route==='thrown_flask').contexts,['combat']);
 const counts={};
 for(const e of semantic.efeitos){const family=effectFamily(e.id);counts[family]=(counts[family]||0)+1;}
 assert.equal(counts.veneno,16);
 assert.equal(counts.tonico,9);
});
test('Canonical debuff uses DG18 condition, not damage or live actor modification',()=>{
 const s=setup(),p=s.lab.bench.preparations[0],before=JSON.stringify(s);
 assert.deepEqual(p.effects.map(e=>e.id),['diminuir_forca']);
 const x=attempt(s);
 assert.deepEqual(x.receipt,{outcome:'accepted',consumed:1,conditionApplied:true});
 assert.equal(x.next.lab.bench.preparations.length,0);
 assert.deepEqual(x.next.lab.bench.envelope,s.lab.bench.envelope);
 assert.deepEqual(visibleDG19(x.next,'qa-target'),[{effect:'diminuir_forca',remaining:30}]);
 assert.equal(inspectDG15([p],p.id,cur,'combat').ready,false);
 assert.equal(JSON.stringify(s),before);
 assert.throws(()=>validatePhaserBackup(JSON.stringify(x.next),c));
 assert.equal(x.next.schema,DG19_SCHEMA);
});
test('Compare two failure cost policies for resolved miss and resisted delivery, without creating a condition',()=>{
 for(const failurePolicy of FAILURE_POLICIES)for(const outcome of ['missed','resisted']){
  const s=setup(),p=outcome==='missed'?{delivery:'miss',resistance:'not_applicable'}:{resistance:'resisted'};
  const x=attempt(s,{...p,failurePolicy});
  const consumed=failurePolicy==='consume_resolved'?1:0;
  assert.deepEqual(x.receipt,{outcome,consumed,conditionApplied:false});
  assert.equal(x.next.lab.bench.preparations.length,1-consumed);
  assert.deepEqual(x.next.lab.conditions,[]);
  assert.deepEqual(x.next.lab.bench.envelope,s.lab.bench.envelope);
  const round=copy(x.next),replay=attempt(round,{...p,failurePolicy});
  assert.equal(replay.applied,false);assert.strictEqual(replay.next,round);assert.deepEqual(replay.receipt,x.receipt);
  deny(round,()=>attempt(round,{...p,failurePolicy:failurePolicy==='preserve'?'consume_resolved':'preserve'}),/Colisão/);
 }
});
test('Unresolved delivery, wrong target, context and research-only coating never debit, even with consume policy',()=>{
 const s=setup(),failurePolicy='consume_resolved';
 for(const p of [{delivery:'unresolved'},{resistance:'unresolved'},{route:'weapon_coating'},{target:'peren'},{context:'exploration'},{route:'unknown'},{delivery:'miss',resistance:'pass'}])
  deny(s,()=>attempt(s,{...p,failurePolicy}));
});
test('Administered scenario requires explicit consent; no covert or automatic path',()=>{
 const s=setup(),route='administered';
 for(const consent of ['denied','unresolved','not_applicable'])deny(s,()=>attempt(s,{route,consent,failurePolicy:'consume_resolved'}),/Consentimento/);
 const x=attempt(s,{route,consent:'granted',context:'exploration'});
 assert.equal(x.receipt.conditionApplied,true);
 assert.equal(x.next.lab.bench.preparations.length,0);
});
test('Tonic is voluntary self-use and does not inherit poison route or failed-hit semantics',()=>{
 const s=setup([tonic]),p={family:'tonico',route:'self_tonic',target:'peren',consent:'granted',context:'exploration'};
 assert.deepEqual(s.lab.bench.preparations[0].effects.map(e=>e.id),['invisibilidade']);
 const x=attempt(s,p);
 assert.deepEqual(visibleDG19(x.next,'peren'),[{effect:'invisibilidade',remaining:30}]);
 for(const bad of [{route:'administered'},{target:'qa-target'},{consent:'denied'},{delivery:'miss',resistance:'not_applicable'}])
  deny(s,()=>attempt(s,{...p,...bad,failurePolicy:'consume_resolved'}));
 deny(s,()=>attempt(s),/família/);
});
test('Damage, mixed families, manipulated composition and impure batches do not get a delivery executor',()=>{
 const s=setup([damage]);
 deny(s,()=>attempt(s,{failurePolicy:'consume_resolved'}),/recorte/);
 const bad=setup();bad.lab.bench.preparations[0].effects[0].origens[0].intensidade=99;
 deny(bad,()=>attempt(bad),/divergente/);
 const [a,b]=poison;
 const synthetic={itens:{[a]:{atributos:[{id:'diminuir_forca',intensidade:2},{id:'invisibilidade',intensidade:2}]},[b]:{atributos:[{id:'diminuir_forca',intensidade:3},{id:'invisibilidade',intensidade:1}]}}};
 const catalog=buildCatalogs({...data,curadoria_ingredientes:synthetic}),mixed=setup([poison],catalog);
 deny(mixed,()=>attempt(mixed,{},catalog),/família/);
 const impureCatalog=buildCatalogs({...data,curadoria_ingredientes:{itens:{[a]:{atributos:[{id:'diminuir_forca',intensidade:2},{id:'aumentar_carisma',intensidade:1}]},[b]:{atributos:[{id:'diminuir_forca',intensidade:2},{id:'aumentar_carisma',intensidade:2}]}}}});
 const impure=setup([poison],impureCatalog);
 deny(impure,()=>attempt(impure,{},impureCatalog),/Impura/);
});
test('Existing DG18 clock, expiry, stacking, idempotence and hidden state stay authoritative',()=>{
 const s=setup([poison,poison]);s.lab.bench.envelope.character.alchemy.known={};
 const x=attempt(s),round=copy(x.next),replay=attempt(round);
 assert.equal(replay.applied,false);assert.strictEqual(replay.next,round);
 assert.deepEqual(visibleDG19(round,'qa-target'),[]);
 assert.equal(internalDG18(round.lab,'qa-target')[0].remaining,30);
 const second={txId:'two',preparation:'preparo-dg16-flask-1'};
 deny(round,()=>attempt(round,{...second,failurePolicy:'consume_resolved',resistance:'resisted'}),/Empilhamento/);
 const before=clockPosition(round.lab.bench.envelope.worlds.clock);
 const t=advanceDG19(round,c,{txId:'tick',minutes:30});
 assert.equal(t.receipt.elapsed,30);
 assert.equal(clockPosition(t.next.lab.bench.envelope.worlds.clock)-before,30);
 assert.equal(internalDG18(t.next.lab,'qa-target')[0].status,'expirado');
 assert.equal(advanceDG19(copy(t.next),c,{txId:'tick',minutes:30}).applied,false);
 deny(t.next,()=>advanceDG19(t.next,c,{txId:'tick',minutes:29}),/Colisão/);
 assert.equal(attempt(t.next,second).receipt.conditionApplied,true);
 assert.deepEqual(publicDG19(x),{applied:true,message:'Tentativa alquímica registrada no laboratório.'});
 assert.equal(JSON.stringify(publicDG19(x)).includes('diminuir_forca'),false);
});
