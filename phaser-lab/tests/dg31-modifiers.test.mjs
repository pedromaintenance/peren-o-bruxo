import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,createProgressBridge,toCombatProfile,maxClassicHp,maxClassicMp,weaponStats,skillLevel,effectiveSkillLevel,craftable} from '../src/progress.js';
import {activeModifiers,modifierPlan,projectedCharacter,modifierLabel} from '../src/alchemy-modifiers.js';
import {workshopViewModel} from '../src/ui-workshop.js';
import {inspectBattlePreparation} from '../src/prepared-use.js';
import {clockPosition} from '../src/carcaca-time.js';
import {newBattle,stepBattle} from '../src/combat.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)))]));
const c=buildCatalogs(data),copy=x=>JSON.parse(JSON.stringify(x));
const pairs={forca:['ing-mudcrab-chitin','ing-river-betty'],defesa:['ing-bleeding-crown','ing-slaughterfish-scales'],saude:['ing-hanging-moss','ing-bear-claws'],magia:['ing-ectoplasm','ing-void-salts'],ferraria:['ing-spriggan-sap','ing-glowing-mushroom'],encantamento:['ing-ancestor-moth-wing','ing-blue-butterfly-wing'],regen:['ing-emperor-parasol-moss','ing-luna-moth-wing']};
const fresh=(city='portomonte')=>stageFromClassic({...newClassicState(),city,hp:40,mp:20,bag:{...newClassicState().bag,'mat-ferro-bruto':3,...Object.fromEntries(Object.values(pairs).flat().map(id=>[id,10]))}},c);
const apply=(s,command)=>applyTransaction(s,command,c),brew=(s,ingredients)=>apply(s,{type:ingredients.length===2?'brewPair':'brewMix',ingredients}),use=(s,id)=>apply(s,{type:'usePreparation',id,context:'exploration'}),tick=(s,minutes)=>apply(s,{type:'passTime',minutes}).next,load=s=>validatePhaserBackup(JSON.stringify(s),c),effective=s=>projectedCharacter(s);
const prepare=(s,key)=>{const q=brew(s,pairs[key]);return {s:q.next,p:q.result.preparation};};
const activate=(s,key)=>{const q=prepare(s,key);return {s:use(q.s,q.p.id).next,p:q.p};};
test('DG31: six canonical pairs, versioned source and magnitude, no direct battle activation',()=>{
 for(const [key,amount] of Object.entries({forca:8,defesa:6,saude:15,magia:15,ferraria:6,encantamento:8})){
  const q=activate(fresh(),key),p=q.p,s=q.s,id=p.id;
  assert.deepEqual(p.effects.map(e=>e.id),['aumentar_'+key]);
  assert.equal(modifierPlan(p)[0].amount,amount);
  assert.equal(activeModifiers(s)[0].amount,amount);
  assert.equal(activeModifiers(s)[0].remaining,60);
  assert.equal(s.ledger['prepared-use:'+id].modifier.start,clockPosition(s.worlds.clock));
  assert.equal(s.preparationRegistry.records[id].settlement.domain,'exploration');
  assert.match(modifierLabel(p),/provisório/);
  assert.equal(inspectBattlePreparation(p).ok,false);
  assert.deepEqual(activeModifiers(load(s)),activeModifiers(s));
  assert.equal(use(s,id).applied,false);
 }
});
test('DG31: strength/defense alter combat projection only, without XP, expire at clock boundary',()=>{
 const a=prepare(fresh(),'forca'),b=prepare(a.s,'defesa');
 const base=weaponStats(b.s.character,c),xp=copy(b.s.character.skills);
 let s=use(b.s,a.p.id).next;s=use(s,b.p.id).next;
 const profile=toCombatProfile(s,c);
 assert.equal(profile.attack,base.attack+8);assert.equal(profile.defense,base.defense+6);
 assert.deepEqual(s.character.skills,xp);assert.deepEqual(weaponStats(s.character,c),base);
 const battle=newBattle({type:'mob-ettercap',name:'Ettercap'},profile,'murin::mod');
 assert.equal(battle.playerAttack,profile.attack);assert.equal(battle.playerDefense,profile.defense);
 const hit=stepBattle(battle,'attack',()=>.1);assert.equal(hit.error,undefined);
 s=tick(s,58);assert.equal(toCombatProfile(s,c).attack,base.attack);assert.equal(toCombatProfile(s,c).defense,base.defense+6);
 s=tick(s,2);assert.deepEqual(activeModifiers(s),[]);assert.equal(toCombatProfile(s,c).defense,base.defense);
});
test('DG31: maximum capacity does not heal; restore at enlarged cap; expiry clamps only excess',()=>{
 const a=prepare(fresh(),'saude'),b=prepare(a.s,'magia');
 const hp=maxClassicHp(b.s.character,c),mp=maxClassicMp(b.s.character);
 let s=use(b.s,a.p.id).next;s=use(s,b.p.id).next;
 assert.equal(s.character.hp,40);assert.equal(s.character.mp,20);
 assert.equal(maxClassicHp(effective(s),c),hp+15);assert.equal(maxClassicMp(effective(s)),mp+15);
 const filled=copy(s);filled.character.hp=hp+10;filled.character.mp=mp+12;
 const first=tick(filled,58);assert.equal(first.character.hp,hp);assert.equal(first.character.mp,mp+12);
 const end=tick(first,2);assert.equal(end.character.mp,mp);
 const low=tick(s,60);assert.equal(low.character.hp,40);assert.equal(low.character.mp,20);
});
test('DG31: actual forge recipe gate uses effective level; XP accrues naturally, bonus expires during work',()=>{
 const a=prepare(fresh('drakport'),'ferraria'),r=c.receitasById['rec-adaga-de-ferrugem'];
 assert.equal(skillLevel(a.s.character.skills.forja),7);assert.equal(r.nivel,12);assert.equal(craftable(a.s.character,r,c),false);
 const s=use(a.s,a.p.id).next,view=effective(s),xp=s.character.skills.forja;
 assert.equal(effectiveSkillLevel(view,'forja'),13);assert.equal(craftable(view,r,c),true);
 const vm=workshopViewModel(view,c,{station:'forja',selectedId:r.id});
 assert.equal(vm.selected.skill,13);assert.equal(vm.selected.baseSkill,7);assert.equal(vm.selected.eligible,true);
 const out=apply(s,{type:'craft',id:r.id}).next;
 assert.equal(out.character.skills.forja,xp+7+r.nivel/3);
 assert.equal(out.character.bag[r.resultado],(s.character.bag[r.resultado]||0)+1);
 assert.deepEqual(activeModifiers(out),[]);assert.equal(effectiveSkillLevel(effective(out),'forja'),skillLevel(out.character.skills.forja));
});
test('DG31: no same characteristic stacking, frozen clock holds effect, different attributes coexist',()=>{
 const a=prepare(fresh(),'forca'),b=prepare(a.s,'forca'),d=prepare(b.s,'defesa');
 let s=use(d.s,a.p.id).next;
 const before=JSON.stringify(s);assert.throws(()=>use(s,b.p.id),/já está ativo/);assert.equal(JSON.stringify(s),before);
 s=use(s,d.p.id).next;assert.equal(activeModifiers(s).length,2);
 const frozen=copy(s);frozen.worlds.clock.dimension='shadowfade';
 const x=tick(frozen,60);assert.deepEqual(activeModifiers(x).map(r=>r.remaining),activeModifiers(s).map(r=>r.remaining));
 assert.ok(activeModifiers(x).every(r=>r.frozen));
 assert.throws(()=>use(x,b.p.id),/passagem de tempo/);
});
test('DG31: regeneration crosses capacity expiry without extra pulse or permanent max change',()=>{
 const a=prepare(fresh(),'saude'),b=prepare(a.s,'regen');
 let s=use(b.s,a.p.id).next;s=use(s,b.p.id).next;
 const max=maxClassicHp(s.character,c);
 s.character.hp=max-2;
 const out=tick(s,60);
 assert.equal(out.character.hp,max);assert.deepEqual(activeModifiers(out),[]);
 assert.equal(maxClassicHp(effective(out),c),max);
});
test('DG31: altered and absent receipts rejected; reload, natural skill, and atomic storage preserved',()=>{
 const q=activate(fresh(),'ferraria'),key='prepared-use:'+q.p.id;
 for(const mutate of [x=>delete x.ledger[key].modifier,x=>x.ledger[key].modifier.end++,x=>x.ledger[key].modifier.model='fake',x=>delete x.preparationRegistry.records[q.p.id]]){
  const bad=copy(q.s);mutate(bad);assert.throws(()=>load(bad));
 }
 class Store{constructor(){this.map=new Map();this.fail=false;}getItem(k){return this.map.get(k)??null;}setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.map.set(k,String(v));}}
 const storage=new Store(),bridge=createProgressBridge(storage,c);bridge.restore(JSON.stringify(q.s));
 bridge.execute({type:'passTime',minutes:20});const reloaded=createProgressBridge(storage,c);
 assert.equal(effectiveSkillLevel(reloaded.state,'forja'),13);assert.equal(reloaded.modifiers[0].remaining,40);
 const before=reloaded.export();storage.fail=true;assert.throws(()=>reloaded.execute({type:'passTime',minutes:40}),/QuotaExceededError/);assert.equal(reloaded.export(),before);
 storage.fail=false;reloaded.execute({type:'passTime',minutes:40});assert.equal(effectiveSkillLevel(reloaded.state,'forja'),7);assert.deepEqual(reloaded.modifiers,[]);
});
