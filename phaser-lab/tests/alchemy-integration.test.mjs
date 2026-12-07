
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveAlchemyMix,resolveAlchemyPair,discoverMix,mixIntensity} from '../src/alchemy.js';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,PHASER_KEY,CLASSIC_KEY,maxClassicHp,maxClassicMp} from '../src/progress.js';
import {cur,ids,auditRecipes} from '../scripts/alchemy-integration-audit.mjs';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const pair=['ing-hanging-moss','ing-bear-claws'];
const make=()=>{const s=newClassicState();s.skills.alquimia=500;for(const id of ids)s.bag[id]=4;return stageFromClassic(s,c);};
const tx=(e,command)=>applyTransaction(e,command,c).next;
test('all 6105 pairs preserve legacy effect IDs and contributor powers; report covers every canonical property',()=>{
 let n=0;for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const p=[ids[i],ids[j]],m=resolveAlchemyMix(cur,p),legacy=resolveAlchemyPair(cur,p);assert.deepEqual(m,resolveAlchemyMix(cur,[...p].reverse()));assert.deepEqual(m.effects.map(e=>e.id),legacy.effects.map(e=>e.id));for(const e of m.effects)assert.ok(mixIntensity(e)>=2&&mixIntensity(e)<=6);n++;}
 assert.equal(n,6105);const a=auditRecipes();assert.equal(a.counts.pairs,n);assert.equal(a.counts.valid+a.counts.failed,n);assert.equal(Object.keys(a.effects).length,53);assert.ok(Object.values(a.effects).every(e=>e.pairs>0));assert.ok(a.counts.field>0&&a.counts.battle>0&&a.counts.refined>0);
});
test('deterministic sample of 600 three/four ingredient mixes: permutation and contributor invariants',()=>{
 let seed=153;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%ids.length;};
 for(const n of [3,4])for(let i=0;i<300;i++){const set=new Set();while(set.size<n)set.add(ids[rand()]);const p=[...set],m=resolveAlchemyMix(cur,p);assert.deepEqual(m,resolveAlchemyMix(cur,[...p].reverse()));const known=discoverMix({},m.effects);for(const e of m.effects){assert.ok(e.origens.length>=2);for(const o of e.origens)assert.ok(cur.itens[o.ingrediente].atributos.some(a=>a.id===e.id));}for(const [id,eff] of Object.entries(known))for(const e of eff)assert.ok(cur.itens[id].atributos.some(a=>a.id===e));}
});
test('actual transaction consumes each of 2/3/4 distinct ingredients once and invalid input is atomic',()=>{
 let e=make();for(const n of [2,3,4]){const p=ids.slice(0,n),before=e;const out=applyTransaction(e,{type:'brewPair',ingredients:p},c);e=out.next;for(const id of p)assert.equal(e.character.bag[id],before.character.bag[id]-1);assert.equal(out.result.cost.items,n);}
 const before=JSON.stringify(e);assert.throws(()=>tx(e,{type:'brewPair',ingredients:[ids[0],ids[0]]}));assert.equal(JSON.stringify(e),before);
});
test('real health recipe, refino, permanent effect and backup round trip',()=>{
 const e=tx(make(),{type:'brewPair',ingredients:pair});const id=e.character.alchemy.preparations.at(-1).id;
 const q=tx(e,{type:'refinePreparation',context:'city',id,family:'elixir'});const b=tx(q,{type:'usePreparation',context:'exploration',id});
 assert.ok(b.character.alchemy.field.permanent.health);assert.ok(maxClassicHp(b.character,c)>maxClassicHp(e.character,c));assert.equal(validatePhaserBackup(JSON.stringify(b),c).character.alchemy.field.permanent.health,b.character.alchemy.field.permanent.health);assert.notEqual(PHASER_KEY,CLASSIC_KEY);
 assert.equal(applyTransaction(b,{type:'usePreparation',context:'exploration',id},c).applied,false);
});
test('full bag rejects new mixture without silently evicting old preparations',()=>{
 const e=make();e.character.alchemy.preparations=Array.from({length:400},(_,i)=>({id:'preparo-'+i,family:'pocao',effects:[{id:'restaurar_saude'}],ingredients:pair}));
 const before=JSON.stringify(e);assert.throws(()=>tx(e,{type:'brewPair',ingredients:pair}),/400/);assert.equal(JSON.stringify(e),before);
});
test('expired health/mana bonuses clamp current resources and duplicate save IDs fail',()=>{
 const e=make(),s=e.character;s.alchemy.field.timed={healthMax:{power:4,remaining:2},manaMax:{power:4,remaining:2}};s.hp=maxClassicHp(s,c);s.mp=maxClassicMp(s);
 const x=tx(e,{type:'passTime',minutes:2});assert.equal(x.character.hp,maxClassicHp(x.character,c));assert.equal(x.character.mp,maxClassicMp(x.character));
 const p={id:'preparo-a',family:'pocao',ingredients:pair,effects:[{id:'restaurar_saude'}]};e.character.alchemy.preparations=[p,p];assert.throws(()=>validatePhaserBackup(JSON.stringify(e),c),/duplicados/);
});
