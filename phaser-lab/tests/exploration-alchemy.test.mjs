
import test from 'node:test';
import assert from 'node:assert/strict';
import {travelTraits,terrainAllowed,safeLanding,resourceSignals,craftBonus,elementalFactor} from '../src/exploration-alchemy.js';
import {applyFieldPreparation,advanceField,normalizeField} from '../src/field-alchemy.js';
import {canDetect,monsterDecision} from '../src/encounters.js';
import {buildForest,TILE} from '../src/world.js';
import {newBattle,stepBattle,defaultProfile} from '../src/combat.js';
const e=id=>({id,nome:id,origens:[{ingrediente:'a',intensidade:2},{ingrediente:'b',intensidade:2}]});
const p=(family,...ids)=>({id:'preparo-a',family,advanced:1,effects:ids.map(e)});
const s=(prep,field)=>({hp:70,mp:30,equip:{},alchemy:{preparations:[prep],field}});
const use=(prep,field)=>applyFieldPreparation(s(prep,field),prep,null,114,68).alchemy.field;
test('mixed self-compatible tonic retains all effects; expiry removes mobility',()=>{
 const f=use(p('tonico','voar','velocidade','invisibilidade'));assert.equal(travelTraits(f).fly,true);assert.equal(travelTraits(f).speedFactor,1.32);assert.equal(travelTraits(f).invisible,true);assert.equal(travelTraits(advanceField(f,{},60).field).fly,false);
});
test('water bypass is not obstacle bypass; landing returns safe terrain',()=>{
 const w={ground:[[0,7,0],[0,0,0]],blocked:new Set(['1,0','2,0'])};
 assert.equal(terrainAllowed(w,1,0,{swim:true}),true);assert.equal(terrainAllowed(w,2,0,{swim:true}),false);assert.equal(terrainAllowed(w,2,0,{fly:true}),true);assert.equal(terrainAllowed(w,3,0,{fly:true}),false);
 assert.deepEqual(safeLanding(w,48,16,{x:16,y:16}),{x:16,y:16});
});
test('invisibility reduces visual detection but leaves hearing and proximity',()=>{
 const w=buildForest('test');w.blocked.clear();const m={x:100,y:100,sight:7,behavior:'cacador',spawn:{x:3,y:3},patrolIndex:0,state:'patrulha'},player={x:170,y:100};
 assert.equal(canDetect(w,m,player,{invisible:true}),false);assert.equal(canDetect(w,m,{x:110,y:100},{invisible:true}),true);
 const d=monsterDecision(w,m,player,1,{invisible:true,noise:true});assert.equal(d.heard,true);assert.equal(d.encounter,false);
});
test('perception marks only uncollected resources in range',()=>{
 const f=use(p('pocao','aumentar_percepcao')),traits=travelTraits(f),w={nodes:[{id:'a',x:1,y:0},{id:'b',x:2,y:0},{id:'far',x:30,y:30}]};
 assert.deepEqual(resourceSignals(w,16,16,new Set(['a']),traits).map(n=>n.id),['b']);
});
test('crafting bonus is temporary and affects only matching skill',()=>{
 const f=use(p('pocao','aumentar_ferraria'));assert.equal(craftBonus(f,'forja'),4);assert.equal(craftBonus(f,'encantamento'),0);assert.equal(craftBonus(advanceField(f,{},60).field,'forja'),0);
});
test('elemental resistance and weakness use actual damage type',()=>{
 const f=use(p('pocao','resistencia_fogo','fraqueza_gelo'));assert.ok(Math.abs(elementalFactor(f,'fire')-.68)<1e-9);assert.equal(elementalFactor(f,'ice'),1.32);assert.equal(elementalFactor(f,'physical'),1);
});
test('fungal exposure originates from battle; cure clears only disease, not vampire state',()=>{
 const b=newBattle({type:'mob-fungo-violeta',name:'Fungo'},{...defaultProfile()},'test');const t=stepBattle(b,'defend',()=>0);assert.equal(t.state.exposedDisease,'febre_dos_esporos');
 const f=normalizeField({disease:{id:'febre_dos_esporos',elapsed:0},vampire:{elapsed:42}},{});const a=advanceField(f,{},120);assert.equal(a.diseaseDamage,4);
 const healed=use(p('pocao','curar_doenca'),a.field);assert.equal(healed.disease,null);assert.equal(healed.vampire.elapsed,162);assert.equal(advanceField(healed,{},120).diseaseDamage,0);
});
test('unsupported mixed properties still block the whole flask',()=>{assert.throws(()=>use(p('tonico','voar','frenesi')));});

test('weakness poison is applied on physical attack and amplifies subsequent elemental spell',()=>{
 const prep=p('veneno','fraqueza_fogo');
 const b=newBattle({type:'mob-ettercap',name:'Ettercap'},{...defaultProfile(),weaponId:'w',preparations:[prep]},'test-weakness');
 const coated=stepBattle(b,'prepared:preparo-a',()=>0).state;
 const struck=stepBattle(coated,'attack',()=>0).state;
 assert.equal(struck.alchemyTimed.weakFire.power,4);
 const buff=stepBattle(struck,'spell:mag-raio-de-fogo',()=>0);
 const normal=stepBattle({...struck,alchemyTimed:{}},'spell:mag-raio-de-fogo',()=>0);
 assert.ok(buff.state.hp<normal.state.hp);
});
