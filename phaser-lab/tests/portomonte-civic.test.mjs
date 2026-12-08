import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup} from '../src/progress.js';
import {civicNotices,CIVIC_BOARD,civicBoardNear} from '../src/portomonte-civic.js';
import {TOWN_SPAWN,TILE_SIZE,townPath} from '../src/portomonte-map.js';
import {dailyOrder} from '../src/relations.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=()=>stageFromClassic(newClassicState(),c);
test('C59 board is physically reachable and notices do not mutate state',()=>{
 const e=fresh(),before=JSON.stringify(e),p=CIVIC_BOARD.position;
 assert.ok(townPath(TOWN_SPAWN,p).length);assert.equal(civicBoardNear((p.x+.5)*TILE_SIZE,(p.y+.5)*TILE_SIZE).id,CIVIC_BOARD.id);
 assert.equal(civicBoardNear(32,32),null);
 const cards=civicNotices(e,c);assert.equal(cards.length,6);assert.equal(cards.filter(x=>x.kind==='order').length,3);assert.equal(JSON.stringify(e),before);
});
test('C59 canonical delivery uses exact quote, materials, time and local trust once',()=>{
 const e=fresh(),o=dailyOrder(e,c,c.cidadesById.portomonte.mercadores[0].id);e.character.bag[o.itemId]=o.quantity;
 const card=civicNotices(e,c).find(x=>x.id===o.id);assert.equal(card.allowed,true);
 const tx=applyTransaction(e,card.command,c),n=tx.next;
 assert.equal(n.character.bag[o.itemId]||0,0);assert.equal(n.character.gold-e.character.gold,tx.result.gold);
 assert.equal(n.character.relations.cities.portomonte,o.trust);assert.equal(n.character.relations.merchants[o.merchantId],o.trust);
 assert.equal(n.worlds.clock.minute-e.worlds.clock.minute,20);assert.deepEqual(n.character.politics,e.character.politics);
 assert.throws(()=>applyTransaction(n,card.command,c),/indisponível/);
 assert.equal(civicNotices(validatePhaserBackup(JSON.stringify(n),c),c).find(x=>x.id===o.id).status,'Entregue');
});
test('C59 closed merchants, insufficient resources and foreign cities have no delivery action',()=>{
 const e=fresh(),o=dailyOrder(e,c,c.cidadesById.portomonte.mercadores[0].id);delete e.character.bag[o.itemId];
 assert.equal(civicNotices(e,c).find(x=>x.id===o.id).allowed,false);
 e.worlds.clock.minute=0;assert.equal(civicNotices(e,c).find(x=>x.id===o.id).action,null);
 e.character.city='ironwood';assert.deepEqual(civicNotices(e,c),[]);
});
test('C59 political news reflects existing border costs and chronology without fictitious affiliation',()=>{
 const e=fresh();e.character.politics.scores.corte=-30;
 const cards=civicNotices(e,c);assert.match(cards.find(x=>x.id==='routes').consequence,/12 moedas e 30 min/);
 assert.match(cards.find(x=>x.id==='history').detail,/Templo das Sombras permanece/);
 assert.match(cards.find(x=>x.id==='history').consequence,/não alteram pontuação/);
});
