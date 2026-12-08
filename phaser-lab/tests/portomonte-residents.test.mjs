import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {townResidents,residentNear,townTarget} from '../src/portomonte-residents.js';
import {TOWN_SPAWN,TILE_SIZE,townPath,townWalkable} from '../src/portomonte-map.js';
const cities=JSON.parse(readFileSync(new URL('../../data/cidades.json',import.meta.url)));
const city=cities.find(c=>c.id==='portomonte');
const residents=townResidents(city);
test('all three residents come from the canonical city catalogue and have reachable positions',()=>{
 assert.deepEqual(residents.map(n=>n.id).sort(),city.mercadores.map(m=>m.id).sort());
 for(const n of residents){
  const m=city.mercadores.find(m=>m.id===n.id);
  assert.equal(n.name,m.nome);assert.equal(n.description,m.descricao);
  assert.ok(townWalkable(n.position.x,n.position.y));assert.ok(townPath(TOWN_SPAWN,n.position).length);
  assert.equal(n.topics.length,2);
 }
});
test('NPC targeting prioritizes nearby dialogue and never invents remote interactions',()=>{
 for(const n of residents){
  const x=(n.position.x+.5)*TILE_SIZE,y=(n.position.y+.5)*TILE_SIZE;
  assert.equal(residentNear(residents,x,y)?.id,n.id);
  assert.equal(townTarget(residents,x,y,{action:'shop'}).action,'talk');
 }
 assert.equal(townTarget(residents,32,32,null),null);
 assert.equal(townTarget(residents,32,32,{action:'craft'}).action,'craft');
});
test('unknown city or absent merchant cannot spawn a fictional merchant',()=>{
 assert.deepEqual(townResidents({id:'other',mercadores:city.mercadores}),[]);
 assert.deepEqual(townResidents({id:'portomonte',mercadores:[]}),[]);
 const first=townResidents(city);first[0].topics[0].text='changed';
 assert.notEqual(townResidents(city)[0].topics[0].text,'changed');
});
