import test from 'node:test';
import assert from 'node:assert/strict';
import {roomFor,roomWalkable,roomTarget,roomPath} from '../src/portomonte-interiors.js';
import {TOWN_SITES,TILE_SIZE} from '../src/portomonte-map.js';
const rooms=TOWN_SITES.filter(s=>s.action!=='expedition').map(s=>roomFor(s.id));
test('each of the five buildings has a distinct room with a connected station and exit',()=>{
 assert.equal(rooms.length,5);assert.equal(new Set(rooms.map(r=>r.name)).size,5);
 for(const room of rooms){
  for(const dest of [room.exit,room.station]){
   const p=roomPath(room,room.spawn,dest);
   assert.ok(p.length,room.id);assert.deepEqual(p.at(-1),dest);assert.ok(p.every(t=>roomWalkable(room,t.x,t.y)));
   for(let i=1;i<p.length;i++)assert.equal(Math.abs(p[i].x-p[i-1].x)+Math.abs(p[i].y-p[i-1].y),1);
  }
 }
});
test('walls and furniture obstruct movement and route finding',()=>{
 for(const r of rooms){
  assert.equal(roomWalkable(r,0,0),false);assert.equal(roomWalkable(r,r.width-1,3),false);
  for(const p of r.props)for(let x=p.x;x<p.x+p.w;x++)for(let y=p.y;y<p.y+p.h;y++)assert.equal(roomWalkable(r,x,y),false);
  assert.deepEqual(roomPath(r,r.spawn,{x:0,y:0}),[]);
 }
});
test('interaction is local and maps to existing service and exterior site',()=>{
 for(const r of rooms){
  const at=p=>roomTarget(r,(p.x+.5)*TILE_SIZE,(p.y+.5)*TILE_SIZE);
  assert.equal(at(r.exit).action,'exit-room');assert.equal(at(r.station).action,'room-service');
  assert.equal(at(r.station).merchant,r.site.merchant);assert.equal(at({x:1,y:1}),null);
 }
 assert.equal(roomFor('gate'),null);assert.equal(roomFor('unknown'),null);
});
test('room plans are fresh copies and not mutable world state',()=>{
 const r=roomFor('temple');r.station.x=0;r.props[0].x=0;
 assert.equal(roomFor('temple').station.x,7);assert.equal(roomFor('temple').props[0].x,5);
});
