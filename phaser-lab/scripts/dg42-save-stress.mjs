/** Real engine transactions, synthetic initial stock, ordinary mortal biology.
 * No injected receipts, no fabricated growth curve, no real player saves.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {buildCatalogs,newClassicState,stageFromClassic,createProgressBridge,validatePhaserBackup,PHASER_KEY} from '../src/progress.js';
import {clockPosition} from '../src/carcaca-time.js';
import {utf8Bytes} from '../src/save-budget.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const pair=['ing-emperor-parasol-moss','ing-luna-moth-wing'],ore='mat-ferro-bruto';
const raw=newClassicState();for(const id of pair)raw.bag[id]=250;raw.bag['ger-racoes-de-viagem']=250;
class Store{constructor(){this.m=new Map()}getItem(k){return this.m.get(k)??null}setItem(k,v){this.m.set(k,String(v))}}
const storage=new Store();storage.setItem(PHASER_KEY,JSON.stringify(stageFromClassic(raw,c)));
let b=createProgressBridge(storage,c),start=clockPosition(b.clock),first=null,measurements=[],times=[];
function exec(cmd){const t=performance.now(),r=b.execute(cmd);times.push(performance.now()-t);assert.equal(r.applied,true);assert.ok(b.state.survival.alive);return r.result;}
function transfer(type){const q=b.previewWarehouse(type,ore,1);return exec({type:q.type,item:q.item,quantity:q.quantity,city:q.city,txId:q.txId,context:'city'});}
function snapshot(cycles){
 const s=b.read(),compact=b.exportCompact(),pretty=b.export(),t=performance.now();
 assert.deepEqual(validatePhaserBackup(compact,c),s);
 const validateMs=performance.now()-t;
 const sorted=times.slice().sort((a,b)=>a-b);
 const row={cycles,revision:s.revision,minutes:clockPosition(b.clock)-start,compactBytes:utf8Bytes(compact),prettyBytes:utf8Bytes(pretty),ledger:Object.keys(s.ledger).length,preparations:Object.keys(s.preparationRegistry?.records||{}).length,history:s.history.length,journal:s.character.journal.length,warehouse:b.warehouse.rows,medianTransactionMs:sorted.length?Number(sorted[Math.floor(sorted.length/2)].toFixed(3)):null,validateMs:Number(validateMs.toFixed(3))};
 assert.equal(row.preparations,cycles);assert.equal(row.ledger,cycles*3);assert.equal(row.warehouse.length,0);assert.equal(s.character.bag[ore],raw.bag[ore]);assert.equal(s.character.alchemy.preparations.length,0);
 measurements.push(row);console.log('DG42_STRESS '+JSON.stringify(row));times=[];
}
snapshot(0);
for(let i=1;i<=250;i++){
 const p=exec({type:'brewPair',ingredients:pair}).preparation;
 const use={type:'usePreparation',id:p.id,context:'exploration'};exec(use);first??=use;
 transfer('depositMaterial');transfer('withdrawMaterial');
 if(i%8===0)exec({type:'sleep',hours:8});
 if(b.state.survival.hunger<65)exec({type:'eat',id:'ger-racoes-de-viagem'});
 if([25,100,250].includes(i)){
  b=createProgressBridge(storage,c);snapshot(i);
 }
}
const before=b.exportCompact();assert.equal(b.execute(first).applied,false);assert.equal(b.exportCompact(),before);
const ledger=b.read().ledger,reg=b.read().preparationRegistry;const restored=b.restore(before);
assert.deepEqual(restored.ledger,ledger);assert.deepEqual(restored.preparationRegistry.records,reg.records);
assert.equal(restored.character.bag[ore],raw.bag[ore]);assert.equal(restored.character.bag[pair[0]]??0,0);
assert.ok(restored.preparationRegistry.nextSerial>=reg.nextSerial);
assert.equal(b.execute(first).applied,false);
const report={schema:'peren.dg42.stress.v1',synthetic:true,cycles:250,measurements,replayedOldReceipt:true,restoredWithoutLoss:true,scope:'Repeated canonical regeneration, local deposit/withdraw, normal meals and sleep; timings runner-specific, not a forecast of every save.'};
writeFileSync(process.argv[2]||'/tmp/dg42-stress.json',JSON.stringify(report,null,2)+'\n');
if(process.argv[3])writeFileSync(process.argv[3],b.exportCompact()); // synthetic snapshot only
