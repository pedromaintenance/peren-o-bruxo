
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveAlchemyMix,classifyMix,discoverMix} from '../src/alchemy.js';
import {applyAdvancedBattle,tickAlchemy,strikeCoating} from '../src/advanced-alchemy.js';
import {newBattle,stepBattle,defaultProfile} from '../src/combat.js';
const attr=(id,intensidade=2)=>({id,nome:id,intensidade});
const c={itens:{a:{atributos:[attr('aumentar_carisma'),attr('aumentar_ilusao')]},b:{atributos:[attr('aumentar_carisma'),attr('diminuir_forca')]},c:{atributos:[attr('aumentar_ilusao'),attr('diminuir_forca')]},d:{atributos:[attr('restaurar_saude')]}}};
test('three distinct types activate each effect independently; impurity beats synergy',()=>{
 const m=resolveAlchemyMix(c,['a','b','c','d']);
 assert.deepEqual(m,resolveAlchemyMix(c,['d','c','b','a']));
 assert.equal(m.effects.length,3);
 assert.equal(classifyMix(m.effects).classification,'impure');
 assert.deepEqual(discoverMix({},m.effects),{a:['aumentar_carisma','aumentar_ilusao'],b:['aumentar_carisma','diminuir_forca'],c:['aumentar_ilusao','diminuir_forca']});
 assert.throws(()=>resolveAlchemyMix(c,['a','a','b']));
 assert.equal(resolveAlchemyMix(c,['a','d']).valid,false);
});
const effect=id=>({id,origens:[{ingrediente:'a',intensidade:2},{ingrediente:'b',intensidade:2}]});
const prep=(family,...ids)=>({id:'preparo-1',advanced:1,family,effects:ids.map(effect)});
const battle=p=>newBattle({type:'mob-ettercap',name:'Ettercap'},{...defaultProfile(),weaponId:'arma',preparations:[p]},'test');
test('approved fairy combo without bonus',()=>{
 assert.equal(classifyMix([effect('aumentar_carisma'),effect('aumentar_ilusao')].map(e=>({...e,familia:'pocao'}))).name,'Poção da Fada');
});
test('weapon poison coats once, applies on next physical strike, then clears',()=>{
 const b=battle(prep('veneno','dano_saude'));
 const coat=stepBattle(b,'prepared:preparo-1',()=>0);
 assert.equal(coat.state.preparations.length,0);assert.equal(b.preparations.length,1);
 assert.ok(coat.state.alchemyCoating);assert.equal(coat.state.hp,b.hp);
 const strike=stepBattle(coat.state,'attack',()=>0);
 assert.equal(strike.state.alchemyCoating,null);assert.ok(strike.state.hp<coat.state.hp-12);
 assert.ok(stepBattle(coat.state,'prepared:preparo-1').error);
});
test('poison requires weapon and expires, resistance is explicit',()=>{
 const b=battle(prep('veneno','dano_saude'));
 assert.ok(applyAdvancedBattle({...b,weaponId:null},'preparo-1').error);
 const c=applyAdvancedBattle(b,'preparo-1').state;
 assert.equal(strikeCoating(c,0.5).damage,6);
 assert.equal(tickAlchemy({...c,round:4}).alchemyCoating,null);
});
test('unsupported secondary effect blocks entire flask and leaves original state',()=>{
 const b=battle(prep('pocao','aumentar_forca','voar'));
 const a=applyAdvancedBattle(b,'preparo-1');assert.ok(a.error);assert.equal(a.state,b);
});
test('temporary strength lasts three ticks, regeneration is capped',()=>{
 const b=battle(prep('pocao','aumentar_forca','regenerar_saude'));
 let s=applyAdvancedBattle(b,'preparo-1').state;
 assert.equal(s.alchemyTimed.strength.remaining,3);
 for(let i=0;i<3;i++)s=tickAlchemy(s);
 assert.deepEqual(s.alchemyTimed,{});assert.equal(s.playerHp,s.playerMaxHp);
});
test('tonic paralysis suppresses one response',()=>{
 const b=battle(prep('tonico','paralisia'));
 const x=stepBattle(b,'prepared:preparo-1',()=>0);
 assert.equal(x.state.playerHp,b.playerHp);assert.equal(x.state.preparations.length,0);
});
