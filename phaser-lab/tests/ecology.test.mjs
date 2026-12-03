import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {REGIONS,buildExpedition} from '../src/regions.js';
import {reachableCells} from '../src/world.js';
import {ECOLOGY,nearWater,resourceAction} from '../src/ecology.js';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction} from '../src/progress.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url),'utf8'))]));
const c=buildCatalogs(data);
test('regional materials have catalogued matching city and safe accessible sites; fishing is on banks',()=>{
 for(const r of REGIONS){
  for(const [id] of ECOLOGY[r.id])assert.equal(c.itensById[id].zona,r.city);
  const found=new Set();
  for(let i=0;i<15;i++){
   const w=buildExpedition(r.id+'-ecology-'+i),reachable=reachableCells(w);
   assert.deepEqual(w.nodes,buildExpedition(w.seed).nodes);
   for(const n of w.nodes.filter(n=>n.id.startsWith('eco-'))){
    found.add(n.itemId);
    assert.ok(reachable.has(n.x+','+n.y));assert.ok(c.itensById[n.itemId]);
    assert.ok(resourceAction(n,w).minutes>=12);
    if(n.kind==='fish')assert.ok(nearWater(w,n.x,n.y));
   }
  }
  for(const [id] of ECOLOGY[r.id])assert.ok(found.has(id),id);
  if(['costa-sul','drakport','boca-abismo'].includes(r.id))assert.ok(found.has('ing-river-betty'));
 }
});
test('returning to a region retains its route and depleted node ledger; immediate renewal rejected',()=>{
 let env=stageFromClassic(newClassicState(),c);
 const run=cmd=>{const tx=applyTransaction(env,cmd,c);env=tx.next;return tx;};
 const first=run({type:'selectRegion',regionId:'garganta',seed:'garganta-original'});
 const world=buildExpedition(first.result.seed),node=world.nodes.find(n=>n.itemId==='mat-ferro-bruto');
 assert.ok(node);
 const receipt=run({type:'collect',seed:world.seed,nodeId:node.id,world});
 assert.equal(receipt.result.cost.minutes,30);
 assert.equal(env.character.bag[node.itemId],3+node.count);
 assert.throws(()=>run({type:'selectRegion',regionId:'garganta',seed:'garganta-reroll',renew:true}),/24 horas/);
 run({type:'selectRegion',regionId:'thargrid',seed:'thargrid-original'});
 const back=run({type:'selectRegion',regionId:'garganta',seed:'garganta-new'});
 assert.equal(back.result.seed,world.seed);
 assert.equal(run({type:'collect',seed:world.seed,nodeId:node.id,world}).applied,false);
 // Simulate elapsed normal calendar time for this test only; no new game skip.
 env.worlds.routes.garganta.createdAt-=1440;
 const renewed=run({type:'selectRegion',regionId:'garganta',seed:'garganta-renovada',renew:true});
 assert.equal(renewed.result.seed,'garganta-renovada');
});
