import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup} from '../src/progress.js';
import {ARTISAN_ORDERS,professionalOffers,professionalStatus} from '../src/professional-orders.js';
import {demandAvailable,merchantStockIds,stockCapacity} from '../src/economy.js';
import {bagGear} from '../src/equipment-condition.js';
import {advanceWorldClock} from '../src/carcaca-time.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const tx=(e,cmd)=>applyTransaction(e,cmd,c);
const offer=(e,kind)=>professionalOffers(e,c).find(q=>q.kind===kind);
function fresh(kind,old=0){
 const p=ARTISAN_ORDERS[kind],r=c.receitasById[p.recipe],s=newClassicState();
 s.city=p.city;s.gold=1000;s.skills[r.pericia]=300;
 for(const i of r.ingredientes)s.bag[i.item]=i.quantidade*(p.batches+2);
 if(old)s.bag[r.resultado]=old;
 return stageFromClassic(s,c);
}
for(const [kind,p] of Object.entries(ARTISAN_ORDERS)){
 test(kind+' commission requires exact new batches, persists and pays once',()=>{
  let e=fresh(kind,8),q=offer(e,kind),r=c.receitasById[p.recipe];
  assert.ok(q.allowed);
  const city=c.cidadesById[p.city];
  for(const i of r.ingredientes)assert.ok(city.mercadores.some(m=>merchantStockIds(city,m,c).includes(i.item)&&stockCapacity(c.itensById[i.item])>=i.quantidade*p.batches),i.item);
  e=tx(e,{type:'acceptProfessional',id:q.id}).next;
  assert.equal(professionalStatus(e,c).ready,false);
  for(let i=0;i<p.batches;i++){
   e=tx(e,{type:'craft',id:p.recipe}).next;
   e=validatePhaserBackup(JSON.stringify(e),c);
   assert.equal(professionalStatus(e,c).ready,i===p.batches-1);
  }
  const status=professionalStatus(e,c),before=e.character.gold,owned=e.character.bag[r.resultado];
  const delivered=tx(e,{type:'deliverProfessional',id:q.id});
  assert.equal(delivered.next.character.gold,before+status.base);
  assert.equal(delivered.next.character.bag[r.resultado],owned-status.quantity);
  if(p.gear){assert.ok(status.gearIds.every(id=>!delivered.next.character.gear.instances.some(x=>x.id===id)));assert.equal(bagGear(delivered.next.character,r.resultado).length,8);}
  assert.equal(offer(delivered.next,kind).allowed,false);
  assert.throws(()=>tx(delivered.next,{type:'deliverProfessional',id:q.id}));
 });
}
test('selling fungible products invalidates credit even with sufficient older stock',()=>{
 let e=fresh('cook',8),q=offer(e,'cook'),p=ARTISAN_ORDERS.cook,r=c.receitasById[p.recipe];
 e=tx(e,{type:'acceptProfessional',id:q.id}).next;
 for(let i=0;i<p.batches;i++)e=tx(e,{type:'craft',id:p.recipe}).next;
 assert.ok(professionalStatus(e,c).ready);
 e=tx(e,{type:'sell',id:r.resultado,quantity:1}).next;
 e=validatePhaserBackup(JSON.stringify(e),c);
 assert.ok(e.character.bag[r.resultado]>=q.quantity);
 assert.equal(professionalStatus(e,c).ready,false);
 assert.throws(()=>tx(e,{type:'deliverProfessional',id:q.id}),/pendentes/);
 e=tx(e,{type:'craft',id:p.recipe}).next;assert.ok(professionalStatus(e,c).ready);
});
test('retail demand for finished rings saturates and replenishes next day',()=>{
 let e=fresh('jewel',8),q=offer(e,'jewel'),item=c.itensById[q.itemId],merchant=q.merchant;
 assert.equal(demandAvailable(e,merchant,item),2);
 e=tx(e,{type:'sell',id:item.id,quantity:2,merchantId:merchant.id}).next;
 assert.equal(demandAvailable(e,merchant,item),0);
 assert.throws(()=>tx(e,{type:'sell',id:item.id,merchantId:merchant.id}),/Demanda/);
 e.worlds.clock=advanceWorldClock(e.worlds.clock,1440).clock;
 assert.equal(demandAvailable(e,merchant,item),2);
});
