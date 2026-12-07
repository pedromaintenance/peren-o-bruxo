import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,createProgressBridge,toCombatProfile,maxClassicHp,maxClassicMp} from '../src/progress.js';
import {clockPosition} from '../src/carcaca-time.js';
import {activeRegeneration,regenerationPlan,regenerationLabel} from '../src/alchemy-regeneration.js';
import {inspectBattlePreparation} from '../src/prepared-use.js';
import {newBattle} from '../src/combat.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)))]));
const c=buildCatalogs(data),copy=x=>JSON.parse(JSON.stringify(x));
const health=['ing-emperor-parasol-moss','ing-luna-moth-wing'],weak=['ing-vampire-dust','ing-namira-s-rot'],mana=['ing-taproot','ing-fire-salts'],mixed=['ing-blue-mountain-flower','ing-butterfly-wing','ing-emperor-parasol-moss','ing-luna-moth-wing'];
const fresh=()=>stageFromClassic({...newClassicState(),hp:30,mp:10,bag:{...newClassicState().bag,...Object.fromEntries([...health,...weak,...mana,...mixed].map(id=>[id,10]))}},c);
const apply=(s,cmd)=>applyTransaction(s,cmd,c),brew=(s,ingredients)=>apply(s,{type:ingredients.length===2?'brewPair':'brewMix',ingredients}),use=(s,id)=>apply(s,{type:'usePreparation',id,context:'exploration'}),tick=(s,minutes)=>apply(s,{type:'passTime',minutes}).next,load=s=>validatePhaserBackup(JSON.stringify(s),c);
const prepare=(s,ingredients)=>{const q=brew(s,ingredients);return {s:q.next,p:q.result.preparation};};
const activate=(s,ingredients)=>{const q=prepare(s,ingredients);return {s:use(q.s,q.p.id).next,p:q.p};};
test('DG30: health regeneration starts after use, no instant recovery, six exact ticks and expiry',()=>{
 const q=activate(fresh(),health),s=q.s,id=q.p.id,now=clockPosition(s.worlds.clock);
 assert.deepEqual(q.p.effects.map(e=>e.id),['regenerar_saude']);
 assert.equal(s.character.hp,30);assert.equal(s.character.alchemy.preparations.length,0);
 assert.equal(s.ledger['prepared-use:'+id].regeneration.start,now);
 assert.equal(s.preparationRegistry.records[id].settlement.domain,'exploration');
 assert.match(regenerationLabel(q.p),/24 PV/);
 assert.equal(tick(s,9).character.hp,30);assert.equal(tick(s,10).character.hp,34);
 const expired=tick(s,60);assert.equal(expired.character.hp,54);assert.deepEqual(activeRegeneration(expired),[]);
 assert.equal(tick(expired,60).character.hp,54);assert.equal(use(expired,id).applied,false);
});
test('DG30: magic III+II, fractional pulse distribution, split ticks and reload conserve total',()=>{
 const q=activate(fresh(),mana);assert.deepEqual(q.p.effects.map(e=>e.id),['regenerar_magia']);
 assert.equal(regenerationPlan(q.p)[0].total,15);assert.equal(q.s.character.mp,10);
 const whole=tick(q.s,60);
 let split=q.s;for(const n of [7,3,19,1,12,18])split=load(tick(split,n));
 assert.equal(split.character.mp,25);assert.equal(whole.character.mp,25);assert.equal(split.character.hp,30);
 assert.deepEqual(activeRegeneration(split),[]);
 const w=activate(fresh(),weak);assert.equal(regenerationPlan(w.p)[0].total,12);
 assert.equal(tick(w.s,60).character.hp,42);
});
test('DG30: no same-effect stacking or refresh, no consumption on rejection; two resources coexist',()=>{
 const a=prepare(fresh(),health),b=prepare(a.s,health),d=prepare(b.s,mana);
 let s=use(d.s,a.p.id).next;const snap=JSON.stringify(s);
 assert.throws(()=>use(s,b.p.id),/já está ativa/);assert.equal(JSON.stringify(s),snap);
 s=use(s,d.p.id).next;assert.equal(activeRegeneration(s).length,2);
 s=tick(s,60);assert.equal(s.character.hp,54);assert.equal(s.character.mp,25);
 const again=use(s,b.p.id).next;assert.equal(activeRegeneration(again).length,1);
});
test('DG30: no ticks in frozen dimension, no new activation there, no recovery beyond maxima',()=>{
 const q=activate(fresh(),health),s=copy(q.s);s.worlds.clock.dimension='shadowfade';
 const frozen=tick(s,60);assert.equal(frozen.character.hp,30);assert.equal(activeRegeneration(frozen)[0].remaining,60);assert.equal(activeRegeneration(frozen)[0].frozen,true);
 frozen.worlds.clock.dimension='carcaca';assert.equal(tick(frozen,60).character.hp,54);
 const b=prepare(fresh(),health);b.s.worlds.clock.dimension='shadowfade';assert.throws(()=>use(b.s,b.p.id),/passagem de tempo/);
 const capped=copy(q.s);capped.character.hp=maxClassicHp(capped.character,c)-1;assert.equal(tick(capped,60).character.hp,maxClassicHp(capped.character,c));
});
test('DG30: time-driven effects work on battle settlement and expire during long actions, never revive',()=>{
 const q=activate(fresh(),health),s=tick(q.s,5),battle=newBattle({type:'mob-ettercap',name:'Ettercap'},toCombatProfile(s,c),'murin::regen');
 const tx=apply(s,{type:'escape',battle:{...battle,status:'fled',round:5}});
 assert.equal(tx.next.character.hp,battle.playerHp+4);
 const dead=copy(q.s);dead.character.hp=1;dead.character.survival.hunger=0;dead.character.survival.rest=0;
 const result=tick(dead,60);assert.equal(result.character.survival.alive,false);assert.equal(result.character.hp,0);assert.deepEqual(activeRegeneration(result),[]);
 const slept=apply(q.s,{type:'sleep',hours:1}).next;assert.deepEqual(activeRegeneration(slept),[]);
});
test('DG30: schedule must match settled source, no missing or edited receipt, mixed unsupported batch stays intact',()=>{
 const q=activate(fresh(),health),key='prepared-use:'+q.p.id;
 for(const mutate of [x=>delete x.ledger[key].regeneration,x=>x.ledger[key].regeneration.end++,x=>x.ledger[key].regeneration.start+=1000,x=>x.ledger[key].regeneration.model='fake',x=>delete x.preparationRegistry.records[q.p.id]]){
  const bad=copy(q.s);mutate(bad);assert.throws(()=>load(bad));
 }
 const m=prepare(fresh(),mixed);assert.ok(m.p.effects.some(e=>e.id==='regenerar_saude'));assert.ok(m.p.effects.some(e=>e.id==='restaurar_saude'));
 const before=JSON.stringify(m.s);assert.throws(()=>use(m.s,m.p.id),/indisponível/);assert.equal(JSON.stringify(m.s),before);
 assert.equal(inspectBattlePreparation(prepare(fresh(),health).p).ok,false);
});
test('DG30: reload and storage failure do not duplicate ticks or consume another flask',()=>{
 class Store{constructor(){this.map=new Map();this.fail=false;}getItem(k){return this.map.get(k)??null;}setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.map.set(k,String(v));}}
 const storage=new Store(),bridge=createProgressBridge(storage,c),q=activate(fresh(),health);
 bridge.restore(JSON.stringify(q.s));bridge.execute({type:'passTime',minutes:10});
 const reloaded=createProgressBridge(storage,c);assert.equal(reloaded.state.hp,34);assert.equal(reloaded.regeneration[0].remaining,50);
 const before=reloaded.export();storage.fail=true;assert.throws(()=>reloaded.execute({type:'passTime',minutes:10}),/QuotaExceededError/);assert.equal(reloaded.export(),before);
 storage.fail=false;reloaded.execute({type:'passTime',minutes:50});assert.equal(reloaded.state.hp,54);assert.deepEqual(reloaded.regeneration,[]);
});
