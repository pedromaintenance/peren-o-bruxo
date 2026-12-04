
import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceField,normalizeField,processPreparation,applyFieldPreparation,vampireStage,fieldPower,balmPower,permanentHp} from '../src/field-alchemy.js';
import {newBattle,stepBattle,poisonFactor,defaultProfile} from '../src/combat.js';
const effect=id=>({id,nome:id,familia:'pocao',origens:[{ingrediente:'a',intensidade:2},{ingrediente:'b',intensidade:2}]});
const prep=(family,...ids)=>({id:'preparo-a',advanced:1,family,effects:ids.map(effect),classification:'ordinary'});
const state=p=>({hp:50,mp:30,equip:{weapon:'w',armor:'a'},alchemy:{preparations:[p]}});
const use=(p,slot)=>applyFieldPreparation(state(p),p,slot,114,68);
test('field regeneration partitions time without duplicated pulses',()=>{
 const s=use(prep('pocao','regenerar_saude','aumentar_forca')),f=s.alchemy.field;
 const a=advanceField(f,s.equip,60),b=advanceField(f,s.equip,17),c=advanceField(b.field,s.equip,43);
 assert.equal(a.hp,24);assert.equal(a.hp,b.hp+c.hp);assert.equal(fieldPower(a.field,'strength'),0);assert.equal(s.alchemy.preparations.length,0);
});
test('field strength affects actual battle and is aged',()=>{
 const s=use(prep('pocao','aumentar_forca'));
 const b=newBattle({type:'mob-ettercap',name:'Ettercap'},{...defaultProfile(),field:s.alchemy.field},'test');
 const a=stepBattle(b,'attack',()=>0),n=stepBattle({...b,field:{}},'attack',()=>0);assert.ok(a.state.hp<n.state.hp);assert.equal(a.state.field.timed.strength.remaining,58);
});
test('balm requires matching equipment and disappears on swap',()=>{
 const p=processPreparation(prep('pocao','aumentar_forca'),{type:'refinePreparation',family:'balsamo'});assert.throws(()=>use(p,'armor'));const s=use(p,'weapon');assert.equal(balmPower(s.alchemy.field,'weapon'),4);assert.equal(balmPower(normalizeField(s.alchemy.field,{weapon:'other'}),'weapon'),0);
});
test('elixir vital permanent and no stack',()=>{
 const p=processPreparation(prep('pocao','aumentar_saude'),{type:'refinePreparation',family:'elixir'}),s=use(p);assert.equal(permanentHp(advanceField(s.alchemy.field,s.equip,10000).field),12);assert.throws(()=>applyFieldPreparation(s,p,null,114,68));
});
test('vampirism changes in three stages',()=>{
 const p=processPreparation(prep('tonico','vampirismo'),{type:'refinePreparation',family:'elixir'}),s=use(p);assert.equal(vampireStage(s.alchemy.field),1);assert.equal(vampireStage(advanceField(s.alchemy.field,s.equip,1440).field),2);const f=advanceField(s.alchemy.field,s.equip,4320).field;assert.equal(vampireStage(f),3);assert.equal(permanentHp(f),20);
});
test('purification explicitly separates one incompatible effect',()=>{
 const p={...prep('pocao','aumentar_carisma','diminuir_forca','aumentar_ilusao'),classification:'impure'};const q=processPreparation(p,{type:'purifyPreparation',remove:'diminuir_forca'});assert.equal(q.name,'Poção da Fada');assert.equal(q.effects.length,2);assert.throws(()=>processPreparation(p,{type:'purifyPreparation',remove:'aumentar_ilusao'}));
});
test('unsupported mixture is blocked, poison categories are provisional',()=>{
 assert.throws(()=>use(prep('pocao','aumentar_forca','frenesi')));assert.equal(poisonFactor('mob-esqueleto'),0);assert.equal(poisonFactor('mob-armadura-animada'),0);assert.equal(poisonFactor('mob-ettercap'),1);
});
