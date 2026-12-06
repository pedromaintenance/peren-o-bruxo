
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup} from '../src/progress.js';
import {FACTIONS,politicalSnapshot,factionOffers,normalizePolitics} from '../src/factions.js';
import {journalViewModel,journalMarkdown} from '../src/ui-journal.js';
import {advanceWorldClock} from '../src/carcaca-time.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const fresh=city=>{const s=newClassicState();s.city=city;return stageFromClassic(s,c);};
test('registered political actors refer to actual catalog cities and supply items',()=>{
 for(const f of FACTIONS){assert.ok(f.cities.every(id=>c.cidadesById[id]));if(f.supply)assert.ok(c.itensById[f.supply]);}
 const e=fresh('portomonte');assert.deepEqual(e.character.politics,{scores:{},completed:{}});assert.deepEqual(factionOffers(e,c),[]);
});
test('922 does not leak future pact, invasion or twilight temple',()=>{
 const e=fresh('boca-abismo'),p=politicalSnapshot(e);assert.equal(p.actors.length,4);assert.ok(!p.actors.some(f=>f.id==='pacto-boca'));assert.match(p.seatNote,/ainda não/);
 assert.deepEqual(factionOffers(e,c),[]);assert.match(p.temple,/Sombras permanece/);
 e.worlds.clock.year=983;e.worlds.historicalFlags.abismo_invadido_por_demonios=true;e.worlds.historicalFlags.templo_das_sombras_destruido=true;
 assert.ok(politicalSnapshot(e).actors.some(f=>f.id==='demonios-abismo'));assert.equal(factionOffers(e,c).length,0);
 e.worlds.clock.year=984;e.worlds.historicalFlags.gualapolis_tomada_pelo_senhor_do_rio=true;assert.equal(factionOffers(e,c)[0].factionId,'pacto-boca');
 e.worlds.clock.year=999;e.worlds.historicalFlags.templo_do_crepusculo_construido=true;assert.match(politicalSnapshot(e).temple,/Crepúsculo construído/);
});
test('service consumes supplies once, adds political standing and explicit rival cost, not commercial trust',()=>{
 const e=fresh('ironwood'),o=factionOffers(e,c)[0];assert.equal(o.factionId,'ironwood');e.character.bag[o.itemId]=o.quantity;
 const before=JSON.stringify(e),cmd={type:'fulfillFactionService',id:o.id};const t=applyTransaction(e,cmd,c);
 assert.equal(JSON.stringify(e),before);assert.equal(t.next.character.bag[o.itemId]||0,0);assert.equal(t.next.character.gold,e.character.gold);
 assert.deepEqual(t.next.character.politics.scores,{corte:-2,ironwood:4});assert.deepEqual(t.next.character.relations,e.character.relations);
 assert.throws(()=>applyTransaction(t.next,cmd,c),/indisponível/);
 const saved=validatePhaserBackup(JSON.stringify(t.next),c);assert.deepEqual(saved.character.politics,t.next.character.politics);assert.ok(factionOffers(saved,c)[0].completed);
 saved.worlds.clock=advanceWorldClock(saved.worlds.clock,1440).clock;assert.equal(factionOffers(saved,c)[0].completed,false);
});
test('forged IDs, insufficient stock and absent city cannot grant political scores',()=>{
 const e=fresh('thargrid'),o=factionOffers(e,c)[0];delete e.character.bag[o.itemId];const before=JSON.stringify(e);
 assert.throws(()=>applyTransaction(e,{type:'fulfillFactionService',id:o.id},c),/Suprimentos/);
 assert.throws(()=>applyTransaction(e,{type:'fulfillFactionService',id:'fake'},c),/indisponível/);assert.equal(JSON.stringify(e),before);
 e.character.city='portomonte';assert.throws(()=>applyTransaction(e,{type:'fulfillFactionService',id:o.id},c),/indisponível/);
});
test('House is not treated as a rebel faction; unknown score rejected and known score bounded',()=>{
 const e=fresh('garganta'),offers=factionOffers(e,c);assert.ok(offers.some(x=>x.factionId==='corte'));const house=offers.find(x=>x.factionId==='uln-shayr');assert.deepEqual(house.losses,[]);
 assert.ok(politicalSnapshot(e).edges.some(x=>x.a==='corte'&&x.b==='uln-shayr'&&x.kind==='vinculo'));
 assert.deepEqual(normalizePolitics({scores:{corte:-999,ironwood:999,fake:3}}).scores,{corte:-100,ironwood:100});
});
test('political diary displays current score, relations and export without future events',()=>{
 const e=fresh('thargrid');e.character.politics.scores.thargrid=30;
 const m=journalViewModel(e,c,{category:'politics'});assert.ok(m.entries.some(x=>x.title==='Reino Sob a Montanha'&&x.detail.includes('Aliado')));
 assert.ok(!m.entries.some(x=>x.title.includes('Pacto da Boca')));assert.match(journalMarkdown(e,c),/Relações políticas/);
});
