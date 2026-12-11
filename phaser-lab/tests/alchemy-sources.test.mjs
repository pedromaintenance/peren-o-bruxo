
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ALCHEMY_NODES,ALCHEMY_STOCK,ALCHEMY_LOOT,alchemyLoot} from '../src/alchemy-sources.js';
import {REGIONS,buildExpedition} from '../src/regions.js';
import {REGION_FAUNA} from '../src/bestiary.js';
import {BATTLE_MONSTERS,newBattle,defaultProfile,settleBattle} from '../src/combat.js';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction} from '../src/progress.js';
import {merchantStockIds,stockCapacity} from '../src/economy.js';
import {nearWater,resourceAction} from '../src/ecology.js';
import {reachableCells,buildForest} from '../src/world.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const cur=c.curadoria_ingredientes.itens;
test('all 111 ingredients have declared renewable sources in reachable regions or cities',()=>{
 const sources=new Set();
 for(const r of REGIONS){for(const x of r.resources)sources.add(x.id);for(const [id] of ALCHEMY_NODES[r.id]||[])sources.add(id);
 for(const m of REGION_FAUNA[r.id]||[]){sources.add(BATTLE_MONSTERS[m].drop);for(const id of ALCHEMY_LOOT[m]||[])sources.add(id);}}
 for(const city of c.cidades.filter(x=>REGIONS.some(r=>r.city===x.id)))for(const m of city.mercadores)for(const id of merchantStockIds(city,m,c))sources.add(id);
 assert.deepEqual(Object.keys(cur).filter(id=>!sources.has(id)),[]);
});
test('new sites are deterministic, reachable, use real bank tiles for fish, and all appear over seed sample',()=>{
 for(const r of REGIONS){const seen=new Set();for(let i=0;i<15;i++){const w=buildExpedition(r.id+'-c12-'+i),reachable=reachableCells(w);assert.deepEqual(w.nodes,buildExpedition(w.seed).nodes);assert.equal(new Set(w.nodes.map(n=>n.id)).size,w.nodes.length);for(const n of w.nodes.filter(n=>n.id.startsWith('eco-alchemy-v1-'))){seen.add(n.itemId);assert.ok(cur[n.itemId]);assert.ok(reachable.has(n.x+','+n.y));assert.ok(resourceAction(n,w).minutes>=12);if(n.kind==='fish')assert.ok(nearWater(w,n.x,n.y));assert.equal(n.rarity,cur[n.itemId].raridade);}}for(const [id] of ALCHEMY_NODES[r.id]||[])assert.ok(seen.has(id),r.id+': '+id);}
});
test('existing Murin coordinates and claims remain unchanged',()=>{
 const old=buildForest('murin-c12-old'),w=buildExpedition(old.seed);assert.deepEqual(w.nodes.filter(n=>!n.id.startsWith('eco-alchemy-v1-')),old.nodes);
});
test('merchant rarity limits and profiles, no new item absent from catalog',()=>{
 for(const [city,profiles] of Object.entries(ALCHEMY_STOCK))for(const [profile,ids] of Object.entries(profiles)){const loc=c.cidadesById[city],m=loc.mercadores.find(m=>m.perfil===profile);assert.ok(m);for(const id of ids){assert.ok(merchantStockIds(loc,m,c).includes(id));assert.equal(stockCapacity(c.itensById[id]),({comum:8,incomum:4,raro:2,epico:1})[cur[id].raridade]);}}
});
test('species-specific loot is additive and cannot be awarded twice',()=>{
 for(const [id,items] of Object.entries(ALCHEMY_LOOT)){assert.ok(Object.values(REGION_FAUNA).some(pool=>pool.includes(id)));const profile=defaultProfile(),b={...newBattle({type:id,name:id},profile,'c12-'+id),status:'won'};const tx=settleBattle(profile,b);for(const item of items)assert.equal(tx.profile.bag[item],1);assert.deepEqual(tx.reward.items,alchemyLoot(id,BATTLE_MONSTERS[id].drop));assert.equal(settleBattle(tx.profile,b).applied,false);}
});
test('new resource grants actual item once through the save transaction',()=>{
 let e=stageFromClassic(newClassicState(),c);const first=applyTransaction(e,{type:'selectRegion',regionId:'ironwood',seed:'ironwood-c12-collect'},c);e=first.next;const w=buildExpedition(first.result.seed),node=w.nodes.find(n=>n.id.startsWith('eco-alchemy-v1-'));assert.ok(node);const before=e.character.bag[node.itemId]||0;const tx=applyTransaction(e,{type:'collect',seed:w.seed,nodeId:node.id,world:w},c);assert.equal(tx.next.character.bag[node.itemId],before+node.count);assert.equal(applyTransaction(tx.next,{type:'collect',seed:w.seed,nodeId:node.id,world:w},c).applied,false);
});
