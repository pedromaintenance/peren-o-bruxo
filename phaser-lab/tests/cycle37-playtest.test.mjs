import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,createProgressBridge,PHASER_KEY,CLASSIC_KEY} from '../src/progress.js';
import {buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {newBattle,encounterKey,BATTLE_MONSTERS,stepBattle,battleRng} from '../src/combat.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};};
test('calibrated mode has independent save, original and classic bytes stay unchanged',()=>{
 const s=memory();s.setItem(CLASSIC_KEY,'classic untouched');
 const original=createProgressBridge(s,c,{verifyBattles:true});
 original.execute({type:'buy',id:'mat-agua-purificada'});
 const before=s.getItem(PHASER_KEY);
 const pilot=createProgressBridge(s,c,{regionalPilot:'calibrated'});
 assert.equal(pilot.state.gold,180);assert.notEqual(pilot.key,original.key);
 pilot.execute({type:'buy',id:'ger-racoes-de-viagem'});
 assert.equal(s.getItem(PHASER_KEY),before);assert.equal(s.getItem(CLASSIC_KEY),'classic untouched');
 const reopened=createProgressBridge(s,c,{regionalPilot:'calibrated'});
 assert.deepEqual(reopened.read(),pilot.read());
 assert.deepEqual(createProgressBridge(s,c).read(),original.read());
});
test('calibrated bridge reconstructs combat using same curve and refuses fabricated receipts',()=>{
 const bridge=createProgressBridge(memory(),c,{regionalPilot:'calibrated'});
 bridge.execute({type:'selectRegion',regionId:'thargrid',seed:'thargrid-c37-test'});
 const world=buildExpedition(bridge.read().worlds.activeSeed),beast=spawnRegionalCreatures(world)[0],key=encounterKey(world.seed,beast.instanceId);
 let b=newBattle(beast,bridge.combatProfile(),key);
 assert.equal(b.hp,Math.round(BATTLE_MONSTERS[beast.type].hp*1.15));
 assert.throws(()=>bridge.finishBattle({...b,status:'won',key:'fake::receipt'},['attack']),/rota ativa/);
 const rng=battleRng(key+':round'),actions=[];
 while(b.status==='active'&&actions.length<60){actions.push('attack');b=stepBattle(b,'attack',rng).state;}
 if(b.status==='active'){actions.push('flee');b=stepBattle(b,'flee',rng).state;}
 const tx=bridge.finishBattle(b,actions);assert.ok(tx.applied);
 assert.equal(bridge.finishBattle(b,actions).applied,false);
});
