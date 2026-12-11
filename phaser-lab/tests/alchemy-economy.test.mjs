
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,marketQuote,purchasePrice,salePrice,validatePhaserBackup} from '../src/progress.js';
import {preparationValue,merchantStockIds} from '../src/economy.js';
import {ingredientValue,isLocalIngredient,ingredientDemand,discoveryLines,normalizeDiscoveries} from '../src/alchemy-economy.js';
import {buildExpedition} from '../src/regions.js';
import {advanceWorldClock} from '../src/carcaca-time.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=()=>stageFromClassic({...newClassicState(),gold:10000},c);
test('rarity changes effective value without mutating catalog and demand is finite',()=>{
 const base={categoria:'ingrediente',valor:20};assert.deepEqual(['comum','incomum','raro','epico'].map(raridade=>ingredientValue({...base,raridade})),[20,25,33,44]);assert.deepEqual(['comum','incomum','raro','epico'].map(raridade=>ingredientDemand({...base,raridade})),[24,16,8,4]);assert.equal(base.valor,20);
});
test('local ecology replaces placeholder zone for ingredient prices; no profitable instant resale',()=>{
 const s=newClassicState(),id='ing-tundra-cotton',item=c.itensById[id];assert.equal(isLocalIngredient(item,c.cidadesById.thargrid),true);assert.equal(isLocalIngredient(item,c.cidadesById.portomonte),false);
 for(const city of c.cidades)for(const x of Object.values(c.itensById).filter(x=>x.categoria==='ingrediente'))assert.ok(salePrice(s,x,city)<=purchasePrice(s,x,city),city.id+' '+x.id);
});
test('preparation valuation uses strongest two contributors and daily saturation',()=>{
 const p={ingredients:['ing-blue-mountain-flower','ing-butterfly-wing','ing-white-cap'],effects:[{id:'restaurar_saude',origens:[{intensidade:3},{intensidade:2},{intensidade:1}]}],family:'pocao'};
 const q={...p,effects:[{...p.effects[0],origens:p.effects[0].origens.slice(0,2)}]};
 assert.equal(preparationValue(p,c),preparationValue(q,c));assert.ok(preparationValue(p,c,7)<preparationValue(p,c));assert.ok(preparationValue({...p,classification:'impure'},c)<preparationValue(p,c));
});
test('actual sale uses daily demand discount and next day restores quote',()=>{
 const e=fresh(),b=applyTransaction(e,{type:'brewPair',ingredients:['ing-blue-mountain-flower','ing-butterfly-wing']},c).next,id=b.character.alchemy.preparations.at(-1).id;
 const merchantId='portomonte-sofia-do-porto-seguro',cmd={type:'sellPreparation',id,merchantId},q=marketQuote(b,c,cmd);
 const state=JSON.parse(JSON.stringify(b));state.worlds.market[merchantId]={day:Math.floor((0+0)),bought:{},sold:{},preparations:7};
 // get current day from the real sale ledger, not a synthetic date
 const sold=applyTransaction(b,cmd,c).next;state.worlds.market[merchantId]={...sold.worlds.market[merchantId],preparations:7};
 const lower=marketQuote(state,c,cmd);assert.ok(lower.gold<q.gold);assert.equal(applyTransaction(state,cmd,c).result.gold,lower.gold);
 state.worlds.clock=advanceWorldClock(state.worlds.clock,1440).clock;assert.equal(marketQuote(state,c,cmd).gold,q.gold);
});
test('discovery records actual purchase and collection, deduplicates and persists through backup',()=>{
 let e=fresh(),id='ing-blue-mountain-flower',merchantId='portomonte-sofia-do-porto-seguro';
 e=applyTransaction(e,{type:'buy',id,merchantId,quantity:2},c).next;e=applyTransaction(e,{type:'buy',id,merchantId},c).next;
 assert.equal(e.character.alchemy.sources[id].length,1);assert.equal(e.character.alchemy.sources[id][0].detail,merchantId);
 e=applyTransaction(e,{type:'selectRegion',regionId:'ironwood',seed:'ironwood-c13'},c).next;const w=buildExpedition(e.worlds.activeSeed),n=w.nodes.find(x=>x.itemId.startsWith('ing-'));e=applyTransaction(e,{type:'collect',seed:w.seed,nodeId:n.id,world:w},c).next;
 assert.ok(e.character.alchemy.sources[n.itemId].some(x=>x.method==='collect'&&x.place==='ironwood'));assert.deepEqual(validatePhaserBackup(JSON.stringify(e),c).character.alchemy.sources,e.character.alchemy.sources);
 assert.ok(discoveryLines(e.character,c).length>=1);assert.deepEqual(normalizeDiscoveries({'not-an-item':[{method:'collect',place:'ironwood'}]},c),{});
});
