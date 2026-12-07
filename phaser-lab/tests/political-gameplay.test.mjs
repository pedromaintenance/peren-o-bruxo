
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup} from '../src/progress.js';
import {borderQuote,guardPolicy,refugeOffer,huntOffer,huntStatus,registerHuntVictory} from '../src/political-gameplay.js';
import {REGION_BY_ID} from '../src/regions.js';
import {monsterDecision} from '../src/encounters.js';
import {buildForest,TILE} from '../src/world.js';
import {newBattle,defaultProfile} from '../src/combat.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=(city='portomonte',scores={})=>stageFromClassic({...newClassicState(),city,politics:{scores}},c);
test('regular and clandestine trips charge different costs; zero gold never blocks travel',()=>{
 const e=fresh('portomonte',{corte:-30}),region=REGION_BY_ID.drakport,cmd={type:'selectRegion',regionId:'drakport',seed:'drakport-c16'};
 const q=borderQuote(e.character,region);assert.equal(q.gold,12);assert.equal(q.minutes,30);
 const legal=applyTransaction(e,cmd,c),hidden=applyTransaction(e,{...cmd,travelMode:'clandestine'},c);
 assert.equal(legal.next.character.gold,e.character.gold-12);assert.equal(hidden.next.character.gold,e.character.gold);
 assert.equal(hidden.result.cost.minutes-legal.result.cost.minutes,30);
 assert.equal(borderQuote({...e.character,gold:0},region).minutes,60);
 assert.equal(borderQuote(legal.next.character,region).gold,0);assert.throws(()=>borderQuote(e.character,REGION_BY_ID.ironwood,'clandestine'));
});
test('only existing Drakport sentry responds; invisibility remains relevant and allied sentry ignores contact',()=>{
 const w=buildForest('c16-guard');w.blocked.clear();const m={type:'mob-sentinela-de-drakport',x:100,y:100,sight:6,speed:55,spawn:{x:3,y:3},state:'patrulha',patrolIndex:0,behavior:'sentinela'};
 const ally=fresh('drakport',{corte:30}).character,hostile=fresh('drakport',{corte:-30}).character;
 assert.deepEqual(guardPolicy(hostile,'drakport','mob-ettercap'),{sightBonus:0,ignore:false});
 assert.equal(guardPolicy(hostile,'drakport',m.type).sightBonus,2);
 assert.equal(monsterDecision(w,m,{x:110,y:100},16,{noise:true,politics:guardPolicy(ally,'drakport',m.type)}).encounter,false);
 assert.equal(monsterDecision(w,m,{x:100+7*TILE,y:100},16,{invisible:true,politics:guardPolicy(hostile,'drakport',m.type)}).detected,false);
});
test('refuge consumes time, restores bounded resources once per day, and persists',()=>{
 const e=fresh('ironwood',{ironwood:30});e.character.hp=40;e.character.survival.rest=40;const o=refugeOffer(e),cmd={type:'refuge',id:o.id};
 const t=applyTransaction(e,cmd,c);assert.equal(t.result.cost.minutes,60);assert.equal(t.next.character.hp,55);assert.ok(t.next.character.survival.rest>40);assert.equal(t.next.character.gold,e.character.gold);
 assert.equal(refugeOffer(validatePhaserBackup(JSON.stringify(t.next),c)).used,true);assert.throws(()=>applyTransaction(t.next,cmd,c),/indisponível/);
 assert.equal(refugeOffer(fresh('boca-abismo',{'pacto-boca':30})),null);
});
test('hunt requires acceptance, exact creature and region, claim in contracting city; no duplicate gold',()=>{
 let e=fresh('ironwood',{ironwood:10});const o=huntOffer(e,c);assert.equal(o.enemy,'mob-ettercap');
 e=applyTransaction(e,{type:'acceptHunt',id:o.id},c).next;assert.throws(()=>applyTransaction(e,{type:'claimHunt',id:o.id},c),/não concluído/);
 assert.equal(registerHuntVictory(e.character,'murin',o.enemy),false);assert.equal(registerHuntVictory(e.character,'ironwood','mob-grifo'),false);
 e=applyTransaction(e,{type:'selectRegion',regionId:'ironwood',seed:'ironwood-c16'},c).next;
 const b={...newBattle({type:o.enemy,name:o.enemy},defaultProfile(),'ironwood-c16::beast-c16'),status:'won',potions:0};
 const victory=applyTransaction(e,{type:'victory',battle:b},c);assert.equal(huntStatus(victory.next.character,c).done,true);
 assert.equal(applyTransaction(victory.next,{type:'victory',battle:b},c).applied,false);
 const reward=applyTransaction(victory.next,{type:'claimHunt',id:o.id},c);assert.equal(reward.next.character.gold-victory.next.character.gold,o.gold);
 assert.throws(()=>applyTransaction(reward.next,{type:'claimHunt',id:o.id},c));assert.equal(huntOffer(reward.next,c),null);
});
