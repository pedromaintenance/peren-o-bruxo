import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,marketQuote} from '../src/progress.js';
import {buyerDirectory,merchantStockIds,merchantAccepts,demandAvailable} from '../src/economy.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
test('directory agrees with every eligible merchant without mutating the save',()=>{
 const e=stageFromClassic(newClassicState(),c),before=JSON.stringify(e);
 for(const id of ['ing-deathbell','ing-butterfly-wing','mat-minerio-de-prata','ger-racoes-de-viagem','eq-adaga-de-prata']){
  const rows=buyerDirectory(e,c,id),expected=c.cidades.flatMap(city=>city.mercadores.filter(m=>merchantAccepts(m,c.itensById[id])||merchantStockIds(city,m,c).includes(id)).map(m=>m.id));
  assert.deepEqual(rows.map(r=>r.merchantId).sort(),expected.sort());
  for(const r of rows)assert.equal(r.available,demandAvailable(e,c.cidadesById[r.cityId].mercadores.find(m=>m.id===r.merchantId),c.itensById[id]));
 }
 assert.deepEqual(buyerDirectory(e,c,'not-an-item'),[]);assert.equal(JSON.stringify(e),before);
});
test('directory updates demand after actual sale, and remote buyer cannot buy remotely',()=>{
 let e=stageFromClassic(newClassicState(),c),id='ing-blue-mountain-flower';
 const row=buyerDirectory(e,c,id).find(r=>r.local&&r.available>0),remote=buyerDirectory(e,c,id).find(r=>!r.local);
 assert.ok(row&&remote);
 assert.throws(()=>marketQuote(e,c,{type:'sell',id,merchantId:remote.merchantId}),/não negocia/);
 const t=applyTransaction(e,{type:'sell',id,quantity:1,merchantId:row.merchantId},c);e=t.next;
 assert.equal(buyerDirectory(e,c,id).find(r=>r.merchantId===row.merchantId).available,row.available-1);
 assert.equal(e.character.bag[id],1);
});
