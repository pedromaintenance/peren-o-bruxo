import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,toCombatProfile,weaponStats} from '../src/progress.js';
import {activeModifiers,modifierPlan,modifierLabel} from '../src/alchemy-modifiers.js';
import {newBattle,stepBattle} from '../src/combat.js';
import {damageFactor,REGIONAL_BESTIARY} from '../src/bestiary.js';
import {incomingDamageType,mitigateIncomingDamage,copyResistances,SPECIAL_DAMAGE_TYPES} from '../src/typed-damage.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)))]));
const c=buildCatalogs(data),copy=x=>JSON.parse(JSON.stringify(x));
const pairs={fire:['ing-ash-creep-cluster','ing-dragon-s-tongue'],ice:['ing-frost-mirriam','ing-silverside-perch'],arcane:['ing-nirnroot','ing-void-salts'],electricity:['ing-glow-dust','ing-blue-dartwing'],poison:['ing-mudcrab-chitin','ing-charred-skeever-hide'],defense:['ing-bleeding-crown','ing-slaughterfish-scales'],strongIce:['ing-frost-mirriam','ing-frost-salts']};
const fresh=()=>stageFromClassic({...newClassicState(),hp:90,mp:30,bag:{...newClassicState().bag,...Object.fromEntries(Object.values(pairs).flat().map(id=>[id,10]))}},c);
const apply=(s,cmd)=>applyTransaction(s,cmd,c),load=s=>validatePhaserBackup(JSON.stringify(s),c),tick=(s,minutes)=>apply(s,{type:'passTime',minutes}).next,use=(s,id)=>apply(s,{type:'usePreparation',id,context:'exploration'});
function brew(s,key){const q=apply(s,{type:'brewPair',ingredients:pairs[key]});return {s:q.next,p:q.result.preparation};}
function activate(s,key){const q=brew(s,key);return {s:use(q.s,q.p.id).next,p:q.p};}
const hit=(s,id,{powerful=true,action='defend'}={})=>{
 const b=newBattle({type:id,name:REGIONAL_BESTIARY[id]?.name||id},toCombatProfile(s,c),'murin::dg32');
 const q=stepBattle({...b,round:3,charged:powerful},action,()=>.2);
 const event=q.events.find(e=>e.kind==='hit'&&e.source==='enemy');assert.ok(event);return event;
};
test('DG32: three canonical resistances, versioned sources and potency',()=>{
 for(const [key,id,amount] of [['fire','resistencia_fogo',40],['ice','resistencia_gelo',40],['arcane','resistencia_magia',40],['strongIce','resistencia_gelo',50]]){
  const q=activate(fresh(),key),type=key==='strongIce'?'ice':key;
  assert.deepEqual(q.p.effects.map(e=>e.id),[id]);assert.equal(modifierPlan(q.p)[0].amount,amount);
  assert.equal(activeModifiers(q.s)[0].percent,true);assert.match(modifierLabel(q.p),new RegExp(amount+'%'));
  assert.equal(toCombatProfile(load(q.s),c).resistances[type],amount);
  assert.equal(q.s.preparationRegistry.records[q.p.id].settlement.domain,'exploration');
 }
});
test('DG32: only four explicit charged specials are typed; ordinary and unmapped attacks remain physical',()=>{
 assert.equal(Object.keys(SPECIAL_DAMAGE_TYPES).length,4);
 for(const id of Object.keys(REGIONAL_BESTIARY)){
  assert.equal(incomingDamageType(id,false),'physical');
  assert.equal(incomingDamageType(id,true),SPECIAL_DAMAGE_TYPES[id]||'physical');
 }
 assert.equal(incomingDamageType('mob-ankheg',true),'physical');
 assert.equal(incomingDamageType('mob-ettercap',true),'physical');
});
test('DG32: incoming elemental damage is reduced only by the matching resistance; defense unchanged',()=>{
 for(const [type,id] of [['fire','mob-mephit-do-vapor'],['ice','mob-mephit-do-gelo'],['arcane','mob-sombra'],['arcane','mob-espectro']]){
  const q=activate(fresh(),type),natural=hit(fresh(),id),resisted=hit(q.s,id);
  assert.equal(natural.effect,type);assert.equal(resisted.effect,type);
  assert.equal(resisted.damage,Math.max(1,Math.ceil(natural.damage*.6)));assert.equal(resisted.resistancePercent,40);
  assert.equal(hit(q.s,id,{powerful:false}).damage,hit(fresh(),id,{powerful:false}).damage);
  const other=activate(fresh(),type==='fire'?'ice':'fire');
  assert.equal(hit(other.s,id).damage,natural.damage);
  assert.deepEqual(weaponStats(q.s.character,c),weaponStats(fresh().character,c));
 }
});
test('DG32: defense and guard precede matching resistance; no immunity or unrelated damage conversion',()=>{
 let a=brew(fresh(),'fire'),b=brew(a.s,'defense'),s=use(b.s,b.p.id).next;
 const defended=hit(s,'mob-mephit-do-vapor');
 s=use(s,a.p.id).next;const protectedHit=hit(s,'mob-mephit-do-vapor');
 assert.equal(protectedHit.damage,mitigateIncomingDamage(defended.damage,'fire',{fire:40}).damage);
 for(const type of ['physical','ice','arcane','electricity','poison'])assert.equal(mitigateIncomingDamage(20,type,{fire:40}).damage,20);
 assert.equal(mitigateIncomingDamage(1,'fire',{fire:90}).damage,1);
 assert.equal(mitigateIncomingDamage(0,'fire',{fire:90}).damage,0);
 for(const x of [-1,91,1.5,Infinity])assert.throws(()=>copyResistances({fire:x}));
});
test('DG32: existing creature weakness and resistance are preserved and still affect player spells',()=>{
 const id='mob-mephit-do-gelo';assert.equal(damageFactor(id,'fire'),1.5);assert.equal(damageFactor(id,'ice'),.5);
 const profile={...toCombatProfile(fresh(),c),learned:['mag-raio-de-fogo','mag-raio-de-gelo']};
 const b=newBattle({type:id,name:'Mephit'},profile,'murin::weak');
 const fire=stepBattle(b,'spell:mag-raio-de-fogo',()=>0),ice=stepBattle(b,'spell:mag-raio-de-gelo',()=>0);
 assert.ok(fire.events.find(e=>e.kind==='hit'&&e.source==='player').damage>ice.events.find(e=>e.kind==='hit'&&e.source==='player').damage);
 assert.equal(ice.state.frozen,0);
});
test('DG32: expiry, snapshot, reload and distinct resistance coexistence',()=>{
 const a=brew(fresh(),'fire'),b=brew(a.s,'ice'),d=brew(b.s,'fire');let s=use(d.s,a.p.id).next;
 const snapshot=newBattle({type:'mob-mephit-do-vapor',name:'Mephit'},toCombatProfile(s,c),'murin::snapshot');
 assert.throws(()=>use(s,d.p.id),/já está ativo/);s=use(s,b.p.id).next;
 assert.deepEqual(toCombatProfile(s,c).resistances,{fire:40,ice:40});
 const frozen=copy(s);frozen.worlds.clock.dimension='shadowfade';
 assert.deepEqual(toCombatProfile(tick(frozen,60),c).resistances,{fire:40,ice:40});
 s=load(tick(s,58));assert.deepEqual(toCombatProfile(s,c).resistances,{ice:40});
 assert.deepEqual(snapshot.playerResistances,{fire:40});
 s=tick(s,2);assert.deepEqual(toCombatProfile(s,c).resistances,{});
});
test('DG32: electricity and poison remain unexecutable; missing or malformed receipt rejected',()=>{
 for(const key of ['electricity','poison']){
  const q=brew(fresh(),key),before=JSON.stringify(q.s);
  assert.equal(modifierPlan(q.p),null);assert.throws(()=>use(q.s,q.p.id));assert.equal(JSON.stringify(q.s),before);
 }
 const q=activate(fresh(),'fire'),key='prepared-use:'+q.p.id;
 for(const mutate of [x=>delete x.ledger[key].modifier,x=>x.ledger[key].modifier.end++,x=>x.preparationRegistry.records[q.p.id].source.effects[0].origens[0].intensidade=99]){
  const bad=copy(q.s);mutate(bad);assert.throws(()=>load(bad));
 }
});
