import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,toCombatProfile} from '../src/progress.js';
import {REGIONAL_PRESSURE,CALIBRATED_PRESSURE,regionalCombatStats} from '../src/regional-difficulty.js';
import {buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {newBattle,encounterKey,BATTLE_MONSTERS} from '../src/combat.js';
import {fightQA} from '../scripts/expedition-risk.mjs';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
test('intermediate curve preserves initial danger and moderates harder regions monotonically',()=>{
 const base={hp:100,attack:100,defense:100};
 assert.deepEqual(regionalCombatStats(base,1,'calibrated'),base);
 assert.deepEqual(CALIBRATED_PRESSURE[2],REGIONAL_PRESSURE[2]);
 for(const n of [3,4,5])for(const k of ['hp','attack','defense']){
  assert.ok(CALIBRATED_PRESSURE[n][k]>=CALIBRATED_PRESSURE[n-1][k]);
  assert.ok(CALIBRATED_PRESSURE[n][k]<REGIONAL_PRESSURE[n][k]);
 }
});
test('calibrated combat and strict replay agree, default game remains unchanged',()=>{
 let e=stageFromClassic(newClassicState(),c);
 e=applyTransaction(e,{type:'selectRegion',regionId:'boca-abismo',seed:'boca-abismo-c35-test'},c).next;
 const w=buildExpedition(e.worlds.activeSeed),beast=spawnRegionalCreatures(w)[0],key=encounterKey(w.seed,beast.instanceId);
 assert.equal(newBattle(beast,toCombatProfile(e,c),key).hp,BATTLE_MONSTERS[beast.type].hp);
 assert.equal(newBattle(beast,toCombatProfile(e,c,{regionalPilot:'calibrated'}),key).hp,Math.round(BATTLE_MONSTERS[beast.type].hp*1.7));
 const ctx={get env(){return e},battles:{won:0,lost:0,fled:0,potions:0,turns:0},act(cmd){const t=applyTransaction(e,cmd,c,{verifyBattles:true,regionalPilot:'calibrated'});e=t.next;return t;}};
 fightQA(ctx,c,w,beast,{regionalPilot:'calibrated'});
 assert.ok(e.ledger['battle:'+key]);
});
test('selecting route before brewing preserves seed without bypassing renewal',()=>{
 let e=stageFromClassic(newClassicState(),c);
 e=applyTransaction(e,{type:'selectSeed',seed:'murin-c35-test'},c).next;
 e=applyTransaction(e,{type:'brewPair',ingredients:['ing-blue-mountain-flower','ing-butterfly-wing']},c).next;
 assert.throws(()=>applyTransaction(e,{type:'selectSeed',seed:'murin-c35-other'},c),/24 horas/);
 e=applyTransaction(e,{type:'selectRegion',regionId:'murin',seed:'murin-c35-test'},c).next;
 assert.equal(e.worlds.activeSeed,'murin-c35-test');
});
