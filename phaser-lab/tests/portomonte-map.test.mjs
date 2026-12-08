import test from 'node:test';
import assert from 'node:assert/strict';
import {TILE_SIZE,TOWN_SPAWN,TOWN_SITES,townWalkable,townSiteNear,townPath} from '../src/portomonte-map.js';
test('all city doors are reachable from the spawn without crossing buildings',()=>{
 for(const site of TOWN_SITES){
  assert.ok(townWalkable(site.door.x,site.door.y),site.id);
  const path=townPath(TOWN_SPAWN,site.door);
  assert.ok(path.length,site.id);assert.deepEqual(path.at(-1),site.door);
  assert.ok(path.every(p=>townWalkable(p.x,p.y)));
  for(let i=1;i<path.length;i++)assert.equal(Math.abs(path[i].x-path[i-1].x)+Math.abs(path[i].y-path[i-1].y),1);
 }
});
test('city building footprints and map edges cannot be traversed',()=>{
 assert.equal(townWalkable(0,0),false);
 for(const s of TOWN_SITES){for(let x=s.x;x<s.x+s.w;x++)for(let y=s.y;y<s.y+s.h;y++)assert.equal(townWalkable(x,y),false);}
 assert.deepEqual(townPath(TOWN_SPAWN,{x:4,y:4}),[]);
});
test('interaction is restricted to door proximity and maps to existing merchant IDs',()=>{
 for(const s of TOWN_SITES)assert.equal(townSiteNear((s.door.x+.5)*TILE_SIZE,(s.door.y+.5)*TILE_SIZE)?.id,s.id);
 assert.equal(townSiteNear(32,32),null);
 assert.deepEqual(TOWN_SITES.filter(s=>s.merchant).map(s=>s.merchant),['portomonte-sofia-do-porto-seguro','portomonte-jonathan-o-taberneiro','portomonte-alina-das-conchas']);
});
