
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,purchasePrice} from '../src/progress.js';
import {dailyOrder,relationInfo,normalizeRelations,stockBonus,matchingPreparations} from '../src/relations.js';
import {advanceWorldClock} from '../src/carcaca-time.js';
import {stockAvailable,stockCapacity} from '../src/economy.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=()=>stageFromClassic({...newClassicState(),gold:10000},c);
const merchantId='portomonte-sofia-do-porto-seguro';
test('old save defaults to empty relations and restores source notebook',()=>{const e=fresh();assert.deepEqual(e.character.relations,{cities:{},merchants:{},completed:{}});assert.deepEqual(validatePhaserBackup(JSON.stringify(e),c).character.alchemy.sources,{});});
test('orders deterministic per day, merchant and city; delivery consumes once and grants trust',()=>{
 const e=fresh(),o=dailyOrder(e,c,merchantId);assert.deepEqual(o,dailyOrder(e,c,merchantId));assert.equal(o.kind,'item');e.character.bag[o.itemId]=o.quantity;
 const before=JSON.stringify(e),cmd={type:'fulfillOrder',id:o.id,merchantId};const tx=applyTransaction(e,cmd,c);
 assert.equal(JSON.stringify(e),before);assert.equal(tx.next.character.bag[o.itemId]||0,0);assert.equal(tx.next.character.relations.cities.portomonte,2);assert.equal(tx.next.character.relations.merchants[merchantId],2);
 assert.ok(tx.result.gold<=purchasePrice(e.character,c.itensById[o.itemId],c.cidadesById.portomonte)*o.quantity);
 assert.throws(()=>applyTransaction(tx.next,cmd,c),/indisponível/);
 const next=validatePhaserBackup(JSON.stringify(tx.next),c);assert.equal(dailyOrder(next,c,merchantId).completed,true);
 next.worlds.clock=advanceWorldClock(next.worlds.clock,1440).clock;assert.notEqual(dailyOrder(next,c,merchantId).id,o.id);assert.equal(dailyOrder(next,c,merchantId).completed,false);
});
test('wrong city, missing stock and forged order cannot award gold',()=>{
 const e=fresh(),o=dailyOrder(e,c,merchantId);delete e.character.bag[o.itemId];const before=JSON.stringify(e);
 assert.throws(()=>applyTransaction(e,{type:'fulfillOrder',id:o.id,merchantId},c),/Materiais/);
 assert.throws(()=>applyTransaction(e,{type:'fulfillOrder',id:'fake',merchantId},c),/indisponível/);
 assert.equal(dailyOrder(e,c,'ironwood-snoop-bog'),null);assert.equal(JSON.stringify(e),before);
});
test('trust unlocks extra rare stock without hiding existing sources',()=>{
 const e=fresh(),m=c.cidadesById.ironwood.mercadores.find(x=>x.perfil==='alquimia'),item=c.itensById['ing-spriggan-sap'];
 assert.equal(stockAvailable(e,m,item),stockCapacity(item));e.character.relations.merchants[m.id]=30;assert.equal(stockAvailable(e,m,item),stockCapacity(item)+1);e.character.relations.merchants[m.id]=60;assert.equal(stockBonus(e.character,m,item),2);
 assert.equal(relationInfo(e.character,c.cidadesById.ironwood,m).label,'Referência comercial');
});
test('alchemical order consumes only compatible prepared instance and no impure',()=>{
 const e=fresh();e.character.relations.merchants[merchantId]=10;let o;
 for(let i=0;i<20;i++){o=dailyOrder(e,c,merchantId);if(o.kind==='preparation')break;e.worlds.clock=advanceWorldClock(e.worlds.clock,1440).clock;}
 assert.equal(o.kind,'preparation');
 const p={id:'preparo-c14',advanced:1,family:o.family,ingredients:['ing-blue-mountain-flower','ing-butterfly-wing'],effects:[{id:'restaurar_saude',origens:[{intensidade:2},{intensidade:2}]}]};
 e.character.alchemy.preparations=[p,{...p,id:'preparo-impuro',classification:'impure'}];assert.deepEqual(matchingPreparations(e.character,o).map(x=>x.id),[p.id]);
 const cmd={type:'fulfillOrder',id:o.id,merchantId,preparationId:p.id};const tx=applyTransaction(e,cmd,c);assert.deepEqual(tx.next.character.alchemy.preparations.map(x=>x.id),['preparo-impuro']);assert.equal(tx.next.character.relations.merchants[merchantId],13);
});
test('historical invasion changes Boca order urgency without rewriting lore',()=>{
 const e=fresh();e.character.city='boca-abismo';const m=c.cidadesById['boca-abismo'].mercadores[0].id;
 assert.equal(dailyOrder(e,c,m).urgent,false);e.worlds.historicalFlags.abismo_invadido_por_demonios=true;assert.equal(dailyOrder(e,c,m).urgent,true);
 assert.deepEqual(normalizeRelations({cities:{fake:90,portomonte:999},merchants:{fake:5}},c),{cities:{portomonte:100},merchants:{},completed:{}});
});
