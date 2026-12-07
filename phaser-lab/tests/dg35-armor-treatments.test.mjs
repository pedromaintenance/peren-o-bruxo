import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,toCombatProfile,createProgressBridge} from '../src/progress.js';
import {balmPlan,balmTarget,armorView,reconcileArmorStock} from '../src/armor-treatments.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const iron='eq-peitoral-de-ferrugem',silver='eq-peitoral-de-prata',pairs={defense:['ing-bleeding-crown','ing-slaughterfish-scales'],fire:['ing-ash-creep-cluster','ing-dragon-s-tongue'],strength:['ing-mudcrab-chitin','ing-river-betty']};
const copy=x=>JSON.parse(JSON.stringify(x));
const fresh=()=>stageFromClassic({...newClassicState(),hp:70,bag:{...newClassicState().bag,[iron]:1,[silver]:1,...Object.fromEntries(Object.values(pairs).flat().map(id=>[id,10]))}},c);
const apply=(s,cmd)=>applyTransaction(s,cmd,c),load=s=>validatePhaserBackup(JSON.stringify(s),c),tick=(s,minutes)=>apply(s,{type:'passTime',minutes}).next;
const brew=(s,k)=>{const tx=apply(s,{type:'brewPair',ingredients:pairs[k]});return {s:tx.next,p:tx.result.preparation};};
const balm=(s,p,target=balmTarget(s)?.id)=>apply(s,{type:'applyBalm',context:'exploration',id:p.id,target});
const equip=(s,id,instanceId)=>apply(s,{type:'equip',context:'exploration',id,...(instanceId?{instanceId}:{})}).next;
const unequip=s=>apply(s,{type:'unequip',context:'exploration',slot:'armor'}).next;
test('DG35: actual defense and fire sources, equipment receipt and no permanent stat mutation',()=>{
 for(const [k,stat,amount] of [['defense','defense',6],['fire','fire',40]]){
  const q=brew(fresh(),k),base=toCombatProfile(q.s,c),target=balmTarget(q.s),out=balm(q.s,q.p),s=load(out.next);
  assert.equal(balmPlan(q.p)[0].amount,amount);assert.equal(q.p.family,'pocao');
  assert.equal(out.result.cost.minutes,2);assert.equal(s.character.alchemy.preparations.length,0);
  assert.equal(s.preparationRegistry.records[q.p.id].settlement.domain,'equipment');
  assert.equal(s.ledger['prepared-use:'+q.p.id].balm.target,target.id);
  assert.equal(armorView(s)[0].treatments[0].remaining,60);
  assert.deepEqual(s.character.equip,q.s.character.equip);assert.deepEqual(s.character.skills,q.s.character.skills);
  const effective=toCombatProfile(s,c);
  if(stat==='fire')assert.equal(effective.resistances.fire,40);else assert.equal(effective.defense,base.defense+6);
  assert.equal(balm(s,q.p,target.id).applied,false);
  assert.throws(()=>balm(s,q.p,'armor-999'),/divergente/);
 }
});
test('DG35: treated peitoral follows its individual identity on swap and re-equip; identical spare stays counted',()=>{
 const q=brew(fresh(),'defense'),base=toCombatProfile(q.s,c).defense,s=balm(q.s,q.p).next,id=balmTarget(s).id;
 let other=equip(s,silver);assert.notEqual(balmTarget(other).id,id);
 assert.equal(toCombatProfile(other,c).defense,base+2);
 assert.equal(armorView(other).find(x=>x.id===id).location,'bag');assert.equal(other.character.bag[iron],2);
 other=load(equip(other,iron,id));assert.equal(balmTarget(other).id,id);assert.equal(other.character.bag[iron],1);
 assert.equal(toCombatProfile(other,c).defense,base+6);
 const off=unequip(other);assert.equal(balmTarget(off),null);assert.equal(armorView(off).find(x=>x.id===id).location,'bag');
 assert.equal(balmTarget(equip(off,iron,id)).id,id);
});
test('DG35: strongest personal or material protection, never automatic sum; active reapplication refused',()=>{
 const a=brew(fresh(),'defense'),b=brew(a.s,'defense'),base=toCombatProfile(b.s,c).defense;
 let s=balm(b.s,a.p).next;
 assert.throws(()=>balm(s,b.p),/já possui tratamento/);
 s=apply(s,{type:'usePreparation',context:'exploration',id:b.p.id}).next;
 assert.equal(toCombatProfile(s,c).defense,base+6);
 s=tick(s,58);assert.equal(armorView(s)[0].treatments.length,0);assert.equal(toCombatProfile(s,c).defense,base+6);
 assert.equal(toCombatProfile(tick(s,2),c).defense,base);
});
test('DG35: treatment expires in bag, frozen dimension retains time, only expired tracked stock can retire',()=>{
 const q=brew(fresh(),'fire'),s=balm(q.s,q.p).next,id=balmTarget(s).id,bagged=unequip(s);
 const denied=copy(bagged);delete denied.character.bag[iron];assert.throws(()=>reconcileArmorStock(denied),/tratamento ativo/);
 const frozen=copy(bagged);frozen.worlds.clock.dimension='shadowfade';
 assert.equal(armorView(tick(frozen,60)).find(x=>x.id===id).treatments[0].remaining,58);
 const end=tick(bagged,60);assert.equal(armorView(end).find(x=>x.id===id).treatments.length,0);
 delete end.character.bag[iron];reconcileArmorStock(end);assert.equal(end.armorRegistry.units[id].location,'retired');assert.doesNotThrow(()=>load(end));
});
test('DG35: unsupported preparation, wrong target, missing torso, frozen activation and combat are atomic refusals',()=>{
 const q=brew(fresh(),'defense'),wrong=brew(q.s,'strength'),before=JSON.stringify(wrong.s);
 assert.throws(()=>balm(wrong.s,wrong.p));assert.throws(()=>balm(wrong.s,q.p,'armor-999'));
 assert.throws(()=>apply(wrong.s,{type:'applyBalm',context:'combat',id:q.p.id,target:balmTarget(wrong.s).id}));
 assert.equal(JSON.stringify(wrong.s),before);
 assert.throws(()=>balm(unequip(wrong.s),q.p));
 const frozen=copy(wrong.s);frozen.worlds.clock.dimension='shadowfade';assert.throws(()=>balm(frozen,q.p));
});
test('DG35: backup rejects missing registry, missing receipt, altered model or bag identity',()=>{
 const q=brew(fresh(),'defense'),s=balm(q.s,q.p).next,id=balmTarget(s).id,key='prepared-use:'+q.p.id;
 for(const mutate of [x=>delete x.armorRegistry,x=>delete x.ledger[key].balm,x=>x.ledger[key].balm.target='armor-999',x=>x.ledger[key].balm.end++,x=>x.armorRegistry.units[id].model=silver,x=>x.armorRegistry.nextSerial=1,x=>x.armorRegistry.units[id].location='bag']){
  const bad=copy(s);mutate(bad);assert.throws(()=>load(bad));
 }
});
test('DG35: restore and storage failure preserve confirmed identities and high-water',()=>{
 class Store{constructor(){this.m=new Map();this.fail=false;}getItem(k){return this.m.get(k)??null;}setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.m.set(k,String(v));}}
 const q=brew(fresh(),'defense'),storage=new Store(),bridge=createProgressBridge(storage,c);
 bridge.restore(JSON.stringify(q.s));const older=bridge.export();
 bridge.execute({type:'applyBalm',context:'exploration',id:q.p.id,target:bridge.balmTarget.id});
 const original=bridge.balmTarget.id,save=bridge.export(),reopened=createProgressBridge(storage,c);assert.equal(reopened.balmTarget.id,original);
 storage.fail=true;assert.throws(()=>reopened.execute({type:'unequip',slot:'armor',context:'exploration'}),/QuotaExceededError/);assert.equal(reopened.export(),save);
 storage.fail=false;reopened.restore(older);assert.notEqual(reopened.balmTarget.id,original);assert.equal(reopened.state.alchemy.preparations.length,1);
});
