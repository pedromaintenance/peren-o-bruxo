import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {DG18_SCHEMA,QA_EFFECTS,createDG18,applyDG18,advanceDG18,dissipateDG18,internalDG18,visibleDG18,publicDG18} from '../src/alchemy-conditions-dg18.js';
import {createDG16Bench,brewDG16,resolveDG16} from '../src/alchemy-bench-dg16.js';
import {estimateTemporaryQA} from '../src/alchemy-potency-dg17.js';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup} from '../src/progress.js';
import {clockPosition} from '../src/carcaca-time.js';
import {inspectDG15} from '../src/alchemy-adapter-dg15.js';
const ref='e651f0aaa1e6881cc0123435e59de24717ae200d';
const gitJSON=p=>JSON.parse(execFileSync('git',['show',ref+':'+p],{maxBuffer:20*1024*1024}));
const combos=gitJSON('data/catalogo-combos-alquimicos.json'),contracts=gitJSON('data/contratos-persistencia-alquimica-v1.json');
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)]));
const c=buildCatalogs(data),cur=data.curadoria_ingredientes,copy=x=>JSON.parse(JSON.stringify(x));
const pairs={
 aumentar_forca:['ing-mudcrab-chitin','ing-river-betty'],
 aumentar_defesa:['ing-bleeding-crown','ing-slaughterfish-scales'],
 resistencia_fogo:['ing-ash-creep-cluster','ing-dragon-s-tongue'],
 invisibilidade:['ing-vampire-dust','ing-nirnroot'],
 diminuir_forca:['ing-jarrin-root','ing-butterfly-wing'],
 restaurar_saude:['ing-blue-mountain-flower','ing-butterfly-wing']
};
function setup(effects=['aumentar_forca'],catalog=c,override=null){
 const ingredients=effects.flatMap(e=>pairs[e]);
 const raw=newClassicState();raw.hp=50;raw.bag={...raw.bag,...Object.fromEntries(ingredients.map(id=>[id,4]))};
 let bench=createDG16Bench(stageFromClassic(raw,catalog));
 effects.forEach((e,i)=>{bench=brewDG16(bench,catalog,combos,{txId:'flask-'+i,ingredients:override??pairs[e]}).next;});
 return createDG18(bench);
}
const command=(patch={})=>({txId:'apply-one',preparation:'preparo-dg16-flask-0',target:'peren',model:'marginal',referenceMinutes:30,resistance:'pass',...patch});
const use=(s,patch={},catalog=c)=>applyDG18(s,catalog.curadoria_ingredientes,combos,contracts,command(patch));
const tick=(s,minutes,txId='time-one',catalog=c)=>advanceDG18(s,catalog,{minutes,txId});
const deny=(s,fn,pattern)=>{const before=JSON.stringify(s);assert.throws(fn,pattern);assert.equal(JSON.stringify(s),before);};
test('Five named QA scenarios from real ingredients; no gameplay stats or time altered on application',()=>{
 assert.equal(contracts.records.length,53);assert.ok(contracts.records.every(r=>r.aprovacao_autoral===false));
 for(const [e,route] of Object.entries(QA_EFFECTS)){
  const s=setup([e]),p=s.bench.preparations[0],target=route==='self'?'peren':'qa-target',before=JSON.stringify(s);
  assert.deepEqual(p.effects.map(x=>x.id),[e]);
  const tx=use(s,{target}),q=estimateTemporaryQA(p.effects[0].origens,'marginal',30);
  assert.equal(tx.applied,true);assert.equal(tx.receipt.consumed,1);assert.equal(tx.next.bench.preparations.length,0);
  assert.deepEqual(tx.next.bench.envelope,s.bench.envelope);
  const [condition]=internalDG18(tx.next,target);
  assert.equal(condition.powerEighths,q.powerEighths);
  assert.equal(condition.remaining,q.durationMinutesQA);
  assert.equal(condition.start,clockPosition(s.bench.envelope.worlds.clock));
  assert.deepEqual(visibleDG18(tx.next,target),[{effect:e,remaining:30}]);
  assert.equal(JSON.stringify(s),before);
  assert.equal(inspectDG15([p],p.id,cur,'combat').ready,false);
 }
});
test('Explicit resistance, wrong target, unsupported instant effect and tampering reject atomically',()=>{
 const s=setup(['diminuir_forca']);
 for(const resistance of ['resisted','unresolved'])deny(s,()=>use(s,{target:'qa-target',resistance}),/Resistência/);
 deny(s,()=>use(s),/recorte/);
 const instant=setup(['restaurar_saude']);deny(instant,()=>use(instant),/recorte/);
 const bad=copy(s);bad.bench.preparations[0].effects[0].origens[0].intensidade=99;
 deny(bad,()=>use(bad,{target:'qa-target'}),/divergente/);
 const dead=copy(s);dead.bench.envelope.character.survival.alive=false;
 deny(dead,()=>use(dead,{target:'qa-target'}),/indisponível/);
 const altered=copy(s);altered.bench.preparations[0].family='veneno';
 deny(altered,()=>use(altered,{target:'qa-target'}),/laboratório/);
});
test('Entire mixed batch fails when any effect lacks a temporary contract or target',()=>{
 const [a,b]=pairs.aumentar_forca;
 const synthetic={itens:{[a]:{atributos:[{id:'aumentar_forca',intensidade:2},{id:'restaurar_saude',intensidade:2}]},[b]:{atributos:[{id:'aumentar_forca',intensidade:3},{id:'restaurar_saude',intensidade:1}]}}};
 const catalog=buildCatalogs({...data,curadoria_ingredientes:synthetic}),s=setup(['aumentar_forca'],catalog);
 assert.equal(s.bench.preparations[0].effects.length,2);
 deny(s,()=>use(s,{},catalog),/recorte/);
});
test('Exact expiration, blocked stacking, reapplication after expiry, replay and collision',()=>{
 const s=setup(['aumentar_forca','aumentar_forca']),a=use(s).next;
 const duplicate=use(copy(a));assert.equal(duplicate.applied,false);assert.equal(duplicate.receipt.consumed,1);
 deny(a,()=>use(a,{referenceMinutes:31}),/Colisão/);
 const next={txId:'apply-two',preparation:'preparo-dg16-flask-1'};
 deny(a,()=>use(a,next),/Empilhamento/);
 const t=tick(a,29).next;assert.equal(visibleDG18(t,'peren')[0].remaining,1);
 const end=tick(t,1,'edge').next;
 assert.deepEqual(visibleDG18(end,'peren'),[]);
 assert.equal(internalDG18(end,'peren')[0].status,'expirado');
 assert.equal(use(end,next).next.conditions.length,2);
 assert.equal(tick(copy(end),1,'edge').applied,false);
 deny(end,()=>tick(end,2,'edge'),/Colisão/);
});
test('Explicit QA dissipation has no implicit cost; repeats do not dissipate twice; hidden conditions remain hidden',()=>{
 const s=setup();
 s.bench.envelope.character.alchemy.known={};
 const a=use(s);assert.deepEqual(a.receipt.visibleEffects,[]);
 assert.deepEqual(visibleDG18(a.next,'peren'),[]);
 const [condition]=internalDG18(a.next,'peren');assert.equal(condition.known,false);
 deny(a.next,()=>dissipateDG18(a.next,{txId:'x',condition:condition.id}),/autorizada/);
 const cmd={txId:'x',condition:condition.id,qaAuthorized:true},d=dissipateDG18(a.next,cmd);
 assert.equal(internalDG18(d.next,'peren')[0].status,'dissipado');
 assert.deepEqual(d.next.bench.envelope,a.next.bench.envelope);
 assert.equal(dissipateDG18(copy(d.next),cmd).applied,false);
 deny(d.next,()=>dissipateDG18(d.next,{...cmd,txId:'y'}),/indisponível/);
 assert.deepEqual(publicDG18(a),{applied:true,message:'Operação alquímica realizada.'});
 assert.deepEqual(publicDG18({applied:false,receipt:{visibleEffects:['hidden']}}),{applied:false,message:'Operação alquímica indisponível.'});
});
test('World clock is sole authority, including frozen dimension and calendar rollover',()=>{
 for(const dimension of ['carcaca','shadowfade']){
  const s=setup();s.bench.envelope.worlds.clock={year:983,day:1,minute:1430,dimension};
  const a=use(s,{referenceMinutes:40}).next,ref=applyTransaction(a.bench.envelope,{type:'passTime',minutes:20},c);
  const t=tick(a,20);
  assert.deepEqual(t.next.bench.envelope,ref.next);
  assert.equal(t.receipt.elapsed,dimension==='carcaca'?20:0);
  assert.equal(visibleDG18(t.next,'peren')[0].remaining,dimension==='carcaca'?20:40);
  assert.equal(t.next.schema,DG18_SCHEMA);
  assert.throws(()=>validatePhaserBackup(JSON.stringify(t.next),c));
  assert.equal(Object.hasOwn(t.next,'clock'),false);
 }
});
test('Historical transition uses real world transaction, not secondary clock',()=>{
 const s=setup();s.bench.envelope.worlds.clock={year:982,day:365,minute:1430,dimension:'carcaca'};
 const a=use(s,{referenceMinutes:60}).next;
 const t=tick(a,20).next;
 assert.equal(t.bench.envelope.worlds.clock.year,983);
 assert.equal(t.bench.envelope.worlds.historicalFlags.abismo_invadido_por_demonios,true);
 assert.equal(visibleDG18(t,'peren')[0].remaining,40);
});
