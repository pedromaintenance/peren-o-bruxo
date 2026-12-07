import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,createProgressBridge} from '../src/progress.js';
import {auditProduction,productionForecast,confirmedProductionStep,MAX_ORDERS} from '../src/production-planning.js';
import {previewWarehouse,warehouseBalances} from '../src/material-logistics.js';
import {clockPosition} from '../src/carcaca-time.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const ore='mat-ferro-bruto',coal='mat-carvao-de-forja',gem='mat-po-de-gema',flower='ing-blue-mountain-flower',wing='ing-butterfly-wing';
const ingot={type:'craft',id:'rec-lingote-de-ferrugem'},ring={type:'craft',id:'rec-anel-de-ferrugem'},dagger={type:'craft',id:'rec-adaga-de-ferrugem'},brew={type:'brewPair',ingredients:[flower,wing],focusEffect:null};
const copy=x=>JSON.parse(JSON.stringify(x));
function fresh(city='thargrid',extra={}){
 const raw=newClassicState();raw.city=city;raw.skills=Object.fromEntries(Object.keys(raw.skills).map(k=>[k,2500]));
 Object.assign(raw.bag,{[ore]:4,[coal]:3,[gem]:2},extra);
 return stageFromClassic(raw,c);
}
const apply=(s,cmd)=>applyTransaction(s,cmd,c),forecast=(s,orders,allow=false)=>productionForecast(s,c,orders,allow,applyTransaction);
const load=s=>validatePhaserBackup(JSON.stringify(s),c);
function deposit(s,id,n){const q=previewWarehouse(s,c,'depositMaterial',id,n);return apply(s,{type:q.type,item:q.item,quantity:q.quantity,city:q.city,txId:q.txId,context:'city'}).next;}
function request(p){return {orders:p.orders,allowWithdraw:p.allowWithdraw,token:p.token,context:'city'};}
class Store{constructor(){this.m=new Map();this.fail=false;}getItem(k){return this.m.get(k)??null;}setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.m.set(k,String(v));}}
test('DG39: audit exact recipes and candidate ingot links without substitution',()=>{
 const a=auditProduction(c);
 assert.equal(a.recipeCount,2316);assert.equal(a.distinctOutputs,2316);assert.equal(a.distinctInputs,129);
 assert.deepEqual(a.counts,{alquimia:1744,forja:89,joalheria:14,curtume:20,cozinha:16,escrita:320,encantamento:113});
 assert.equal(a.shared.length,35);assert.equal(a.dependencies.length,0);
 assert.equal(a.ingotCandidates.length,5);assert.equal(a.ingotCandidates.reduce((n,x)=>n+x.consumers.length,0),70);
 assert.ok(a.ingotCandidates.every(x=>x.approved===false));
 assert.ok(a.shared.some(x=>x.item===ore&&x.crafts.includes('forja')&&x.crafts.includes('joalheria')));
});
test('DG39: all six conventional crafts use their own real recipe, quantity, skill and time gates',()=>{
 for(const craft of ['forja','joalheria','curtume','cozinha','escrita','encantamento']){
  const r=c.receitas.find(x=>x.estacao===craft),city=c.cidades.find(x=>x.estacoes.includes(craft)).id;
  const s=fresh(city,Object.fromEntries(r.ingredientes.map(i=>[i.item,i.quantidade+5]))),o={type:'craft',id:r.id},before=JSON.stringify(s);
  const p=forecast(s,[o]);assert.equal(p.ready,true,p.blocked?.reason);
  assert.equal(p.actions.length,1);assert.equal(p.actions[0].output,r.resultado);assert.equal(p.actions[0].quantity,r.quantidade);
  const cmd=confirmedProductionStep(s,c,request(p),applyTransaction).command,tx=apply(s,cmd);
  assert.equal(tx.result.cost.minutes,p.minutes);assert.equal(tx.next.character.bag[r.resultado],(s.character.bag[r.resultado]||0)+r.quantidade);
  assert.equal(JSON.stringify(s),before);
 }
});
test('DG39: sequential forge and jewelry consume shared stock; local withdrawals are explicit',()=>{
 const s=deposit(fresh(),ore,3),before=JSON.stringify(s),orders=[ingot,ring];
 const blocked=forecast(s,orders);assert.equal(blocked.ready,false);assert.match(blocked.blocked.reason,/Falta/);
 const p=forecast(s,orders,true);assert.equal(p.ready,true,p.blocked?.reason);
 assert.deepEqual(p.actions.map(a=>a.kind),['withdraw','craft','withdraw','craft']);
 assert.deepEqual(p.actions.filter(a=>a.kind==='withdraw').map(a=>a.quantity),[1,1]);
 assert.equal(p.requirements[ore],3);assert.equal(p.minutes,244);assert.equal(JSON.stringify(s),before);
 const store=new Store(),bridge=createProgressBridge(store,c);bridge.restore(JSON.stringify(s));
 let remaining=orders.slice();const start=clockPosition(bridge.clock);
 for(let n=0;n<4;n++){
  const q=bridge.previewProduction(remaining,true);assert.equal(q.ready,true,q.blocked?.reason);
  const tx=bridge.executeProductionStep(request(q));assert.equal(tx.applied,true);
  if(tx.productionAction.kind!=='withdraw')remaining.shift();
  assert.throws(()=>bridge.executeProductionStep(request(q)),/desatualizado/);
 }
 assert.deepEqual(remaining,[]);assert.equal(clockPosition(bridge.clock)-start,244);
 assert.equal(bridge.state.bag['mat-lingote-de-ferrugem'],2);assert.equal(bridge.state.bag['eq-anel-de-ferrugem'],1);
 assert.equal(bridge.state.bag[ore]||0,0);assert.equal(warehouseBalances(load(bridge.read()),c).thargrid[ore],1);
 assert.equal(bridge.state.crafted,s.character.crafted+2);
});
test('DG39: no link invented, no remote access, no partial commit from a blocked plan',()=>{
 const s=fresh('thargrid',{[ore]:2}),p=forecast(s,[ingot,ring]);
 assert.equal(p.ready,false);assert.equal(p.blocked.index,1);assert.match(p.blocked.reason,/Falta/);
 assert.throws(()=>confirmedProductionStep(s,c,request(p),applyTransaction),/Plano bloqueado/);
 const remote=deposit(fresh('thargrid'),ore,4),other=copy(remote);other.character.city='drakport';
 const b=forecast(other,[ingot],true);assert.equal(b.ready,false);assert.match(b.blocked.reason,/Falta/);
 const wrong=forecast(fresh('portomonte'),[ingot]);assert.equal(wrong.ready,false);assert.match(wrong.blocked.reason,/Oficina/);
 const weak=fresh();weak.character.skills.joalheria=0;
 const q=forecast(weak,[ring]);assert.equal(q.ready,false);assert.match(q.blocked.reason,/proficiência/);
});
test('DG39: alchemy is the seventh trade, terminal forecast never discovers or predicts effects',()=>{
 const s=fresh('drakport'),p=forecast(s,[ingot,brew]),before=JSON.stringify(s);
 assert.equal(p.ready,true);assert.deepEqual(p.actions.map(a=>a.kind),['craft','brew']);assert.equal(p.actions.at(-1).minutes,50);
 assert.equal(p.actions.at(-1).output,undefined);assert.doesNotMatch(JSON.stringify(p),/restaurar_saude|restorations|potency/);
 assert.equal(JSON.stringify(s),before);assert.throws(()=>forecast(s,[brew,ingot]),/última/);
 const first=apply(s,confirmedProductionStep(s,c,request(p),applyTransaction).command).next;
 const b=forecast(first,[brew]),tx=apply(first,confirmedProductionStep(first,c,request(b),applyTransaction).command);
 assert.equal(tx.result.valid,true);assert.equal(tx.result.preparation.effects[0].id,'restaurar_saude');
 const invalid={type:'brewPair',ingredients:[flower,flower]};assert.throws(()=>forecast(s,[invalid]),/Fontes/);
 const legacy=c.receitas.find(x=>x.estacao==='alquimia');assert.throws(()=>forecast(s,[{type:'craft',id:legacy.id}]),/bancada dinâmica/);
});
test('DG39: actual temporary skill expiration is respected; warehouse time can block later work',()=>{
 const raw=newClassicState();raw.city='drakport';raw.bag={...raw.bag,'ing-spriggan-sap':2,'ing-glowing-mushroom':2,[ore]:4};raw.skills.forja=10;
 const s=stageFromClassic(raw,c),b=apply(s,{type:'brewPair',ingredients:['ing-spriggan-sap','ing-glowing-mushroom']});
 const id=b.result.preparation.id,active=apply(b.next,{type:'usePreparation',id,context:'exploration'}).next;
 const p=forecast(active,[dagger,dagger]);assert.equal(p.ready,false);assert.equal(p.blocked.index,1);
 assert.equal(p.actions[0].kind,'craft');assert.match(p.blocked.reason,/proficiência/);
 assert.throws(()=>confirmedProductionStep(active,c,request(p),applyTransaction),/Plano bloqueado/);
});
test('DG39: stale plans and restore, invalid contexts, storage atomicity and queue bounds',()=>{
 const store=new Store(),bridge=createProgressBridge(store,c);bridge.restore(JSON.stringify(fresh()));
 const p=bridge.previewProduction([ingot]),old=bridge.export();
 assert.throws(()=>bridge.executeProductionStep({...request(p),context:'exploration'}),/oficina/);
 store.fail=true;assert.throws(()=>bridge.executeProductionStep(request(p)),/QuotaExceededError/);assert.equal(bridge.export(),old);
 store.fail=false;bridge.executeProductionStep(request(p));assert.throws(()=>bridge.executeProductionStep(request(p)),/desatualizado/);
 const reopened=createProgressBridge(store,c);assert.equal(reopened.state.bag['mat-lingote-de-ferrugem'],2);
 reopened.restore(old);assert.throws(()=>reopened.executeProductionStep(request(p)),/desatualizado/);
 assert.throws(()=>reopened.previewProduction(Array.from({length:MAX_ORDERS+1},()=>ingot)),/Planeje/);
 assert.throws(()=>reopened.previewProduction([]),/Planeje/);
});
