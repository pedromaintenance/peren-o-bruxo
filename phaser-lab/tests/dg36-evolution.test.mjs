import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,toCombatProfile,createProgressBridge,weaponStats} from '../src/progress.js';
import {evolutionPlan,previewEvolution,evolutionRecords,vampireState,VAMPIRE_THRESHOLDS} from '../src/alchemy-evolution.js';
import {activeModifiers} from '../src/alchemy-modifiers.js';
import {clockPosition} from '../src/carcaca-time.js';
import {inspectBattlePreparation} from '../src/prepared-use.js';
import {inspectHostilePreparation} from '../src/hostile-preparations.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const pairs={elixir:['ing-mudcrab-chitin','ing-river-betty'],vampirism:['ing-vampire-dust','ing-briar-heart'],constitution:['ing-mudcrab-chitin','ing-felsaad-tern-feathers'],defense:['ing-bleeding-crown','ing-slaughterfish-scales']};
const copy=x=>JSON.parse(JSON.stringify(x));
const fresh=()=>stageFromClassic({...newClassicState(),hp:70,mp:40,bag:{...newClassicState().bag,...Object.fromEntries(Object.values(pairs).flat().map(id=>[id,10]))}},c);
const apply=(s,cmd)=>applyTransaction(s,cmd,c),load=s=>validatePhaserBackup(JSON.stringify(s),c),tick=(s,minutes)=>apply(s,{type:'passTime',minutes}).next;
const brew=(s,k)=>{const tx=apply(s,{type:'brewPair',ingredients:pairs[k]});return {s:tx.next,p:tx.result.preparation};};
const command=(s,p,k)=>({type:k==='elixir'?'applyElixir':'embraceVampirism',id:p.id,target:'peren',context:'exploration',confirmed:true,confirmation:previewEvolution(s,p.id,k).confirmation});
const use=(s,p)=>apply(s,{type:'usePreparation',id:p.id,context:'exploration'});
test('DG36: actual strength preparation yields permanent attack, unchanged natural stats and XP',()=>{
 const q=brew(fresh(),'elixir'),base=toCombatProfile(q.s,c).attack,cmd=command(q.s,q.p,'elixir');
 assert.deepEqual(q.p.effects.map(e=>e.id),['aumentar_forca']);assert.equal(evolutionPlan(q.p).amount,8);
 const out=apply(q.s,cmd),s=load(out.next);
 assert.equal(out.result.cost.minutes,2);assert.equal(s.character.alchemy.preparations.length,0);
 assert.equal(s.preparationRegistry.records[q.p.id].settlement.domain,'evolution');
 assert.equal(evolutionRecords(s)[0].end,null);assert.equal(toCombatProfile(s,c).attack,base+8);
 assert.equal(weaponStats(s.character,c).attack,base);assert.deepEqual(s.character.skills,q.s.character.skills);
 assert.deepEqual(activeModifiers(s),[]);assert.equal(apply(s,cmd).applied,false);
 const later=apply(s,{type:'sleep',hours:8}).next;assert.equal(toCombatProfile(later,c).attack,base+8);
 assert.equal(evolutionRecords(load(later))[0].source,q.p.id);
});
test('DG36: same permanent effect cannot stack and conflicts in both directions with temporary strength',()=>{
 const a=brew(fresh(),'elixir'),b=brew(a.s,'elixir'),s=b.s;
 const temp=use(s,a.p).next;assert.throws(()=>apply(temp,command(temp,b.p,'elixir')),/Conflito/);
 const permanent=apply(s,command(s,a.p,'elixir')).next;
 assert.throws(()=>use(permanent,b.p),/já está ativo/);
 assert.throws(()=>previewEvolution(permanent,b.p.id,'elixir'),/já registrada/);
 assert.deepEqual(permanent.character.alchemy.preparations,[b.p]);
 const expired=tick(temp,60);assert.equal(apply(expired,command(expired,b.p,'elixir')).applied,true);
});
test('DG36: exact canonical vampire sources, progressive clock, final nature persists',()=>{
 const q=brew(fresh(),'vampirism'),cmd=command(q.s,q.p,'vampirism'),s=apply(q.s,cmd).next;
 assert.deepEqual(q.p.effects.map(e=>e.id),['vampirismo']);assert.equal(evolutionPlan(q.p).powerEighths,10);
 const start=clockPosition(s.worlds.clock);assert.equal(vampireState(s).start,start);assert.equal(vampireState(s).stage,0);
 assert.equal(vampireState(tick(s,59)).remaining,1);
 let x=tick(s,60);assert.equal(vampireState(x).stage,1);assert.equal(vampireState(x).remaining,60);
 x=load(tick(x,60));assert.equal(vampireState(x).stage,2);
 x=load(tick(x,60));assert.equal(vampireState(x).nature,'vampiro');assert.equal(toCombatProfile(x,c).nature,'vampiro');
 assert.deepEqual(vampireState(x).transitions,VAMPIRE_THRESHOLDS.map((v,i)=>({stage:i+1,at:start+v})));
 assert.equal(x.character.journal.filter(t=>/estágio terminal/.test(t)).length,1);
 const later=tick(x,60);assert.equal(vampireState(later).remaining,null);assert.deepEqual(vampireState(later).transitions,vampireState(x).transitions);
 assert.equal(later.character.journal.filter(t=>/estágio terminal/.test(t)).length,1);
 assert.equal(apply(later,cmd).applied,false);
});
test('DG36: progression is suspended in frozen dimension, crossing all thresholds in a long action is deterministic',()=>{
 const q=brew(fresh(),'vampirism'),s=apply(q.s,command(q.s,q.p,'vampirism')).next,frozen=copy(s);
 frozen.worlds.clock.dimension='shadowfade';const f=tick(frozen,60);
 assert.equal(vampireState(f).stage,0);assert.equal(vampireState(f).remaining,60);assert.equal(vampireState(f).frozen,true);
 const long=apply(s,{type:'sleep',hours:3}).next,split=tick(tick(tick(s,60),60),60);
 assert.deepEqual(vampireState(long),vampireState(split));
 assert.equal(long.character.journal.filter(t=>/Transformação vampírica: estágio|estágio terminal/.test(t)).length,3);
});
test('DG36: confirmation is exact, stale revision or wrong route rejected; cancellation does not consume',()=>{
 const q=brew(fresh(),'vampirism'),cmd=command(q.s,q.p,'vampirism'),before=JSON.stringify(q.s);
 for(const edit of [{confirmed:false},{target:'other'},{context:'combat'},{confirmation:'fake'},{type:'applyElixir'}])assert.throws(()=>apply(q.s,{...cmd,...edit}));
 assert.throws(()=>apply(tick(q.s,1),cmd),/desatualizada/);
 const unknown=copy(q.s);unknown.character.alchemy.known={};assert.throws(()=>previewEvolution(unknown,q.p.id,'vampirism'),/Identificação/);
 assert.throws(()=>use(q.s,q.p));assert.equal(inspectBattlePreparation(q.p).ok,false);assert.equal(inspectHostilePreparation(q.p).ok,false);
 assert.equal(JSON.stringify(q.s),before);
 for(const k of ['constitution','defense']){const p=brew(fresh(),k);assert.equal(evolutionPlan(p.p),null);assert.throws(()=>previewEvolution(p.s,p.p.id,'elixir'));}
});
test('DG36: malformed receipt, missing source and forged policy rejected; no cure or reversal command',()=>{
 const q=brew(fresh(),'vampirism'),s=apply(q.s,command(q.s,q.p,'vampirism')).next,key='prepared-use:'+q.p.id;
 for(const mutate of [x=>delete x.ledger[key].evolution,x=>x.ledger[key].evolution.end=100,x=>x.ledger[key].evolution.reversalPolicy='cured',x=>x.ledger[key].evolution.target='other',x=>x.ledger[key].evolution.start=clockPosition(x.worlds.clock)+1,x=>delete x.preparationRegistry.records[q.p.id]]){
  const bad=copy(s);mutate(bad);assert.throws(()=>load(bad));
 }
 assert.throws(()=>apply(s,{type:'reverseVampirism'}),/desconhecida/);
 const q2=brew(s,'vampirism');assert.throws(()=>previewEvolution(q2.s,q2.p.id,'vampirism'),/já registrada/);
});
test('DG36: storage failure, reload and deliberate rollback preserve confirmed state and invalidate stale confirmation',()=>{
 class Store{constructor(){this.m=new Map();this.fail=false;}getItem(k){return this.m.get(k)??null;}setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.m.set(k,String(v));}}
 const q=brew(fresh(),'vampirism'),store=new Store(),bridge=createProgressBridge(store,c);
 bridge.restore(JSON.stringify(q.s));const old=bridge.export();
 const cmd={type:'embraceVampirism',id:q.p.id,target:'peren',context:'exploration',confirmed:true,confirmation:bridge.previewEvolution(q.p.id,'vampirism').confirmation};
 store.fail=true;assert.throws(()=>bridge.execute(cmd),/QuotaExceededError/);assert.equal(bridge.export(),old);assert.equal(bridge.vampire.nature,'natural');
 store.fail=false;bridge.execute(cmd);bridge.execute({type:'passTime',minutes:60});
 const reopened=createProgressBridge(store,c);assert.equal(reopened.vampire.stage,1);
 reopened.restore(old);assert.equal(reopened.vampire.nature,'natural');assert.equal(reopened.state.alchemy.preparations.length,1);
 assert.throws(()=>reopened.execute(cmd),/desatualizada/);
});
