import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shortestWalk,walkQA,exposureOnPath,maintainQA} from '../scripts/expedition-risk.mjs';
import {buildExpedition} from '../src/regions.js';
import {TILE} from '../src/world.js';
import {encounterKey} from '../src/combat.js';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,craftable} from '../src/progress.js';
import {workshopViewModel} from '../src/ui-workshop.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
test('shortest walks respect blocked cells, adjacency and exact time cost',()=>{
 const w=buildExpedition('murin-c28-path'),p=shortestWalk(w,w.entry,w.exit);assert.ok(p);
 assert.deepEqual(p[0],w.entry);assert.deepEqual(p.at(-1),w.exit);
 for(let i=1;i<p.length;i++){assert.ok(!w.blocked.has(p[i].x+','+p[i].y));assert.equal(Math.abs(p[i].x-p[i-1].x)+Math.abs(p[i].y-p[i-1].y),1);}
 let e=stageFromClassic(newClassicState(),c),minutes=0;
 const ctx={field:{tiles:0},get env(){return e},act(cmd){minutes+=cmd.minutes;e=applyTransaction(e,cmd,c).next;}};
 assert.equal(walkQA(ctx,p),true);assert.equal(minutes,2*(p.length-1));assert.equal(ctx.field.tiles,p.length-1);
});
test('static exposure checks real perception and excludes settled encounters',()=>{
 const w=buildExpedition('murin-c28-exposure'),p=shortestWalk(w,w.entry,w.exit),cell=p[2],b={instanceId:'probe',x:(cell.x+.5)*TILE,y:(cell.y+.5)*TILE,sight:5};
 assert.equal(exposureOnPath(w,p,[b],{}),b);
 assert.equal(exposureOnPath(w,p,[b],{['battle:'+encounterKey(w.seed,b.instanceId)]:true}),null);
});
test('zero greater crystal is not a material requirement; positive inputs remain mandatory',()=>{
 const rec=c.receitasById['rec-forjar-anel-de-protecao'],s=newClassicState();s.city='garganta';s.skills.encantamento=300;
 for(const i of rec.ingredientes)if(i.quantidade>0)s.bag[i.item]=i.quantidade;
 delete s.bag['mat-cristal-de-alma-maior'];
 assert.ok(craftable(s,rec,c));
 const view=workshopViewModel(s,c,{station:'encantamento',selectedId:rec.id,limit:5000}).selected;
 assert.equal(view.id,rec.id);assert.equal(view.requirements.length,3);assert.ok(view.requirements.every(x=>x.need>0));
 const e=stageFromClassic(s,c),t=applyTransaction(e,{type:'craft',id:rec.id},c);
 for(const i of rec.ingredientes.filter(x=>x.quantidade>0))assert.equal(t.next.character.bag[i.item]||0,0);
 assert.equal(t.next.character.bag[rec.resultado],1);assert.equal(craftable(t.next.character,rec,c),false);
 const major=c.receitasById['rec-forjar-armadura-demoniaca'];s.skills.encantamento=2500;
 for(const i of major.ingredientes)if(i.item!=='mat-cristal-de-alma-maior')s.bag[i.item]=i.quantidade;
 assert.equal(craftable(s,major,c),false);
});
test('maintenance actually travels, pays gold and restores worn active gear',()=>{
 let e=stageFromClassic(newClassicState(),c);const id=e.character.gear.active.weapon;e.character.gear.instances.find(x=>x.id===id).condition=70;
 const ctx={field:{repairs:0,repairGold:0},get env(){return e},act(cmd){e=applyTransaction(e,cmd,c).next;}};
 const gold=e.character.gold;assert.ok(maintainQA(ctx,c));assert.equal(e.character.city,'portomonte');assert.equal(e.character.gear.instances.find(x=>x.id===id).condition,100);assert.equal(ctx.field.repairs,1);assert.ok(ctx.field.repairGold>0);assert.equal(e.character.gold,gold-ctx.field.repairGold);
});
