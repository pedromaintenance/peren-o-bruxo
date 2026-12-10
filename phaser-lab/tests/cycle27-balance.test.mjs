import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,marketQuote,purchasePrice,salePrice} from '../src/progress.js';
import {professionalOffers,professionalStatus} from '../src/professional-orders.js';
import {advanceWorldClock} from '../src/carcaca-time.js';
import {merchantStockIds,stockAvailable} from '../src/economy.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const tx=(e,cmd)=>applyTransaction(e,cmd,c).next;
const fresh=(city='portomonte')=>stageFromClassic({...newClassicState(),city},c);
const ration='ger-racoes-de-viagem';
test('alchemist can restock both common ingredients and cover one ration from one pure preparation',()=>{
 let e=fresh();const initial=e.character.gold,ids=['ing-blue-mountain-flower','ing-butterfly-wing'];
 for(const id of ids)e=tx(e,{type:'buy',id});
 e=tx(e,{type:'brewPair',ingredients:ids});
 e=tx(e,{type:'sellPreparation',id:e.character.alchemy.preparations.at(-1).id});
 assert.ok(e.character.gold-initial>=marketQuote(e,c,{type:'buy',id:ration}).gold);
});
test('Thargrid imports finite iron, with daily replenishment and no free resale',()=>{
 let e=fresh('thargrid');const city=c.cidadesById.thargrid,m=city.mercadores.find(x=>x.perfil==='mineracao'),id='mat-ferro-bruto',item=c.itensById[id];
 assert.ok(merchantStockIds(city,m,c).includes(id));
 const cap=stockAvailable(e,m,item);assert.ok(cap>0);
 e=tx(e,{type:'buy',id,merchantId:m.id,quantity:cap});
 assert.equal(stockAvailable(e,m,item),0);
 assert.throws(()=>tx(e,{type:'buy',id,merchantId:m.id}),/Estoque/);
 e.worlds.clock=advanceWorldClock(e.worlds.clock,1440).clock;
 assert.equal(stockAvailable(e,m,item),cap);
 assert.ok(salePrice(e.character,item,city)<purchasePrice(e.character,item,city));
});
test('apprentice training unlocks paid maintenance and weekly work covers seven rations',()=>{
 let e=fresh('thargrid');e=tx(e,{type:'urbanService',id:'train-forja'});
 const start=e.character.gold;
 for(const kind of ['repair','upgrade']){
  e=tx(e,{type:'buy',id:'mat-ferro-bruto'});
  const q=professionalOffers(e,c).find(x=>x.kind===kind&&x.allowed);assert.ok(q,kind);
  e=tx(e,{type:'acceptProfessional',id:q.id});
  e=tx(e,{type:'deliverProfessional',id:professionalStatus(e,c).id});
 }
 assert.ok(e.character.gold-start>=7*marketQuote(e,c,{type:'buy',id:ration}).gold);
});
test('five-unit silver cargo makes more than one ration before travel and risk',()=>{
 let e=fresh('thargrid');const start=e.character.gold,id='mat-minerio-de-prata';
 e=tx(e,{type:'buy',id,quantity:5});
 e=tx(e,{type:'selectRegion',regionId:'garganta',seed:'garganta-c27-trade'});
 e=tx(e,{type:'sell',id,quantity:5});
 assert.ok(e.character.gold-start>=marketQuote(e,c,{type:'buy',id:ration}).gold);
});
