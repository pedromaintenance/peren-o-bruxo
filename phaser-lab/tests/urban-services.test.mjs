
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,maxClassicHp,maxClassicMp} from '../src/progress.js';
import {urbanOffers} from '../src/urban-services.js';
import {advanceWorldClock} from '../src/carcaca-time.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=(city='portomonte')=>stageFromClassic({...newClassicState(),city},c);
const offers=e=>urbanOffers(e,c,{maxHp:maxClassicHp(e.character,c),maxMp:maxClassicMp(e.character)});
const use=(e,id)=>applyTransaction(e,{type:'urbanService',id},c);
test('regional services and old saves',()=>{
 const p=fresh(),t=fresh('thargrid'),i=fresh('ironwood');
 assert.ok(offers(p).some(x=>x.id==='meal'));assert.ok(offers(p).some(x=>x.id==='lodging'));
 assert.ok(!offers(t).some(x=>x.id==='meal'||x.id==='train-alquimia'));assert.ok(offers(t).some(x=>x.id==='train-forja'));
 assert.ok(offers(i).some(x=>x.id==='train-arcanismo'));assert.deepEqual(validatePhaserBackup(JSON.stringify(p),c).character.urban,{trainingDay:null});
});
test('meal costs gold and time without consuming carried rations',()=>{
 const e=fresh();e.character.survival.hunger=40;const q=offers(e).find(x=>x.id==='meal'),before=JSON.stringify(e),t=use(e,'meal');
 assert.equal(JSON.stringify(e),before);assert.equal(t.next.character.gold,e.character.gold-q.gold);assert.equal(t.result.cost.minutes,20);
 assert.equal(t.next.character.bag['ger-racoes-de-viagem'],e.character.bag['ger-racoes-de-viagem']);assert.ok(t.next.character.survival.hunger>89&&t.next.character.survival.hunger<90);
});
test('lodging uses real sleep plus bounded bonus',()=>{
 const e=fresh();e.character.hp=40;e.character.mp=20;e.character.survival.rest=30;
 const normal=applyTransaction(e,{type:'sleep',hours:6},c),paid=use(e,'lodging');
 assert.equal(paid.result.cost.minutes,360);assert.equal(paid.next.character.survival.rest,normal.next.character.survival.rest);
 assert.equal(paid.next.character.hp,Math.min(maxClassicHp(paid.next.character,c),normal.next.character.hp+15));assert.equal(paid.next.character.mp,Math.min(maxClassicMp(paid.next.character),normal.next.character.mp+10));
});
test('treatment does not remove unrelated conditions or vampirism',()=>{
 const e=fresh();Object.assign(e.character.alchemy.field,{disease:{id:'febre_dos_esporos',elapsed:59},toxin:{power:4,remaining:60},vampire:{elapsed:10}});
 const t=use(e,'treat-disease');assert.equal(t.next.character.alchemy.field.disease,null);assert.ok(t.next.character.alchemy.field.toxin);assert.equal(t.next.character.alchemy.field.vampire.elapsed,40);
 const q=use(t.next,'treat-toxin');assert.equal(q.next.character.alchemy.field.toxin,null);assert.ok(q.next.character.alchemy.field.vampire);assert.throws(()=>use(q.next,'treat-disease'),/Nenhuma/);
});
test('training uses points and global daily limit, persistent across cities',()=>{
 const e=fresh(),q=offers(e).find(x=>x.id==='train-alquimia'),t=use(e,q.id);assert.equal(t.next.character.skills.alquimia,e.character.skills.alquimia+16);assert.equal(t.next.character.gold,e.character.gold-q.gold);assert.equal(t.result.cost.minutes,120);
 const saved=validatePhaserBackup(JSON.stringify(t.next),c);assert.throws(()=>use(saved,'train-cozinha'),/Sessão diária/);saved.character.city='thargrid';assert.throws(()=>use(saved,'train-forja'),/Sessão diária/);
 saved.worlds.clock=advanceWorldClock(saved.worlds.clock,1440).clock;assert.equal(use(saved,'train-forja').next.character.skills.forja,saved.character.skills.forja+16);
});
test('unavailable and unaffordable services fail atomically',()=>{
 const e=fresh('thargrid'),before=JSON.stringify(e);assert.throws(()=>use(e,'meal'),/indisponível/);assert.throws(()=>use(e,'fake'),/indisponível/);assert.equal(JSON.stringify(e),before);
 e.character.gold=0;assert.throws(()=>use(e,'train-forja'),/Ouro insuficiente/);
});
