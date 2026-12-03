import test from 'node:test';
import assert from 'node:assert/strict';
import {REGIONAL_BESTIARY,REGION_FAUNA,damageFactor} from '../src/bestiary.js';
import {buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {BATTLE_MONSTERS,newBattle,stepBattle,defaultProfile,settleBattle} from '../src/combat.js';
test('ten regions contain distinct catalogued encounter pools and deterministic identities',()=>{
 const seen=new Set();
 for(const [region,pool] of Object.entries(REGION_FAUNA)){
  assert.equal(pool.length,3);
  for(const id of pool){assert.ok(BATTLE_MONSTERS[id]);seen.add(id);}
  const w=buildExpedition(region+'-bestiary-qa'),a=spawnRegionalCreatures(w);
  assert.deepEqual(a,spawnRegionalCreatures(w));
  assert.ok(a.every(x=>pool.includes(x.type)));
 }
 assert.equal(seen.size,27);
});
test('ice resistance prevents freeze, fire vulnerability amplifies damage, charged strikes can be defended',()=>{
 const id='mob-mephit-do-gelo',b=newBattle({type:id,name:REGIONAL_BESTIARY[id].name},defaultProfile(),'qa::ice');
 assert.equal(damageFactor(id,'ice'),.5);assert.equal(damageFactor(id,'fire'),1.5);
 const ice=stepBattle(b,'spell:mag-raio-de-gelo',()=>0);
 assert.ok(ice.state.playerHp<b.playerHp);assert.ok(!ice.events.some(x=>x.kind==='frozen'));
 const fire=stepBattle(b,'spell:mag-raio-de-fogo',()=>0);assert.ok(fire.state.hp<ice.state.hp);
 const charged=stepBattle({...b,round:2},'defend',()=>0);
 assert.equal(charged.state.charged,true);
 const guarded=stepBattle(charged.state,'defend',()=>0),attack=stepBattle(charged.state,'attack',()=>0);
 assert.ok(guarded.state.playerHp>attack.state.playerHp);
});
test('every new monster resolves victory once and grants its declared spoils',()=>{
 for(const [id,row] of Object.entries(REGIONAL_BESTIARY)){
  const p=defaultProfile(),b=newBattle({type:id,name:row.name},p,'qa::'+id);
  const won={...b,status:'won',hp:0};
  const settled=settleBattle(p,won);
  assert.equal(settled.reward.items[row.drop],1);
  assert.equal(settleBattle(settled.profile,won).applied,false);
 }
});
