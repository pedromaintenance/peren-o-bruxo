
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup} from '../src/progress.js';
import {buildExpedition,verifyExpedition} from '../src/regions.js';
import {DUNGEONS,dungeonStatus,visibleDungeonWorld} from '../src/dungeons.js';
import {researchOffers,researchStatus,researchKey} from '../src/research.js';
import {journalViewModel} from '../src/ui-journal.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=()=>{const s=newClassicState();s.gold=1000;s.skills.encantamento=5;s.bag['mat-tinta-runica']=3;return stageFromClassic(s,c);};
const d=DUNGEONS.find(d=>d.regionId==='garganta');
const tx=(e,cmd)=>applyTransaction(e,cmd,c);
const enter=e=>tx(e,{type:'selectDungeon',regionId:d.regionId}).next;
const collect=(e,nodeId)=>tx(e,{type:'collect',seed:d.seed,nodeId,world:buildExpedition(d.seed)});
const study=(e,stage)=>tx(e,{type:'researchSite',id:d.regionId+':'+stage});
function surveyed(){return collect(enter(fresh()),'eco-inscription-site').next;}
function documented(){let e=surveyed();e.character.alchemy.field.timed.perception={power:3,remaining:60};return collect(e,'eco-secret-notes').next;}
function compared(){let e=documented();e=study(e,'classify').next;return study(e,'compare').next;}
test('hidden niche is reachable but invisible and uncollectible without real perception',()=>{
 for(const site of DUNGEONS){const w=buildExpedition(site.seed);assert.ok(verifyExpedition(w));assert.equal(w.nodes.filter(x=>x.secret).length,1);assert.ok(!visibleDungeonWorld(w,{}).nodes.some(x=>x.secret));assert.ok(visibleDungeonWorld(w,{timed:{perception:{power:2,remaining:60}}}).nodes.some(x=>x.secret));}
 let e=surveyed();assert.throws(()=>collect(e,'eco-secret-notes'),/Percepção/);
 e.character.alchemy.field.timed.perception={power:3,remaining:60};const t=collect(e,'eco-secret-notes');assert.equal(t.next.character.bag['ger-pergaminho-vazio'],1);assert.ok(dungeonStatus(t.next,d).secret);assert.equal(collect(t.next,'eco-secret-notes').applied,false);
});
test('research requires a real observation, a writing station and ordered stages',()=>{
 const e=enter(fresh());assert.throws(()=>study(e,'classify'),/indisponível/);let s=surveyed();assert.throws(()=>study(s,'compare'),/indisponível/);const before=s.character.skills.escrita;s=study(s,'classify').next;assert.equal(s.character.skills.escrita,before+8);assert.throws(()=>study(s,'compare'),/nicho oculto/);
 s.character.city='portomonte';assert.equal(researchOffers(s,c).length,0);assert.throws(()=>study(s,'compare'),/indisponível/);
});
test('comparison consumes ink, report consumes recovered parchment and pays exactly once',()=>{
 let e=documented();e=study(e,'classify').next;const ink=e.character.bag['mat-tinta-runica'],t=study(e,'compare');assert.equal(t.result.cost.minutes,90);assert.equal(t.next.character.bag['mat-tinta-runica'],ink-1);assert.equal(t.next.character.skills.escrita,e.character.skills.escrita+12);e=t.next;const gold=e.character.gold,r=study(e,'report');assert.equal(r.result.cost.minutes,60);assert.equal(r.next.character.gold,gold+60);assert.equal(r.next.character.bag['ger-pergaminho-vazio'],undefined);assert.equal(study(r.next,'report').applied,false);
 const s=validatePhaserBackup(JSON.stringify(r.next),c);assert.ok(researchStatus(s,d.regionId).reported);assert.equal(study(s,'report').applied,false);assert.ok(journalViewModel(s,c,{category:'archaeology'}).entries.some(x=>x.detail.includes('Relatório entregue')));
});
test('research application unlocks only its existing sigil without removing original path',()=>{
 let e=compared();e.character.skills.encantamento=0;assert.throws(()=>study(e,'sigil'),/Encantamento 5/);e.character.skills.encantamento=5;e.character.learned=e.character.learned.filter(x=>x!=='mag-misseis-magicos');assert.throws(()=>study(e,'sigil'),/magia correspondente/);e.character.learned.push('mag-misseis-magicos');e.character.city='ironwood';const t=study(e,'sigil');assert.deepEqual(t.next.character.sigils,['arcane']);assert.equal(t.next.character.skills.encantamento,11);assert.equal(t.next.character.bag['mat-tinta-runica'],1);assert.equal(study(t.next,'sigil').applied,false);
});
test('incomplete research cannot pay after death from biological time',()=>{
 let e=compared();e.character.hp=1;e.character.survival.hunger=0;const gold=e.character.gold,r=study(e,'report');assert.equal(r.next.character.survival.alive,false);assert.equal(r.result.completed,false);assert.equal(r.next.character.gold,gold);assert.equal(r.next.ledger[researchKey(d.regionId,'report')],undefined);
});
