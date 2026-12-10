import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,purchasePrice,salePrice,validatePhaserBackup} from '../src/progress.js';
import {buildExpedition} from '../src/regions.js';
import {resourceAction} from '../src/ecology.js';
import {merchantStockIds} from '../src/economy.js';
import {advanceWorldClock} from '../src/carcaca-time.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=()=>stageFromClassic(newClassicState(),c);
const tx=(e,command)=>applyTransaction(e,command,c);
test('collection uses canonical node, quantity and action time, not UI payload',()=>{
 const e=fresh(),world=buildExpedition(e.worlds.activeSeed),n=world.nodes[0],before=JSON.stringify(e);
 const command={type:'collect',seed:world.seed,nodeId:n.id,world:{seed:world.seed,nodes:[{...n,itemId:'mat-agua-purificada',count:99}]}};
 const t=tx(e,command);
 assert.equal(JSON.stringify(e),before);assert.equal(t.result.item,n.itemId);assert.equal(t.result.quantity,n.count);
 assert.equal(t.result.cost.minutes,resourceAction(n,world).minutes);
 assert.equal(t.next.character.bag[n.itemId],(e.character.bag[n.itemId]||0)+n.count);
 assert.equal(tx(validatePhaserBackup(JSON.stringify(t.next),c),command).applied,false);
});
test('unknown node and inactive map are rejected atomically',()=>{
 const e=fresh(),before=JSON.stringify(e),world=buildExpedition('murin-c26-inactive');
 assert.throws(()=>tx(e,{type:'collect',seed:e.worlds.activeSeed,nodeId:'fake',world:{seed:e.worlds.activeSeed,nodes:[{id:'fake',itemId:'mat-agua-purificada',count:99}]}}),/mapa/);
 assert.throws(()=>tx(e,{type:'collect',seed:world.seed,nodeId:world.nodes[0].id,world}),/rota ativa/);
 assert.equal(JSON.stringify(e),before);
});
test('legacy seed change respects cooldown, location and reload',()=>{
 let e=tx(fresh(),{type:'selectSeed',seed:'murin-c26-a'}).next;
 const before=JSON.stringify(e);
 assert.throws(()=>tx(e,{type:'selectSeed',seed:'murin-c26-b'}),/24 horas/);
 assert.throws(()=>tx(e,{type:'selectSeed',seed:'garganta-c26-b'}),/viagem regional/);
 assert.equal(JSON.stringify(e),before);
 e=validatePhaserBackup(JSON.stringify(e),c);
 assert.throws(()=>tx(e,{type:'selectSeed',seed:'murin-c26-b'}),/24 horas/);
 e.worlds.clock=advanceWorldClock(e.worlds.clock,1440).clock;
 assert.equal(tx(e,{type:'selectSeed',seed:'murin-c26-b'}).next.worlds.activeSeed,'murin-c26-b');
});
test('positive trading spread at all tested commerce skills and catalogued stocks',()=>{
 for(const points of [0,9,100,625,2500,500000]){
  const s=newClassicState();s.skills.comercio=points;
  for(const city of c.cidades)for(const id of new Set(city.mercadores.flatMap(m=>merchantStockIds(city,m,c)))){
   const item=c.itensById[id];assert.ok(salePrice(s,item,city)<purchasePrice(s,item,city),city.id+' '+id);
  }
 }
});
