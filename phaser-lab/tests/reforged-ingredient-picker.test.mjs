import test from 'node:test';import assert from 'node:assert/strict';
import {ingredientCards} from '../src/reforged-ingredient-picker.js';
const options=[{id:'a',name:'Flor Azul',count:3},{id:'b',name:'Asa',count:2},{id:'c',name:'Cristal',count:1}];
const data={a:{atributos:[{id:'cure',nome:'Restaurar Saúde'},{id:'secret',nome:'Segredo'}]},b:{atributos:[{id:'poison',nome:'Veneno'}]}};
test('C64 picker only presents known effects, original stock and eligible options',()=>{
 const cards=ingredientCards([{value:''},{value:''}],0,options,{a:['cure']},data);
 assert.deepEqual(cards[0].tags,['Restaurar Saúde']);assert.equal(cards[0].count,3);assert.deepEqual(cards[1].tags,[]);assert.ok(!JSON.stringify(cards).includes('Segredo'));
 assert.deepEqual(ingredientCards([{value:''},{value:''}],0,[options[2]],{},data).map(c=>c.id),['c']);
});
test('C64 other occupied slots are excluded, current slot remains selectable',()=>{
 assert.deepEqual(ingredientCards([{value:'a'},{value:'b'},{value:'c'}],0,options,{},data).map(c=>c.id),['a']);
});
test('C64 search is accent insensitive and does not search undiscovered properties',()=>{
 assert.deepEqual(ingredientCards([{value:''}],0,options,{},data,'FLÓR').map(c=>c.id),['a']);
 assert.deepEqual(ingredientCards([{value:''}],0,options,{},data,'Segredo'),[]);
});
