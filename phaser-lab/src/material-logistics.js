/** DG38 — local experimental storage for fungible production inputs.
 * Storage balances are derived from the committed transfer ledger. No teleporting
 * stock, merchant coupling, capacity guesses or re-identification of equipment.
 */
import {clockPosition} from './carcaca-time.js';
export const WAREHOUSE_MODEL='warehouse-preview-v1',WAREHOUSE_MINUTES=5,MAX_TRANSFER=100,MAX_STOCK=1000000;
const need=(x,m)=>{if(!x)throw Error(m)},count=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX_STOCK;
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
export const storable=item=>Boolean(item&&['material','ingrediente'].includes(item.categoria));
const direction=type=>type==='depositMaterial'?1:type==='withdrawMaterial'?-1:0;
export function warehouseBalances(env,c){
 const rows=[],balances={},seen=new Set();
 for(const [key,r] of Object.entries(env.ledger)){
  if(!key.startsWith('warehouse:')&&!Object.hasOwn(r||{},'warehouse'))continue;
  const m=/^warehouse:(0|[1-9]\d*):([1-9]\d*)$/.exec(key),w=r?.warehouse,sign=direction(r?.type);
  need(m&&sign&&record(w)&&Object.keys(w).length===10&&w.model===WAREHOUSE_MODEL&&w.timeline===Number(m[1])&&w.revision===Number(m[2])&&Number.isSafeInteger(w.timeline)&&w.timeline<=(env.preparationTimeline??0)&&Number.isSafeInteger(w.revision)&&w.revision<=env.revision&&!seen.has(w.revision),'Recibo de armazém inválido.');
  need(Object.hasOwn(c.cidadesById,w.city)&&Object.hasOwn(c.itensById,r.item)&&storable(c.itensById[r.item])&&Number.isSafeInteger(r.quantity)&&r.quantity>0&&r.quantity<=MAX_TRANSFER,'Item, cidade ou quantidade de armazém inválida.');
  need(count(w.storedBefore)&&count(w.storedAfter)&&count(w.bagBefore)&&count(w.bagAfter)&&w.storedAfter-w.storedBefore===sign*r.quantity&&w.bagBefore-w.bagAfter===sign*r.quantity,'Conservação de estoque divergente.');
  need(Number.isSafeInteger(w.start)&&w.start>=0&&w.end===w.start+WAREHOUSE_MINUTES&&w.end<=clockPosition(env.worlds.clock)&&r.cost?.minutes===WAREHOUSE_MINUTES,'Cronologia de armazém divergente.');
  seen.add(w.revision);rows.push(r);
 }
 rows.sort((a,b)=>a.warehouse.revision-b.warehouse.revision);
 let lastEnd=0,lastTimeline=0;
 for(const r of rows){
  const w=r.warehouse,city=balances[w.city]??={};
  need(w.start>=lastEnd&&w.timeline>=lastTimeline&&(city[r.item]||0)===w.storedBefore,'Histórico de armazém divergente.');
  if(w.storedAfter)city[r.item]=w.storedAfter;else delete city[r.item];
  lastEnd=w.end;lastTimeline=w.timeline;
 }
 return balances;
}
export function previewWarehouse(env,c,type,item,quantity){
 const s=env.character,sign=direction(type);
 need(sign&&s.survival.alive&&s.hp>0&&env.worlds.clock.dimension==='carcaca','Armazém indisponível nesta condição.');
 need(Object.hasOwn(c.cidadesById,s.city),'Cidade de armazém inválida.');
 need(Object.hasOwn(c.itensById,item)&&storable(c.itensById[item]),'Somente ingredientes e materiais podem ser armazenados.');
 need(Number.isSafeInteger(quantity)&&quantity>=1&&quantity<=MAX_TRANSFER,'Quantidade deve estar entre 1 e 100.');
 const storedBefore=warehouseBalances(env,c)[s.city]?.[item]||0,bagBefore=s.bag[item]||0;
 const storedAfter=storedBefore+sign*quantity,bagAfter=bagBefore-sign*quantity;
 need(count(storedAfter)&&count(bagAfter),'Saldo insuficiente ou limite de estoque excedido.');
 const timeline=env.preparationTimeline??0,revision=env.revision+1,start=clockPosition(env.worlds.clock);
 need(Number.isSafeInteger(revision),'Limite de revisões excedido.');
 return {type,item,quantity,city:s.city,txId:'warehouse:'+timeline+':'+revision,warehouse:{model:WAREHOUSE_MODEL,timeline,revision,city:s.city,storedBefore,storedAfter,bagBefore,bagAfter,start,end:start+WAREHOUSE_MINUTES}};
}
export function warehouseReplay(receipt,command){
 need(receipt.type===command.type&&receipt.item===command.item&&receipt.quantity===command.quantity&&receipt.warehouse.city===command.city&&command.context==='city','Identidade de transferência divergente.');
 return receipt;
}
export function warehouseView(env,c){
 const stock=warehouseBalances(env,c),city=env.character.city;
 return {city,rows:Object.entries(stock[city]||{}).map(([id,quantity])=>({id,quantity,name:c.itensById[id].nome})).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')),cities:Object.entries(stock).filter(([,items])=>Object.keys(items).length).map(([id,items])=>({id,name:c.cidadesById[id].nome,quantity:Object.values(items).reduce((n,q)=>n+q,0)}))};
}
/** Only existing catalog mass is counted; unknown units are not zero mass.
 * No assumed unit, limit, speed penalty, or inferred prepared-flask weight.
 */
export function loadReport(s,c){
 let knownWeight=0,knownUnits=0,unknownUnits=0;
 const weigh=(id,n)=>{const p=c.itensById[id]?.peso;if(typeof p==='number'&&Number.isFinite(p)&&p>=0){knownWeight+=p*n;knownUnits+=n;}else unknownUnits+=n;};
 for(const [id,n] of Object.entries(s.bag||{}))weigh(id,n);
 for(const id of Object.values(s.equip||{}))if(id)weigh(id,1);
 unknownUnits+=(s.alchemy?.preparations||[]).length;
 return {knownWeight:Math.round(knownWeight*1000)/1000,knownUnits,unknownUnits,complete:unknownUnits===0};
}
