import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,toCombatProfile,purchasePrice,salePrice,applyTransaction,maxClassicHp,maxClassicMp} from '../src/progress.js';
import {REGIONS} from '../src/regions.js';
import {REGION_FAUNA} from '../src/bestiary.js';
import {BATTLE_MONSTERS,newBattle,stepBattle,battleRng} from '../src/combat.js';
import {SPELLS} from '../src/magic.js';
import {merchantStockIds,merchantAccepts} from '../src/economy.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const rows=[];
for(const region of REGIONS)for(const level of [1,5,10,20])for(const tactic of ['physical','tactical']){
 const s=newClassicState();s.city=region.city;s.level=level;s.skills.combate+=Math.round(level*(level-1)*62/4);s.hp=maxClassicHp(s,c);s.mp=maxClassicMp(s,c);
 const e=stageFromClassic(s,c),profile=toCombatProfile(e,c);
 for(const id of REGION_FAUNA[region.id])for(let sample=0;sample<8;sample++){
  const key='c30:'+region.id+':'+level+':'+tactic+':'+id+':'+sample,rng=battleRng(key);
  let b=newBattle({type:id,name:id},profile,key),turns=0,damageTaken=0,damageDealt=0;
  for(;turns<100&&b.status==='active';turns++){
   let action='attack';
   if(tactic==='tactical'){
    if(b.playerHp<b.playerMaxHp*.35&&b.potions>0)action='potion';
    else if(b.charged)action='defend';
    else if(b.enemyId&&SPELLS.some(sp=>sp.id==='mag-raio-de-gelo'&&sp.mana<=b.playerMp)&&b.learned.includes('mag-raio-de-gelo'))action='spell:mag-raio-de-gelo';
   }
   const t=stepBattle(b,action,rng);assert.ok(!t.error,t.error);
   for(const event of t.events)if(event.kind==='hit'){if(event.source==='enemy')damageTaken+=event.damage;else damageDealt+=event.damage;}
   b=t.state;
  }
  assert.ok(Number.isFinite(b.playerHp)&&Number.isFinite(b.hp)&&b.playerHp>=0&&b.hp>=0);
  rows.push({region:region.id,danger:region.danger,level,tactic,id,sample,status:b.status,turns,damageTaken,damageDealt,potions:profile.potions-b.potions,hpFraction:b.playerHp/b.playerMaxHp,reward:b.status==='won'?BATTLE_MONSTERS[id].gold:0});
 }
}
const summaries=[];
for(const r of REGIONS)for(const level of [1,5,10,20])for(const tactic of ['physical','tactical']){
 const a=rows.filter(x=>x.region===r.id&&x.level===level&&x.tactic===tactic),wins=a.filter(x=>x.status==='won');
 summaries.push({region:r.id,danger:r.danger,level,tactic,count:a.length,wins:wins.length,losses:a.filter(x=>x.status==='lost').length,unfinished:a.filter(x=>x.status==='active').length,meanTurns:Math.round(a.reduce((n,x)=>n+x.turns,0)/a.length*10)/10,meanDamageTaken:Math.round(a.reduce((n,x)=>n+x.damageTaken,0)/a.length*10)/10,zeroDamageWins:wins.filter(x=>x.damageTaken===0).length,oneTurnWins:wins.filter(x=>x.turns===1).length});
}
const cities=c.cidades.filter(x=>REGIONS.some(r=>r.city===x.id)),trade=[];
for(const points of [9,2500]){
 const s=newClassicState();s.skills.comercio=points;
 for(const origin of cities)for(const id of new Set(origin.mercadores.flatMap(m=>merchantStockIds(origin,m,c)))){
  const item=c.itensById[id],cost=purchasePrice(s,item,origin);
  assert.ok(salePrice(s,item,origin)<cost);
  for(const dest of cities.filter(x=>x.id!==origin.id)){
   if(!dest.mercadores.some(m=>merchantAccepts(m,item)||merchantStockIds(dest,m,c).includes(id)))continue;
   const revenue=salePrice(s,item,dest);
   if(revenue>cost)trade.push({points,origin:origin.id,dest:dest.id,id,cost,revenue,margin:revenue-cost});
  }
 }
}
trade.sort((a,b)=>b.margin-a.margin);
const probe=stageFromClassic(newClassicState(),c);
let arbitraryBattleReceipt;
try{
 const tx=applyTransaction(probe,{type:'victory',battle:{key:'c30-unrelated::fabricated',enemyId:'mob-ettercap',status:'won',playerHp:probe.character.hp,playerMp:probe.character.mp,potions:probe.character.bag['ger-pocao-restauradora']},actions:['attack']},c,{verifyBattles:true});
 arbitraryBattleReceipt={accepted:tx.applied,gold:tx.result.gold};
}catch(e){arbitraryBattleReceipt={accepted:false,reason:e.message};}
const report={scope:'Independent full-health encounters, starting gear and learned spells retained, synthetic combat XP corresponding to level. Eight deterministic RNG streams per enemy. Not campaign survival, no field preparation or equipment progression. Trade is nominal unit quote excluding travel, demand, finite stock and skill changes. Arbitrary receipt probe is a local client trust-boundary diagnostic, not a server exploit.',summaries,rows,trade,arbitraryBattleReceipt};
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});writeFileSync(new URL('../qa/cycle31-combat-trade.json',import.meta.url),JSON.stringify(report,null,2));
assert.equal(arbitraryBattleReceipt.accepted,false,'Strict live receipt accepted an arbitrary battle');
console.log(JSON.stringify({encounters:rows.length,initial:summaries.filter(x=>x.level===1),advanced:summaries.filter(x=>x.level===20),profitableTradeQuotes:trade.length,topTrades:trade.slice(0,12),arbitraryBattleReceipt}));
