import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,createProgressBridge} from '../src/progress.js';
import {modifierPlan,activeModifiers,projectedCharacter} from '../src/alchemy-modifiers.js';
import {mobilityProjection,boostedSpeed,explorationZoom,playerVisibility,NO_MOBILITY} from '../src/exploration-mobility.js';
import {travelSpeed} from '../src/stealth.js';
import {canDetect,monsterDecision} from '../src/encounters.js';
import {fieldAwareness} from '../src/field-awareness.js';
import {TILE,WIDTH,HEIGHT} from '../src/world.js';
import {inspectBattlePreparation} from '../src/prepared-use.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const pairs={speed:['ing-hawk-feathers','ing-blue-dartwing'],vision:['ing-hawk-feathers','ing-eye-of-sabre-cat'],invisible:['ing-vampire-dust','ing-nirnroot'],water:['ing-nordic-barnacle','ing-histcarp'],flight:['ing-felsaad-tern-feathers','ing-hawk-feathers']};
const fresh=()=>stageFromClassic({...newClassicState(),hp:50,bag:{...newClassicState().bag,...Object.fromEntries(Object.values(pairs).flat().map(id=>[id,10]))}},c);
const apply=(s,cmd)=>applyTransaction(s,cmd,c),load=s=>validatePhaserBackup(JSON.stringify(s),c),tick=(s,minutes)=>apply(s,{type:'passTime',minutes}).next,use=(s,id)=>apply(s,{type:'usePreparation',id,context:'exploration'}),mob=s=>mobilityProjection(projectedCharacter(s));
function brew(s,key){const q=apply(s,{type:'brewPair',ingredients:pairs[key]});return {s:q.next,p:q.result.preparation};}
function activate(s,key){const q=brew(s,key);return {s:use(q.s,q.p.id).next,p:q.p};}
test('DG33: actual tonic pairs derive three projections and no direct battle use',()=>{
 for(const [key,id,amount,stat] of [['speed','velocidade',30,'speedPercent'],['vision','visao_a_distancia',50,'visionPercent'],['invisible','invisibilidade',1,'invisible']]){
  const q=activate(fresh(),key);assert.equal(q.p.family,'tonico');assert.deepEqual(q.p.effects.map(e=>e.id),[id]);assert.equal(modifierPlan(q.p)[0].amount,amount);
  assert.equal(mob(load(q.s))[stat],stat==='invisible'?true:amount);
  assert.equal(activeModifiers(q.s)[0].remaining,60);assert.equal(q.s.preparationRegistry.records[q.p.id].settlement.domain,'exploration');
  assert.equal(inspectBattlePreparation(q.p).ok,false);assert.equal(use(q.s,q.p.id).applied,false);
 }
});
test('DG33: speed changes actual movement projection, retains sprint/sneak/wet modifiers and base clock cost',()=>{
 const q=activate(fresh(),'speed'),m=mob(q.s);
 for(const mode of [{},{sprint:true},{sneak:true},{wet:true},{sprint:true,wet:true}]){
  assert.equal(boostedSpeed(travelSpeed(mode),m),travelSpeed(mode)*1.3);
  assert.equal(boostedSpeed(travelSpeed(mode)),travelSpeed(mode));
 }
 assert.equal(boostedSpeed(210,m),273);assert.equal(explorationZoom(m),1.4);
 assert.deepEqual(mob(tick(q.s,60)),NO_MOBILITY);
});
test('DG33: distance vision changes camera footprint, not speed, enemy perception or terrain',()=>{
 const q=activate(fresh(),'vision'),m=mob(q.s);
 assert.equal(explorationZoom(m),1.4/1.5);assert.equal(boostedSpeed(135,m),135);assert.equal(playerVisibility(m),1);
 assert.equal(explorationZoom(mob(tick(q.s,60))),1.4);
});
test('DG33: invisibility suppresses ranged sight, preserves running noise, contact and walls',()=>{
 const world={ground:Array.from({length:HEIGHT},()=>Array(WIDTH).fill(0)),blocked:new Set()};
 const monster={x:5.5*TILE,y:5.5*TILE,spawn:{x:5,y:5},behavior:'cacador',sight:7,state:'patrulha',patrolIndex:0,cooldown:0};
 const far={x:monster.x+2*TILE,y:monster.y};
 assert.equal(canDetect(world,monster,far),true);
 assert.equal(canDetect(world,monster,far,{invisible:true}),false);
 const heard=monsterDecision(world,monster,far,16,{invisible:true,noise:true,sprint:true});
 assert.equal(heard.heard,true);assert.equal(heard.encounter,false);assert.equal(heard.next.state,'investigacao');
 const near={x:monster.x+.5*TILE,y:monster.y};
 assert.equal(monsterDecision(world,monster,near,16,{invisible:true}).encounter,true);
 const blocked={...world,blocked:new Set(['6,5'])};
 assert.equal(canDetect(blocked,monster,far,{invisible:true}),false);
 assert.equal(playerVisibility(mob(activate(fresh(),'invisible').s)),.45);
 assert.match(fieldAwareness({invisible:true}).detail,/ruídos ou contato/);
});
test('DG33: distinct tônicos coexist, duplicate activation blocked, frozen world time preserves effects',()=>{
 const a=brew(fresh(),'speed'),b=brew(a.s,'vision'),d=brew(b.s,'invisible'),e=brew(d.s,'speed');let s=use(e.s,a.p.id).next;
 const before=JSON.stringify(s);assert.throws(()=>use(s,e.p.id),/já está ativo/);assert.equal(JSON.stringify(s),before);
 s=use(s,b.p.id).next;s=use(s,d.p.id).next;
 assert.deepEqual(mob(s),{speedPercent:30,visionPercent:50,invisible:true});
 const frozen=JSON.parse(JSON.stringify(s));frozen.worlds.clock.dimension='shadowfade';
 assert.deepEqual(mob(tick(frozen,60)),mob(s));assert.equal(activeModifiers(frozen).every(r=>r.frozen),true);
 assert.deepEqual(mob(tick(s,60)),NO_MOBILITY);
});
test('DG33: flight and water remain blocked, no partial application; missing receipt rejected',()=>{
 for(const key of ['water','flight']){
  const q=brew(fresh(),key),before=JSON.stringify(q.s);assert.equal(modifierPlan(q.p),null);assert.throws(()=>use(q.s,q.p.id));assert.equal(JSON.stringify(q.s),before);
 }
 const q=activate(fresh(),'invisible'),bad=JSON.parse(JSON.stringify(q.s));delete bad.ledger['prepared-use:'+q.p.id].modifier;assert.throws(()=>load(bad));
});
test('DG33: bridge projection cache follows committed time and reload; failed writes preserve it',()=>{
 class Store{constructor(){this.m=new Map();this.fail=false;}getItem(k){return this.m.get(k)??null;}setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.m.set(k,String(v));}}
 const store=new Store(),bridge=createProgressBridge(store,c);bridge.restore(JSON.stringify(activate(fresh(),'speed').s));
 assert.equal(bridge.mobility.speedPercent,30);assert.equal(bridge.mobility,bridge.mobility);assert.ok(Object.isFrozen(bridge.mobility));
 bridge.execute({type:'passTime',minutes:30});const reopened=createProgressBridge(store,c);assert.equal(reopened.mobility.speedPercent,30);
 store.fail=true;assert.throws(()=>reopened.execute({type:'passTime',minutes:30}),/QuotaExceededError/);assert.equal(reopened.mobility.speedPercent,30);
 store.fail=false;reopened.execute({type:'passTime',minutes:30});assert.deepEqual(reopened.mobility,NO_MOBILITY);
});
