import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,toCombatProfile,applyTransaction} from '../src/progress.js';
import {buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {encounterKey,newBattle,stepBattle,battleRng} from '../src/combat.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=()=>stageFromClassic(newClassicState(),c);
const strict=(e,cmd)=>applyTransaction(e,cmd,c,{verifyBattles:true});
function encounter(e){
 const w=buildExpedition(e.worlds.activeSeed),beast=spawnRegionalCreatures(w)[0],key=encounterKey(w.seed,beast.instanceId);
 return {beast,key,b:newBattle(beast,toCombatProfile(e,c),key)};
}
function win(e){
 const {key,b:initial}=encounter(e);let b=initial;const rng=battleRng(key+':round'),actions=[];
 while(b.status==='active'&&actions.length<100){actions.push('attack');b=stepBattle(b,'attack',rng).state;}
 assert.equal(b.status,'won');return {type:'victory',battle:b,actions};
}
test('strict settlement rejects arbitrary keys and missing action logs without mutation',()=>{
 const e=fresh(),cmd=win(e),before=JSON.stringify(e);
 assert.throws(()=>strict(e,{...cmd,battle:{...cmd.battle,key:'outside::fabricated'}}),/rota ativa/);
 assert.throws(()=>strict(e,{...cmd,actions:[]}),/sequência/);
 assert.equal(JSON.stringify(e),before);
});
test('strict settlement rejects wrong enemy, impossible victory and extra actions',()=>{
 const e=fresh(),cmd=win(e);
 assert.throws(()=>strict(e,{...cmd,battle:{...cmd.battle,enemyId:'mob-ettercap'}}),/rota ativa/);
 assert.throws(()=>strict(e,{...cmd,actions:['defend']}),/Desfecho/);
 assert.throws(()=>strict(e,{...cmd,actions:[...cmd.actions,'attack']}),/Sequência/);
});
test('strict settlement derives hp, mana, loot and rewards by replay and remains idempotent',()=>{
 const e=fresh(),cmd=win(e),expected=strict(e,cmd),actual=strict(e,{...cmd,battle:{...cmd.battle,playerHp:999999,playerMp:999999,gold:999999,weaponWear:0,potions:0}});
 assert.deepEqual(actual.next,expected.next);
 assert.equal(strict(actual.next,cmd).applied,false);
});
test('strict escape uses real encounter and no reward',()=>{
 const e=fresh(),{b}=encounter(e),t=strict(e,{type:'escape',battle:{...b,status:'fled'},actions:['flee']});
 assert.equal(t.next.character.gold,e.character.gold);assert.equal(t.next.character.kills,e.character.kills);
});
test('repeated ice cannot suppress consecutive enemy turns',()=>{
 const e=fresh(),key='test-ice',b=newBattle({type:'mob-ettercap',name:'Ettercap'},toCombatProfile(e,c),key);
 const first=stepBattle(b,'spell:mag-raio-de-gelo',()=>0);
 assert.ok(first.events.some(x=>x.kind==='frozen'));
 const second=stepBattle(first.state,'spell:mag-raio-de-gelo',()=>0);
 assert.ok(!second.events.some(x=>x.kind==='frozen'));assert.ok(second.events.some(x=>x.source==='enemy'&&x.kind==='hit'));
});
