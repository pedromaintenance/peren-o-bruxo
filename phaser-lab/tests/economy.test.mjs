import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,marketQuote,purchasePrice,salePrice} from '../src/progress.js';
import {merchantStockIds,stockAvailable} from '../src/economy.js';
import {advanceWorldClock} from '../src/carcaca-time.js';
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url),'utf8'))])));
const fresh=()=>stageFromClassic({...newClassicState(),gold:10000},c);
test('27 mercadores usam catálogo existente, com provisões em todas as cidades',()=>{
 let total=0;for(const city of c.cidades){let stock=[];for(const m of city.mercadores){total++;const ids=merchantStockIds(city,m,c);assert.ok(ids.length);stock.push(...ids);assert.ok(ids.every(id=>c.itensById[id]));}assert.ok(stock.includes('ger-racoes-de-viagem'));}assert.equal(total,27);
});
test('estoque finito, persistente, reposição pelo dia e rejeição atômica',()=>{
 const env=fresh(),id='mat-agua-purificada',merchantId='portomonte-sofia-do-porto-seguro';
 const tx=applyTransaction(env,{type:'buy',id,quantity:24,merchantId},c);
 assert.equal(tx.next.worlds.market[merchantId].bought[id],24);
 assert.throws(()=>applyTransaction(tx.next,{type:'buy',id,merchantId},c),/Estoque/);
 assert.throws(()=>applyTransaction(env,{type:'buy',id,merchantId:'portomonte-alina-das-conchas'},c),/indisponível/);
 const next=JSON.parse(JSON.stringify(tx.next));
 next.worlds.clock=advanceWorldClock(next.worlds.clock,1440).clock;
 assert.equal(marketQuote(next,c,{type:'buy',id,merchantId}).available,24);
 assert.equal(env.character.gold,10000);
});
test('regional commerce rewards transport of silver but forbids instant same-city arbitrage',()=>{
 const env=fresh(),item=c.itensById['mat-minerio-de-prata'],local=c.cidadesById.thargrid,dest=c.cidadesById.garganta;
 assert.ok(salePrice(env.character,item,dest)>purchasePrice(env.character,item,local));
 for(const city of c.cidades)assert.ok(salePrice(env.character,item,city)<purchasePrice(env.character,item,city));
});
test('sell an actual brewed instance exactly once and retain other preparations',()=>{
 let env=fresh();const brew=applyTransaction(env,{type:'brewPair',ingredients:['ing-blue-mountain-flower','ing-butterfly-wing']},c);env=brew.next;
 const prep=brew.result.preparation,merchantId='portomonte-sofia-do-porto-seguro',command={type:'sellPreparation',id:prep.id,merchantId};
 const quote=marketQuote(env,c,command),tx=applyTransaction(env,command,c);
 assert.equal(tx.next.character.gold,env.character.gold+quote.gold);
 assert.equal(tx.next.character.alchemy.preparations.length,0);
 assert.equal(env.character.alchemy.preparations.length,1);
 assert.throws(()=>applyTransaction(tx.next,command,c),/indisponível/);
 assert.equal(tx.next.worlds.market[merchantId].preparations,1);
});
