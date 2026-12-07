import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,toCombatProfile} from '../src/progress.js';
import {newBattle,stepBattle} from '../src/combat.js';
import {inspectHostilePreparation,hostileOutcome,hostileWeaknessFactor,hostileAttackFactor,activeHostile} from '../src/hostile-preparations.js';
import {inspectBattlePreparation} from '../src/prepared-use.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const pairs={damage:['ing-jarrin-root','ing-deathbell'],fire:['ing-burnt-spriggan-wood','ing-juniper-berries'],ice:['ing-white-cap','ing-ash-hopper-jelly'],arcane:['ing-rock-warbler-egg','ing-creep-cluster'],strength:['ing-jarrin-root','ing-butterfly-wing'],paralysis:['ing-human-flesh','ing-canis-root'],mana:['ing-human-heart','ing-butterfly-wing'],fear:['ing-poison-bloom','ing-daedra-heart'],frenzy:['ing-human-heart','ing-troll-fat'],restoration:['ing-blue-mountain-flower','ing-butterfly-wing']};
const fresh=()=>stageFromClassic({...newClassicState(),hp:100,mp:60,bag:{...newClassicState().bag,...Object.fromEntries(Object.values(pairs).flat().map(id=>[id,10]))}},c);
const apply=(s,cmd)=>applyTransaction(s,cmd,c),load=s=>validatePhaserBackup(JSON.stringify(s),c),clone=x=>JSON.parse(JSON.stringify(x));
function brew(s,key){const q=apply(s,{type:'brewPair',ingredients:pairs[key]});return {s:q.next,p:q.result.preparation};}
const begin=(s,id='mob-ettercap',key='murin::dg34')=>newBattle({type:id,name:id},{...toCombatProfile(s,c),learned:['mag-raio-de-fogo','mag-raio-de-gelo','mag-misseis-magicos']},key);
const rng=(...xs)=>()=>xs.shift()??0;
const throwAt=(b,p,...rolls)=>stepBattle(b,'hostile:'+p.id,rng(...rolls));
const finish=(s,b,status='fled')=>apply(s,{type:status==='won'?'victory':'escape',battle:{...b,status,...(status==='won'?{hp:0}:status==='lost'?{playerHp:0}:{})}});
test('DG34: six canonical effects, source magnitude and explicit hostile route only',()=>{
 for(const [key,id,amount] of [['damage','dano_saude',30],['fire','fraqueza_fogo',20],['ice','fraqueza_gelo',20],['arcane','fraqueza_magia',20],['strength','diminuir_forca',30],['paralysis','paralisia',1]]){
  const q=brew(fresh(),key);assert.deepEqual(q.p.effects.map(e=>e.id),[id]);
  const check=inspectHostilePreparation(q.p);assert.equal(check.ok,true);assert.equal(check.plan[0].amount,amount);assert.equal(inspectBattlePreparation(q.p).ok,false);
  assert.throws(()=>apply(q.s,{type:'usePreparation',id:q.p.id,context:'exploration'}));
 }
});
test('DG34: hit, miss and resisted consume exactly once, with distinct roll outcomes',()=>{
 const q=brew(fresh(),'damage'),b=begin(q.s),before=JSON.stringify(b);
 for(const [rolls,outcome,damage] of [[[.1,.5],'hit',30],[[.8],'miss',0],[[.1,.24],'resisted',0]]){
  const r=throwAt(b,q.p,...rolls);assert.equal(r.error,undefined);assert.equal(r.state.hp,b.hp-damage);
  assert.equal(r.state.hostileReceipts[0].outcome,outcome);assert.equal(r.state.hostileReceipts[0].target,b.key);
  assert.deepEqual(r.state.preparedSpent,[q.p.id]);assert.equal(r.state.preparations.length,0);
  assert.equal(r.state.round,2);assert.equal(throwAt(r.state,q.p,.1,.5).state,r.state);
 }
 assert.equal(JSON.stringify(b),before);assert.equal(hostileOutcome(79,25),'hit');assert.equal(hostileOutcome(80,null),'miss');assert.equal(hostileOutcome(79,24),'resisted');
 assert.throws(()=>hostileOutcome(80,25));assert.throws(()=>hostileOutcome(79,null));
});
test('DG34: damage can defeat a creature and awards no extra turn or reward before settlement',()=>{
 const q=brew(fresh(),'damage'),b=begin(q.s,'mob-galho-infectado'),r=throwAt(b,q.p,.1,.5);
 assert.equal(r.state.status,'won');assert.equal(r.state.hp,0);assert.equal(r.state.playerHp,b.playerHp);assert.equal(r.state.round,b.round);
 const tx=finish(q.s,r.state,'won');assert.equal(tx.result.preparedSpent[0],q.p.id);assert.equal(tx.result.hostileReceipts[0].outcome,'hit');
 assert.equal(tx.next.preparationRegistry.records[q.p.id].settlement.domain,'battle');assert.equal(finish(tx.next,r.state,'won').applied,false);
});
test('DG34: weakness applies to matching element for three subsequent turns, not physical damage',()=>{
 const a=brew(fresh(),'fire'),q=brew(a.s,'fire'),b=begin(q.s,'mob-ettercap'),r=throwAt(b,a.p,.1,.5).state;
 assert.equal(hostileWeaknessFactor(r,'fire'),1.2);assert.equal(hostileWeaknessFactor(r,'physical'),1);assert.equal(hostileWeaknessFactor(r,'ice'),1);
 assert.equal(throwAt(r,q.p,.1,.5).state,r);
 const normal=stepBattle({...r,hostileConditions:[]},'spell:mag-raio-de-fogo',rng(0));
 const boosted=stepBattle(r,'spell:mag-raio-de-fogo',rng(0));
 assert.ok(boosted.events.find(e=>e.kind==='hit'&&e.source==='player').damage>normal.events.find(e=>e.kind==='hit'&&e.source==='player').damage);
 let end=r;for(let i=0;i<3;i++)end=stepBattle(end,'defend',rng(0)).state;
 assert.equal(hostileWeaknessFactor(end,'fire'),1);assert.equal(activeHostile(end).length,0);
});
test('DG34: debilitation reduces actual strike, paralysis prevents one response and cancels charge',()=>{
 const q=brew(fresh(),'strength'),b=begin(q.s),r=throwAt(b,q.p,.1,.5,0);
 assert.equal(hostileAttackFactor(r.state),.7);assert.ok(r.events.find(e=>e.source==='enemy').damage<stepBattle(b,'defend',rng(0)).events.find(e=>e.source==='enemy').damage*2+1);
 const normal=stepBattle({...r.state,hostileConditions:[]},'potion',rng(0)),weakened=stepBattle(r.state,'potion',rng(0));
 assert.ok(weakened.events.find(e=>e.source==='enemy').damage<normal.events.find(e=>e.source==='enemy').damage);
 const p=brew(fresh(),'paralysis'),charged={...begin(p.s,'mob-mephit-do-gelo'),charged:true},stopped=throwAt(charged,p.p,.1,.5);
 assert.equal(stopped.state.playerHp,charged.playerHp);assert.equal(stopped.state.charged,false);assert.ok(stopped.events.some(e=>e.kind==='paralyzed'));assert.equal(activeHostile(stopped.state).length,0);
});
test('DG34: all outcomes settle after escape/defeat, receipts are preserved and mismatches rejected',()=>{
 for(const [rolls,status] of [[[.1,.5],'fled'],[[.9],'lost'],[[.1,.1],'fled']]){
  const a=brew(fresh(),'damage'),q=brew(a.s,'restoration'),b=throwAt(begin(q.s),a.p,...rolls).state;
  const tx=finish(q.s,b,status),loaded=load(tx.next),key='battle:'+b.key;
  assert.deepEqual(loaded.character.alchemy.preparations,[q.p]);assert.deepEqual(loaded.ledger[key].hostileReceipts,b.hostileReceipts);
  assert.equal(finish(loaded,b,status).applied,false);
  for(const change of [x=>delete x.ledger[key].hostileReceipts,x=>x.ledger[key].hostileReceipts[0].target='other',x=>x.ledger[key].hostileReceipts[0].outcome='fake']){
   const bad=clone(loaded);change(bad);assert.throws(()=>load(bad));
  }
  const forged=clone(b);forged.hostileReceipts=[];assert.throws(()=>finish(q.s,forged,status),/Recibo hostil/);
 }
});
test('DG34: unsupported families, mana damage, fear, frenzy and mixed effects are not partially applied',()=>{
 for(const key of ['mana','fear','frenzy','restoration']){
  const q=brew(fresh(),key),b=begin(q.s);assert.equal(inspectHostilePreparation(q.p).ok,false);assert.equal(throwAt(b,q.p,.1,.5).state,b);
 }
 const q=brew(fresh(),'damage'),bad=clone(q.p);bad.effects.push({id:'infligir_doenca'});assert.equal(inspectHostilePreparation(bad).ok,false);
 const b=begin(q.s);assert.equal(throwAt({...b,status:'fled'},q.p,.1,.5).error,'Combate encerrado');
});
