
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyFieldPreparation,advanceField,normalizeField} from '../src/field-alchemy.js';
import {hpBonus,mpBonus,spellDamageBonus,spellHealingBonus,commerceBonus} from '../src/alchemy-mastery.js';
import {newBattle,stepBattle,defaultProfile} from '../src/combat.js';
import {tickAlchemy} from '../src/advanced-alchemy.js';
const e=id=>({id,nome:id,origens:[{ingrediente:'a',intensidade:2},{ingrediente:'b',intensidade:2}]});
const p=(family,...ids)=>({id:'preparo-a',advanced:1,family,effects:ids.map(e)});
const use=(prep)=>applyFieldPreparation({hp:70,mp:30,equip:{},alchemy:{preparations:[prep]}},prep,null,114,68);
const battle=(prep,id='mob-ettercap')=>newBattle({type:id,name:'Alvo'},{...defaultProfile(),weaponId:'arma',preparations:[prep]},'test');
test('resource caps, intelligence, charisma, destruction, restoration are temporary',()=>{
 const f=use(p('pocao','aumentar_saude','aumentar_constituicao','aumentar_magia','aumentar_inteligencia','aumentar_carisma','aumentar_destruicao','aumentar_restauracao')).alchemy.field;
 assert.equal(hpBonus(f),24);assert.equal(mpBonus(f),12);assert.equal(spellDamageBonus(f),12);assert.equal(spellHealingBonus(f),8);assert.equal(commerceBonus(f),4);
 assert.equal(hpBonus(advanceField(f,{},60).field),0);
});
test('maximum resource increase does not grant free resources',()=>{
 const s=use(p('pocao','aumentar_saude','aumentar_magia'));assert.equal(s.hp,70);assert.equal(s.mp,30);
});
test('mana-draining poison blocks enemy special and does not consume player mana',()=>{
 const b=battle(p('veneno','dano_magia','diminuir_regeneracao_magia'),'mob-grifo');
 const c=stepBattle(b,'prepared:preparo-a',()=>0).state;
 const d=stepBattle(c,'attack',()=>0).state;assert.equal(d.enemyMana,0);assert.equal(d.playerMp,b.playerMp);
 const n=stepBattle({...d,charged:true},'defend',()=>0);assert.equal(n.state.enemyMana,0);
});
test('fear suppresses charged special; frenzy has offensive tradeoff',()=>{
 const b=battle(p('tonico','medo'),'mob-grifo');const c=stepBattle({...b,charged:true},'prepared:preparo-a',()=>0);
 assert.ok(c.state.alchemyTimed.fear);assert.equal(c.state.charged,false);assert.equal(c.state.enemyMana,b.enemyMana);
 const f=battle(p('tonico','frenesi'));assert.ok(stepBattle(f,'prepared:preparo-a',()=>0).state.alchemyTimed.frenzy);
});
test('toxin survives save normalization, pulses and expires; resistance reduces actual loss',()=>{
 const base=normalizeField({toxin:{power:4,remaining:60}},{});const full=advanceField(base,{},60),a=advanceField(base,{},23),b=advanceField(a.field,{},37);
 assert.equal(full.toxinDamage,24);assert.equal(full.toxinDamage,a.toxinDamage+b.toxinDamage);assert.equal(full.field.toxin,null);
 const protectedField={...base,timed:{resistPoison:{power:6,remaining:60}}};assert.ok(advanceField(protectedField,{},60).toxinDamage<full.toxinDamage);
});
test('regeneration does not revive defeated character',()=>{assert.equal(tickAlchemy({playerHp:0,playerMaxHp:100,alchemyTimed:{regenHp:{power:6,remaining:3}},round:1}).playerHp,0);});
test('unsupported social and school properties fail atomically',()=>{assert.throws(()=>use(p('pocao','aumentar_carisma','aumentar_ilusao')));});
test('audit covers exactly the 53 canonical IDs once',()=>{
 const audit=JSON.parse(readFileSync(new URL('../../docs/alchemy-effect-audit-v1.json',import.meta.url)));
 const cur=JSON.parse(readFileSync(new URL('../../data/curadoria_ingredientes.json',import.meta.url)));
 const ids=[...new Set(Object.values(cur.itens).flatMap(i=>i.atributos.map(e=>e.id)))].sort();
 assert.equal(ids.length,53);assert.deepEqual(Object.keys(audit.effects).sort(),ids);
});

test('intoxication ticks even on physical attack rounds and does not create another flask',()=>{const b=battle(p('veneno','dano_saude'));const c=stepBattle(b,'prepared:preparo-a',()=>0).state;const d=stepBattle(c,'attack',()=>0).state;assert.equal(d.preparations.length,0);assert.ok(d.alchemyTimed.enemyToxin);assert.ok(d.log.some(x=>x.includes('Condições do adversário')));});
