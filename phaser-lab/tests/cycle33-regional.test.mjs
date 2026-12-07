import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {REGIONAL_PRESSURE,regionalCombatStats} from '../src/regional-difficulty.js';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,toCombatProfile} from '../src/progress.js';
import {buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {newBattle,encounterKey,BATTLE_MONSTERS} from '../src/combat.js';
import {fightQA,waitForRouteQA} from '../scripts/expedition-risk.mjs';
import {clockPosition,advanceWorldClock} from '../src/carcaca-time.js';
import {routeRenewRemaining} from '../src/ecology.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
test('regional pilot preserves danger 1, is monotonic and does not mutate canonical stats',()=>{
 const base={hp:100,attack:20,defense:10},before={...base};
 assert.deepEqual(regionalCombatStats(base,1),base);assert.deepEqual(regionalCombatStats(base,undefined),base);
 assert.deepEqual(regionalCombatStats(base,5),{hp:200,attack:40,defense:15});
 for(const n of [2,3,4,5])for(const k of ['hp','attack','defense'])assert.ok(REGIONAL_PRESSURE[n][k]>=REGIONAL_PRESSURE[n-1][k]);
 assert.deepEqual(base,before);
});
test('live combat remains baseline; pilot is explicit and strict replay uses same regional stats',()=>{
 let e=stageFromClassic(newClassicState(),c);
 e=applyTransaction(e,{type:'selectRegion',regionId:'boca-abismo',seed:'boca-abismo-c33-test'},c).next;
 const w=buildExpedition(e.worlds.activeSeed),beast=spawnRegionalCreatures(w)[0],key=encounterKey(w.seed,beast.instanceId),base=BATTLE_MONSTERS[beast.type];
 assert.equal(newBattle(beast,toCombatProfile(e,c),key).hp,base.hp);
 assert.equal(newBattle(beast,toCombatProfile(e,c,{regionalPilot:true}),key).hp,base.hp*2);
 const ctx={get env(){return e},battles:{won:0,lost:0,fled:0,potions:0,turns:0},act(cmd){const t=applyTransaction(e,cmd,c,{verifyBattles:true,regionalPilot:true});e=t.next;return t;}};
 const result=fightQA(ctx,c,w,beast,{regionalPilot:true});
 assert.ok(['won','lost','fled'].includes(result.status));assert.ok(e.ledger['battle:'+key]);
});
test('eating at the end of the cooldown never emits a zero-minute pulse',()=>{
 let e=stageFromClassic(newClassicState(),c);
 e=applyTransaction(e,{type:'selectRegion',regionId:'murin',seed:'murin-c33-clock'},c).next;
 const now=clockPosition(e.worlds.clock);
 e.worlds.routes.murin.createdAt=now-1435;
 // Use a clock with a nonnegative origin rather than an invalid fixture.
 if(e.worlds.routes.murin.createdAt<0){e.worlds.clock=advanceWorldClock(e.worlds.clock,1440).clock;e.worlds.routes.murin.createdAt=clockPosition(e.worlds.clock)-1435;}
 const commands=[];
 const ctx={get env(){return e},act(cmd){commands.push(cmd);e=applyTransaction(e,cmd,c).next;}};
 assert.equal(routeRenewRemaining(e.worlds.routes.murin,clockPosition(e.worlds.clock)),5);
 waitForRouteQA(ctx,'murin',()=>ctx.act({type:'eat'}));
 assert.deepEqual(commands,[{type:'eat'}]);
 assert.equal(routeRenewRemaining(e.worlds.routes.murin,clockPosition(e.worlds.clock)),0);
});
