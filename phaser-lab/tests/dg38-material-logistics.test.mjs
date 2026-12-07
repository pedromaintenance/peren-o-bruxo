import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,createProgressBridge,craftable} from '../src/progress.js';
import {REGION_BY_ID} from '../src/regions.js';
import {clockPosition} from '../src/carcaca-time.js';
import {warehouseBalances,warehouseView,previewWarehouse,loadReport,WAREHOUSE_MINUTES} from '../src/material-logistics.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const ore='mat-ferro-bruto',coal='mat-carvao-de-forja',flower='ing-blue-mountain-flower',wing='ing-butterfly-wing';
const copy=x=>JSON.parse(JSON.stringify(x)),fresh=(city='portomonte')=>stageFromClassic({...newClassicState(),city,hp:80},c);
const apply=(s,command)=>applyTransaction(s,command,c),load=s=>validatePhaserBackup(JSON.stringify(s),c);
const command=(s,type,item,quantity)=>{const q=previewWarehouse(s,c,type,item,quantity);return {type,item,quantity,city:q.city,txId:q.txId,context:'city'};};
const deposit=(s,id,n)=>apply(s,command(s,'depositMaterial',id,n)),withdraw=(s,id,n)=>apply(s,command(s,'withdrawMaterial',id,n));
const travel=(s,city)=>{const r=Object.values(REGION_BY_ID).find(r=>r.city===city);return apply(s,{type:'selectRegion',regionId:r.id,seed:r.id+'-dg38'}).next;};
test('DG38: deposit and withdrawal conserve counts, gold, XP and time; replay cannot duplicate',()=>{
 const s=fresh(),cmd=command(s,'depositMaterial',ore,2),before=JSON.stringify(s),a=apply(s,cmd);
 assert.equal(a.next.character.bag[ore],1);assert.equal(warehouseBalances(a.next,c).portomonte[ore],2);
 assert.equal(a.result.cost.minutes,WAREHOUSE_MINUTES);assert.equal(clockPosition(a.next.worlds.clock)-clockPosition(s.worlds.clock),5);
 assert.equal(a.next.character.gold,s.character.gold);assert.deepEqual(a.next.character.skills,s.character.skills);
 assert.equal(JSON.stringify(s),before);assert.equal(apply(a.next,cmd).applied,false);
 assert.throws(()=>apply(a.next,{...cmd,quantity:1}),/divergente/);
 const b=withdraw(load(a.next),ore,2).next;
 assert.equal(b.character.bag[ore],3);assert.deepEqual(warehouseView(b,c).rows,[]);
 assert.equal(Object.keys(b.ledger).filter(k=>k.startsWith('warehouse:')).length,2);
});
test('DG38: local city balances stay independent through real travel; no remote withdrawal',()=>{
 const a=deposit(fresh(),ore,2).next,b=travel(a,'drakport');
 assert.equal(b.character.city,'drakport');assert.deepEqual(warehouseView(b,c).rows,[]);
 assert.throws(()=>withdraw(b,ore,1),/Saldo/);
 const d=deposit(b,ore,1).next;
 assert.equal(warehouseBalances(d,c).portomonte[ore],2);assert.equal(warehouseBalances(d,c).drakport[ore],1);
 assert.equal(warehouseView(d,c).cities.length,2);
 const e=travel(d,'portomonte');assert.equal(warehouseView(e,c).rows[0].quantity,2);
 assert.equal(withdraw(e,ore,2).next.character.bag[ore],2);
});
test('DG38: stored ingredients are not accessible to brewing; withdrawal restores actual input stock',()=>{
 const a=deposit(fresh(),flower,2).next;
 assert.throws(()=>apply(a,{type:'brewPair',ingredients:[flower,wing]}),/Ingredientes insuficientes/);
 const b=withdraw(a,flower,1).next,tx=apply(b,{type:'brewPair',ingredients:[flower,wing]});
 assert.equal(tx.result.valid,true);assert.equal(warehouseBalances(tx.next,c).portomonte[flower],1);
});
test('DG38: warehouse is not an automatic recipe supplier; actual forge uses withdrawn ore',()=>{
 const s=fresh('drakport'),r=c.receitasById['rec-lingote-de-ferrugem'];
 assert.equal(craftable(s.character,r,c),true);
 const a=deposit(s,ore,2).next;assert.equal(craftable(a.character,r,c),false);
 assert.throws(()=>apply(a,{type:'craft',id:r.id}));
 const b=withdraw(a,ore,1).next;assert.equal(craftable(b.character,r,c),true);
 const out=apply(b,{type:'craft',id:r.id}).next;
 assert.equal(out.character.bag['mat-lingote-de-ferrugem'],2);assert.equal(warehouseBalances(out,c).drakport[ore],1);
});
test('DG38: only fungible inputs, bounded quantities, city context, current preview, living state',()=>{
 const s=fresh(),cmd=command(s,'depositMaterial',ore,1),before=JSON.stringify(s);
 for(const q of [0,-1,1.5,101,4])assert.throws(()=>previewWarehouse(s,c,'depositMaterial',ore,q));
 for(const id of ['eq-peitoral-de-ferrugem','ger-pocao-restauradora','preparo-1','fake'])assert.throws(()=>previewWarehouse(s,c,'depositMaterial',id,1));
 assert.throws(()=>apply(s,{...cmd,context:'exploration'}));assert.throws(()=>apply(s,{...cmd,city:'drakport'}));
 assert.throws(()=>apply(apply(s,{type:'passTime',minutes:1}).next,cmd),/desatualizada/);
 const f=copy(s);f.worlds.clock.dimension='shadowfade';assert.throws(()=>previewWarehouse(f,c,'depositMaterial',ore,1));
 const dead=copy(s);dead.character.hp=0;assert.throws(()=>previewWarehouse(dead,c,'depositMaterial',ore,1));
 assert.equal(JSON.stringify(s),before);
});
test('DG38: known mass is lower bound; equipment and unweighed preparations count explicitly',()=>{
 const s=fresh(),report=loadReport(s.character,c),all=[...Object.entries(s.character.bag),...Object.values(s.character.equip).filter(Boolean).map(id=>[id,1])];
 const known=all.filter(([id])=>Number.isFinite(c.itensById[id]?.peso));
 assert.equal(report.knownWeight,Math.round(1000*known.reduce((n,[id,q])=>n+c.itensById[id].peso*q,0))/1000);
 assert.equal(report.knownUnits,known.reduce((n,[,q])=>n+q,0));assert.equal(report.unknownUnits,all.reduce((n,[,q])=>n+q,0)-report.knownUnits);
 const a=deposit(s,flower,1).next;assert.ok(Math.abs(loadReport(a.character,c).knownWeight-report.knownWeight+c.itensById[flower].peso)<.001);
 const q=apply(s,{type:'brewPair',ingredients:[flower,wing]}).next;
 assert.equal(loadReport(q.character,c).unknownUnits,report.unknownUnits+1);
});
test('DG38: receipt tampering rejected; storage failure and explicit restore remain atomic',()=>{
 const a=deposit(fresh(),ore,2),s=a.next,key=Object.keys(s.ledger).find(k=>k.startsWith('warehouse:'));
 for(const mutate of [x=>x.ledger[key].warehouse.storedAfter++,x=>x.ledger[key].warehouse.city='fake',x=>x.ledger[key].warehouse.end++,x=>x.ledger[key].quantity=101,x=>x.ledger[key].warehouse.storedBefore=1,x=>x.ledger[key].warehouse.revision++,x=>x.ledger[key].item='eq-peitoral-de-ferrugem']){
  const bad=copy(s);mutate(bad);assert.throws(()=>load(bad));
 }
 class Store{constructor(){this.m=new Map();this.fail=false;}getItem(k){return this.m.get(k)??null;}setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.m.set(k,String(v));}}
 const store=new Store(),bridge=createProgressBridge(store,c);bridge.restore(JSON.stringify(s));const old=bridge.export();
 const q=bridge.previewWarehouse('withdrawMaterial',ore,1),cmd={type:q.type,item:q.item,quantity:q.quantity,city:q.city,txId:q.txId,context:'city'};
 store.fail=true;assert.throws(()=>bridge.execute(cmd),/QuotaExceededError/);assert.equal(bridge.export(),old);
 store.fail=false;bridge.execute(cmd);const reopened=createProgressBridge(store,c);assert.equal(reopened.warehouse.rows[0].quantity,1);
 reopened.restore(old);assert.equal(reopened.warehouse.rows[0].quantity,2);assert.throws(()=>reopened.execute(cmd),/desatualizada/);
});
