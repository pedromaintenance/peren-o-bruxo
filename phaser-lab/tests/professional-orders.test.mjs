
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup} from '../src/progress.js';
import {professionalOffers,professionalStatus} from '../src/professional-orders.js';
import {buildExpedition} from '../src/regions.js';
import {advanceWorldClock} from '../src/carcaca-time.js';
import {bagGear} from '../src/equipment-condition.js';
import {journalViewModel} from '../src/ui-journal.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=(city='portomonte')=>{const s=newClassicState();s.city=city;s.gold=1000;s.skills.forja=300;s.skills.escrita=30;s.bag['mat-ferro-bruto']=10;return stageFromClassic(s,c);};
const tx=(e,cmd)=>applyTransaction(e,cmd,c);
const offer=(e,kind)=>professionalOffers(e,c).find(q=>q.kind===kind);
const accept=(e,kind,sponsor)=>tx(e,{type:'acceptProfessional',id:offer(e,kind).id,sponsor}).next;
const deliver=(e,extra={})=>tx(e,{type:'deliverProfessional',id:professionalStatus(e,c).id,...extra});
test('manufacturing requires new crafted specimen and preserves other individual copies',()=>{
 let e=fresh('thargrid');e=tx(e,{type:'craft',id:'rec-adaga-de-ferrugem'}).next;
 const existing=bagGear(e.character,'eq-adaga-de-ferrugem')[0].id,off=offer(e,'craft');assert.equal(off.quality,1);
 e=accept(e,'craft');assert.equal(professionalStatus(e,c).ready,false);assert.throws(()=>deliver(e),/pendentes/);
 e=tx(e,{type:'craft',id:'rec-adaga-de-ferrugem'}).next;
 const q=professionalStatus(e,c),gold=e.character.gold;assert.ok(q.ready);assert.notEqual(q.gearId,existing);
 const t=deliver(e);assert.equal(t.next.character.gold,gold+q.base);assert.ok(bagGear(t.next.character,q.itemId).some(x=>x.id===existing));assert.ok(!bagGear(t.next.character,q.itemId).some(x=>x.id===q.gearId));
 assert.equal(t.next.character.relations.cities.thargrid,4);assert.equal(offer(t.next,'craft').allowed,false);
 assert.throws(()=>tx(t.next,{type:'deliverProfessional',id:q.id}));
});
test('alchemy accepts exact new effect and intensity, not old or wrong preparation',()=>{
 let e=fresh();e=tx(e,{type:'brewPair',ingredients:['ing-blue-mountain-flower','ing-butterfly-wing']}).next;
 const old=e.character.alchemy.preparations.at(-1).id;e=accept(e,'alchemy');assert.equal(professionalStatus(e,c).ready,false);
 e=tx(e,{type:'brewPair',ingredients:['ing-red-mountain-flower','ing-white-cap']}).next;
 assert.equal(professionalStatus(e,c).ready,false);
 e=tx(e,{type:'brewPair',ingredients:['ing-blue-mountain-flower','ing-butterfly-wing']}).next;
 const q=professionalStatus(e,c),id=q.preparations[0].id;assert.notEqual(id,old);assert.throws(()=>deliver(e,{preparationId:old}),/não atende/);
 const t=deliver(e,{preparationId:id});assert.ok(t.result.reward>0);assert.ok(t.next.character.alchemy.preparations.some(p=>p.id===old));assert.ok(!t.next.character.alchemy.preparations.some(p=>p.id===id));
});
test('repair and upgrade work consumes materials, awards practice without granting client equipment',()=>{
 let e=fresh('thargrid'),gear=JSON.stringify(e.character.gear),iron=e.character.bag['mat-ferro-bruto'];
 e=accept(e,'repair');const q=professionalStatus(e,c),t=deliver(e);assert.equal(t.result.cost.minutes,60);assert.equal(t.next.character.bag['mat-ferro-bruto'],iron-1);assert.equal(t.next.character.skills.forja,e.character.skills.forja+3);assert.equal(JSON.stringify(t.next.character.gear),gear);
 e=accept(t.next,'upgrade');const v=deliver(e);assert.equal(v.result.cost.minutes,90);assert.equal(v.next.character.skills.forja,e.character.skills.forja+8);assert.equal(v.next.character.bag['mat-ferro-bruto'],iron-2);assert.equal(JSON.stringify(v.next.character.gear),gear);
});
test('gather contract counts only actual target collected after acceptance',()=>{
 let e=fresh(),q=offer(e,'gather');assert.ok(q);e.character.bag[q.itemId]=10;e=accept(e,'gather');assert.equal(professionalStatus(e,c).ready,false);
 e=tx(e,{type:'selectRegion',regionId:q.region,seed:q.region+'-c24'}).next;const w=buildExpedition(e.worlds.activeSeed);
 const nodes=w.nodes.filter(n=>n.itemId===q.itemId);assert.ok(nodes.reduce((sum,n)=>sum+n.count,0)>=2);
 const wrong=w.nodes.find(n=>n.itemId!==q.itemId);if(wrong){e=tx(e,{type:'collect',seed:w.seed,nodeId:wrong.id,world:w}).next;assert.equal(professionalStatus(e,c).collected,0);}
 for(const n of nodes){e=tx(e,{type:'collect',seed:w.seed,nodeId:n.id,world:w}).next;if(professionalStatus(e,c).ready)break;}
 assert.ok(professionalStatus(e,c).ready);const owned=e.character.bag[q.itemId],t=deliver(e);assert.equal(t.next.character.bag[q.itemId],owned-2);
});
test('accepted contract persists across travel/reload, expiration and cancellation cannot reset weekly offer',()=>{
 let e=accept(fresh(),'alchemy');const id=professionalStatus(e,c).id;
 e=validatePhaserBackup(JSON.stringify(e),c);assert.equal(professionalStatus(e,c).id,id);assert.ok(journalViewModel(e,c,{category:'trade'}).entries.some(x=>x.kind==='contract'));
 assert.throws(()=>tx(e,{type:'acceptProfessional',id:offer(e,'gather').id}),/ativo/);
 e.worlds.clock=advanceWorldClock(e.worlds.clock,4320).clock;assert.ok(professionalStatus(e,c).expired);assert.throws(()=>deliver(e),/Prazo/);
 const t=tx(e,{type:'cancelProfessional',id});assert.equal(t.next.character.professional.active,null);assert.ok(t.next.ledger['commission:closed:'+id]);assert.equal(t.next.ledger['commission:closed:'+id].success,false);
});
test('explicit local sponsor changes faction standing only on successful delivery',()=>{
 let e=fresh('thargrid');assert.throws(()=>accept(e,'repair','corte'),/Patrocinador/);e=accept(e,'repair','thargrid');assert.equal(e.character.politics.scores.thargrid,undefined);
 const t=deliver(e);assert.equal(t.next.character.politics.scores.thargrid,3);assert.equal(t.next.character.politics.scores.corte,-1);assert.equal(t.next.character.relations.cities.thargrid,4);
});
test('research contract adds one premium after normal report, not before',()=>{
 let e=fresh('garganta');e=accept(e,'research');assert.equal(professionalStatus(e,c).ready,false);
 const seed='garganta-dungeon-v1';e=tx(e,{type:'selectDungeon',regionId:'garganta'}).next;
 e=tx(e,{type:'collect',seed,nodeId:'eco-inscription-site',world:buildExpedition(seed)}).next;
 e.character.alchemy.field.timed.perception={power:2,remaining:60};e=tx(e,{type:'collect',seed,nodeId:'eco-secret-notes',world:buildExpedition(seed)}).next;
 e=tx(e,{type:'researchSite',id:'garganta:classify'}).next;e=tx(e,{type:'researchSite',id:'garganta:compare'}).next;e=tx(e,{type:'researchSite',id:'garganta:report'}).next;
 const gold=e.character.gold,t=deliver(e);assert.equal(t.next.character.gold,gold+18);assert.equal(offer(t.next,'research'),undefined);
});
