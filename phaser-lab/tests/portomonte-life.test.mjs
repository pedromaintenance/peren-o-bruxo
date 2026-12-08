import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {townLife,townOpening,residentRoutine} from '../src/portomonte-life.js';
import {townResidents} from '../src/portomonte-residents.js';
import {roomFor} from '../src/portomonte-interiors.js';
import {townWalkable} from '../src/portomonte-map.js';
import {newWorldClock,advanceWorldClock} from '../src/carcaca-time.js';
const city=JSON.parse(readFileSync(new URL('../../data/cidades.json',import.meta.url))).find(c=>c.id==='portomonte');
const residents=townResidents(city);
const clock=(h,m=0)=>({...newWorldClock(),minute:h*60+m});
test('C58 canonical light boundaries and clock labels agree with the world',()=>{
 for(const [h,phase,alpha] of [[0,'Madrugada',.34],[5,'Amanhecer',.15],[8,'Dia',0],[17,'Crepúsculo',.17],[20,'Noite',.34]]){
  const life=townLife(clock(h),residents);
  assert.equal(life.phase,phase);assert.equal(life.alpha,alpha);assert.equal(life.time,String(h).padStart(2,'0')+':00');
 }
});
test('C58 opening boundary rules and guaranteed exit',()=>{
 assert.equal(townOpening('sofia',clock(5,59)).open,false);
 assert.equal(townOpening('sofia',clock(6)).open,true);
 assert.equal(townOpening('sofia',clock(18)).open,false);
 assert.equal(townOpening('alina',clock(20)).nextOpen,'08:00');
 assert.equal(townOpening('jonathan',clock(22,59)).open,true);
 assert.equal(townOpening('jonathan',clock(23)).open,false);
 for(let h=0;h<24;h++){assert.equal(townOpening('gate',clock(h)).open,true);assert.equal(townOpening('temple',clock(h)).open,true);}
});
test('C58 residents relocate by schedule, remain canonical and never appear when closed',()=>{
 assert.equal(townLife(clock(8),residents).residents.length,3);
 assert.equal(townLife(clock(12),residents).residents.length,0);
 for(const n of residents){
  const inside=residentRoutine(n,clock(12),roomFor(n.siteId));assert.equal(inside.id,n.id);
  assert.deepEqual(inside.position,roomFor(n.siteId).station);
  const late=residentRoutine(n,clock(16));assert.ok(townWalkable(late.position.x,late.position.y));assert.notDeepEqual(late.position,n.position);
  assert.equal(residentRoutine(n,clock(0)),null);
 }
});
test('C58 uses advanced world clock across midnight, without mutating inputs',()=>{
 const before=Object.freeze(clock(23,45)),moved=advanceWorldClock(before,30);
 assert.equal(moved.clock.day,before.day+1);assert.equal(townLife(moved.clock).time,'00:15');assert.equal(before.minute,1425);
});
