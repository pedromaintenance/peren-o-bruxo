
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,toCombatProfile} from '../src/progress.js';
import {activeGear,bagGear} from '../src/equipment-condition.js';
import {arcaneOffers,arcaneQuote,spendInscription,TIERS} from '../src/enchantments.js';
import {merchantStockIds} from '../src/economy.js';
import {newBattle,stepBattle} from '../src/combat.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=()=>{const s=newClassicState();s.city='garganta';s.gold=1000;s.skills.encantamento=1000;s.bag['mat-tinta-runica']=5;s.bag['mat-po-de-gema']=5;s.bag['mat-cristal-de-alma-menor']=5;s.bag['mat-cristal-de-alma-maior']=3;s.bag['eq-adaga-de-ferrugem']=1;return stageFromClassic(s,c);};
const tx=(e,cmd)=>applyTransaction(e,cmd,c).next;
const study=e=>tx(e,{type:'studySigil',id:'fire'});
const enchant=(e,slot='weapon',tier='minor')=>tx(e,{type:'enchantGear',id:activeGear(e.character,slot).id,element:'fire',tier});
test('study requires learned spell and local station; enchanting costs real materials and preserves identity',()=>{
 let e=fresh();const id=activeGear(e.character,'weapon').id;assert.throws(()=>enchant(e),/indisponível/);
 e=study(e);assert.deepEqual(e.character.sigils,['fire']);assert.equal(e.character.bag['mat-tinta-runica'],4);assert.throws(()=>study(e));
 e=enchant(e);assert.deepEqual(activeGear(e.character,'weapon').inscription,{element:'fire',tier:'minor',charges:12});assert.equal(e.character.bag['mat-cristal-de-alma-menor'],4);assert.equal(e.character.bag['mat-po-de-gema'],4);assert.equal(activeGear(e.character,'weapon').id,id);assert.equal(bagGear(e.character,'eq-adaga-de-ferrugem')[0].inscription,undefined);assert.throws(()=>enchant(e));
 assert.deepEqual(validatePhaserBackup(JSON.stringify(e),c).character.gear,e.character.gear);
});
test('weapon bonus uses actual combat and charges settle once without changing original state',()=>{
 let e=enchant(study(fresh())),p=toCombatProfile(e,c),b=newBattle({type:'mob-ettercap',name:'Alvo'},p,'murin-001::c19');
 const plain=stepBattle({...b,inscriptions:{}},'attack',()=>0).state,charged=stepBattle(b,'attack',()=>0).state;
 assert.ok(charged.hp<plain.hp);assert.equal(charged.inscriptions.weapon.charges,11);assert.equal(b.inscriptions.weapon.charges,12);
 const won={...charged,status:'won'},t=applyTransaction(e,{type:'victory',battle:won},c);assert.equal(activeGear(t.next.character,'weapon').inscription.charges,11);assert.equal(applyTransaction(t.next,{type:'victory',battle:won},c).applied,false);
});
test('matching protection consumes charge only on matching element and cannot charge below zero',()=>{
 const e=enchant(study(fresh()),'armor','major'),p=toCombatProfile(e,c),b=newBattle({type:'mob-mephit-do-vapor',name:'Vapor'},p,'murin-001::c19ward');
 const charged={...b,charged:true,enemyMana:12},plain=stepBattle({...charged,inscriptions:{}},'defend',()=>0).state,ward=stepBattle(charged,'defend',()=>0).state;
 assert.ok(ward.playerHp>=plain.playerHp);assert.equal(ward.inscriptions.armor.charges,29);
 const wrong={inscriptions:{armor:{...b.inscriptions.armor,charges:1}}};assert.equal(spendInscription(wrong,'armor','ice'),null);assert.ok(spendInscription(wrong,'armor','fire'));assert.equal(spendInscription(wrong,'armor','fire'),null);
});
test('recharge consumes same tier crystal, removal keeps exemplar and knowledge',()=>{
 let e=enchant(study(fresh()),'weapon','major'),x=activeGear(e.character,'weapon');x.inscription.charges=1;
 e=tx(e,{type:'rechargeGear',id:x.id});assert.equal(activeGear(e.character,'weapon').inscription.charges,30);assert.equal(e.character.bag['mat-cristal-de-alma-maior'],1);
 e=tx(e,{type:'disenchantGear',id:x.id});assert.equal(activeGear(e.character,'weapon').id,x.id);assert.equal(activeGear(e.character,'weapon').inscription,undefined);assert.deepEqual(e.character.sigils,['fire']);
});
test('all inscription materials sold at reachable stations; older zero-quantity recipes craft',()=>{
 for(const [city,ids] of [['garganta',['mat-cristal-de-alma-menor','mat-tinta-runica','mat-po-de-gema']],['boca-abismo',['mat-cristal-de-alma-maior']]])for(const id of ids){const loc=c.cidadesById[city];assert.ok(loc.mercadores.some(m=>merchantStockIds(loc,m,c).includes(id)));}
 const e=fresh(),t=tx(e,{type:'craft',id:'rec-forjar-anel-de-protecao'});assert.equal(t.character.bag['dmg-anel-de-protecao'],1);assert.equal(t.character.bag['mat-cristal-de-alma-maior'],e.character.bag['mat-cristal-de-alma-maior']);
});
