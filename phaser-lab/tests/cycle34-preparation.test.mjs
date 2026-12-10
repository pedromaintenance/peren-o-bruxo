import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,maxClassicHp} from '../src/progress.js';
import {buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {fightQA} from '../scripts/expedition-risk.mjs';
import {poisonFactor} from '../src/combat.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const strict=(e,cmd)=>applyTransaction(e,cmd,c,{verifyBattles:true,regionalPilot:true});
function fixture(ids,level=100){
 const s=newClassicState();s.skills.alquimia=level;for(const id of ids)s.bag[id]=1;
 let e=stageFromClassic(s,c),t=strict(e,{type:'brewPair',ingredients:ids});
 assert.ok(t.result.valid);return {e:t.next,id:t.result.preparation.id};
}
const use=(e,id,slot)=>strict(e,{type:'usePreparation',id,context:'exploration',slot}).next;
test('canonical defense potion consumes real ingredients and expires in world time',()=>{
 const ids=['ing-white-cap','ing-honeycomb'];let {e,id}=fixture(ids);
 for(const i of ids)assert.equal(e.character.bag[i],undefined);
 assert.equal(e.character.alchemy.preparations[0].family,'pocao');
 e=use(e,id);assert.ok(e.character.alchemy.field.timed.defense.remaining>0);
 assert.equal(e.character.alchemy.preparations.length,0);
 e=strict(e,{type:'passTime',minutes:60}).next;assert.equal(e.character.alchemy.field.timed.defense,undefined);
});
test('canonical strength balm requires training and water, persists, expires',()=>{
 const ids=['ing-mudcrab-chitin','ing-river-betty'];
 const novice=fixture(ids,0),cmd={type:'refinePreparation',context:'city',family:'balsamo',id:novice.id};
 assert.throws(()=>strict(novice.e,cmd),/Alquimia/);
 let {e,id}=fixture(ids);const water=e.character.bag['mat-agua-purificada'];
 e=strict(e,{...cmd,id}).next;assert.equal(e.character.bag['mat-agua-purificada'],water-1);
 e=use(e,id,'weapon');e=validatePhaserBackup(JSON.stringify(e),c);
 assert.ok(e.character.alchemy.field.balms.weapon.remaining>0);
 for(let i=0;i<4;i++)e=strict(e,{type:'passTime',minutes:60}).next;
 assert.equal(e.character.alchemy.field.balms.weapon,undefined);
});
test('canonical vital elixir permanently increases maximum HP, not free healing',()=>{
 let {e,id}=fixture(['ing-hanging-moss','ing-bear-claws']);
 const hp=e.character.hp,max=maxClassicHp(e.character,c);
 e=strict(e,{type:'refinePreparation',context:'city',family:'elixir',id}).next;
 e=use(e,id);assert.ok(maxClassicHp(e.character,c)>max);assert.equal(e.character.hp,hp);
 e=validatePhaserBackup(JSON.stringify(e),c);assert.ok(e.character.alchemy.field.permanent.health>0);
});
test('canonical poison use is recorded once and reconciled by strict battle replay',()=>{
 let {e,id}=fixture(['ing-deathbell','ing-imp-stool']);
 const w=buildExpedition(e.worlds.activeSeed),beast=spawnRegionalCreatures(w).find(b=>poisonFactor(b.type)>0),commands=[];
 assert.ok(beast);
 const ctx={get env(){return e},battles:{won:0,lost:0,fled:0,potions:0,turns:0,prepared:0},act(cmd){commands.push(cmd);const t=strict(e,cmd);e=t.next;return t;}};
 fightQA(ctx,c,w,beast,{regionalPilot:true,usePoison:true});
 assert.equal(ctx.battles.prepared,1);
 assert.ok(commands[0].actions.includes('prepared:'+id));
 assert.equal(e.character.alchemy.preparations.length,0);
 assert.equal(strict(e,commands[0]).applied,false);
});
