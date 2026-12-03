import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newWorldClock,advanceWorldClock} from '../src/carcaca-time.js';
import {lightForClock,knownHistory,regionEpochState,worldChronicleSnapshot,historicalNotice,abyssRiftTiles} from '../src/world-epoch.js';
import {buildExpedition} from '../src/regions.js';

test('o dia natural tem madrugada, amanhecer, dia, crepúsculo e noite',()=>{
 const source=newWorldClock();
 assert.equal(lightForClock(source).phase,'dia');
 for(const [minute,phase] of [[0,'madrugada'],[300,'amanhecer'],[480,'dia'],[1020,'crepusculo'],[1200,'noite'],[1439,'noite']]){
  const l=lightForClock({...source,minute});
  assert.equal(l.phase,phase);
  assert.ok(l.alpha>=0&&l.alpha<=.4);
 }
 assert.equal(lightForClock({...source,minute:0,dimension:'shadowfell'}).dimension,'shadowfell');
 assert.deepEqual(source,newWorldClock(),'pure helper never writes clock');
});
test('a cronologia não revela 983, 984 ou 999 prematuramente',()=>{
 const c=newWorldClock(),flags={'abismo_invadido_por_demonios':true,'templo_das_sombras_destruido':true,
  'gualapolis_tomada_pelo_senhor_do_rio':true,'templo_do_crepusculo_construido':true};
 assert.equal(knownHistory(c,flags).length,0,'no future leakage in read model');
 assert.equal(worldChronicleSnapshot(c,flags).headline,'A Era da Carcaça');
 assert.equal(regionEpochState('boca-abismo',c,flags).invaded,false);
 assert.equal(regionEpochState('drakport',c,flags).invaded,false);
 for(const [year,total] of [[983,1],[984,2],[999,3]]){
  const date={...c,year},shown=knownHistory(date,flags);
  assert.equal(shown.length,total);
  assert.ok(historicalNotice(shown.at(-1).id));
 }
 assert.equal(historicalNotice('invalid-event-id'),null);
});
test('o marco 983 muda visualmente somente a Boca do Abismo, nunca os 9 outros mapas',()=>{
 const c={...newWorldClock(),year:983},flags={
  'abismo_invadido_por_demonios':true,'templo_das_sombras_destruido':true};
 for(const regionId of ['murin','costa-sul','caatinga','thargrid','ironwood','garganta','drakport','eldroth','vandar']){
  assert.equal(regionEpochState(regionId,c,flags).invaded,false,regionId);
 }
 const abyss=regionEpochState('boca-abismo',c,flags);
 assert.equal(abyss.invaded,true);assert.equal(abyss.riftCountMax,5);
 assert.match(abyss.subtitle,/invasão demoníaca/);
 const save={...c,year:984};
 assert.equal(regionEpochState('boca-abismo',save,flags).invaded,true);
});
test('fendas cenográficas se posicionam fora dos obstáculos e recursos, sem bloquear jogo',()=>{
 for(let i=0;i<12;i++){
  const world=buildExpedition('boca-abismo-epoch'+i);
  const a=abyssRiftTiles(world),b=abyssRiftTiles(world);
  assert.deepEqual(a,b);
  assert.ok(a.length>=3&&a.length<=5);
  for(const tile of a){
   assert.ok(!world.blocked.has(tile.x+','+tile.y));
   assert.ok(world.nodes.every(n=>Math.abs(n.x-tile.x)+Math.abs(n.y-tile.y)>=2));
  }
 }
 assert.deepEqual(abyssRiftTiles(buildExpedition('murin-epoch')),[]);
});
test('tempo extradimensional permanece estático; nenhum novo evento é anunciado',()=>{
 const s={...newWorldClock(),year:982,day:365,minute:1439,dimension:'shadowfell'};
 const result=advanceWorldClock(s,1440);
 assert.deepEqual(result.events,[]);
 assert.deepEqual(result.clock,s);
});
test('o céu e a história são seletores sem efeitos sobre o estado do personagem',()=>{
 const source={...newWorldClock(),year:999,minute:22*60},flags={
  abismo_invadido_por_demonios:true,templo_das_sombras_destruido:true,
  gualapolis_tomada_pelo_senhor_do_rio:true,templo_do_crepusculo_construido:true};
 const copy=JSON.stringify({source,flags});
 assert.equal(worldChronicleSnapshot(source,flags).events.length,3);
 const l=lightForClock(source);assert.equal(l.phase,'noite');
 assert.equal(JSON.stringify({source,flags}),copy);
});
