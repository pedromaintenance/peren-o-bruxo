import test from 'node:test';
import assert from 'node:assert/strict';
import {combatReadout} from '../src/reforged-combat-hud.js';
test('combat HUD uses public battle HP and MP, not an independent simulation',()=>{
 const state=Object.freeze({hp:51,maxHp:114,mp:7,maxMp:68,enemyHp:3,enemyMaxHp:20,status:'active',busy:false});
 assert.deepEqual(combatReadout(state),{hp:'51 / 114 PV',mp:'7 / 68 PM',enemy:'3 / 20 PV',conditions:[],status:'Sua vez'});
});
test('combat HUD exposes enemy charge and existing conditions without mutating them',()=>{
 const conditions=Object.freeze(['Veneno na arma','Força +2 · 3 rod.']);
 const state=Object.freeze({charged:true,alchemyConditions:conditions,status:'active',busy:true});
 assert.deepEqual(combatReadout(state).conditions,['Inimigo preparando ataque especial',...conditions]);
 assert.equal(combatReadout(state).status,'Ação em andamento');
 assert.equal(conditions.length,2);
});
test('finished battle has its own status and zero remains zero',()=>{
 const result=combatReadout({hp:0,maxHp:114,mp:0,maxMp:68,enemyHp:9,enemyMaxHp:20,status:'lost'});
 assert.equal(result.hp,'0 / 114 PV');assert.equal(result.status,'Combate encerrado');
});
