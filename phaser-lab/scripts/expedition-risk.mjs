// QA policy, not a change to the live exploration clock.
import {neighbors,TILE} from '../src/world.js';
import {canDetect,worldWeather} from '../src/encounters.js';
import {encounterKey,newBattle,stepBattle,battleRng,poisonFactor} from '../src/combat.js';
import {toCombatProfile} from '../src/progress.js';
import {gearServiceQuote} from '../src/equipment-condition.js';
import {clockPosition} from '../src/carcaca-time.js';
import {routeRenewRemaining} from '../src/ecology.js';
const key=p=>p.x+','+p.y;
export function shortestWalk(world,from,to){
 const queue=[from],previous=new Map([[key(from),null]]);
 for(let i=0;i<queue.length;i++){
  const p=queue[i];if(key(p)===key(to)){
   const route=[];for(let k=key(p);k!==null;k=previous.get(k)){const [x,y]=k.split(',').map(Number);route.push({x,y});}return route.reverse();
  }
  for(const [x,y] of neighbors(p.x,p.y)){const n={x,y},k=key(n);if(!world.blocked.has(k)&&!previous.has(k)){previous.set(k,key(p));queue.push(n);}}
 }
 return null;
}
export function exposureOnPath(world,path,beasts,ledger){
 return beasts.find(b=>!ledger['battle:'+encounterKey(world.seed,b.instanceId)]&&path.some(p=>canDetect(world,b,{x:(p.x+.5)*TILE,y:(p.y+.5)*TILE},{weather:worldWeather(world.seed)})))||null;
}
export function walkQA(ctx,path){
 if(!path)return false;
 const steps=path.length-1;ctx.field.tiles+=steps;
 for(let left=steps*2;left>0&&ctx.env.character.survival.alive;left-=60)ctx.act({type:'passTime',minutes:Math.min(60,left)});
 return ctx.env.character.survival.alive;
}
// Food can itself complete the cooldown. Re-read before advancing time.
export function waitForRouteQA(ctx,regionId,food){
 const remaining=()=>routeRenewRemaining(ctx.env.worlds.routes?.[regionId],clockPosition(ctx.env.worlds.clock));
 while(ctx.env.character.survival.alive&&remaining()>0){
  food();if(!ctx.env.character.survival.alive)break;
  const left=remaining();if(left<=0)break;
  if(left>=480&&ctx.env.character.survival.rest<75)ctx.act({type:'sleep',hours:8});
  else ctx.act({type:'passTime',minutes:Math.min(60,left)});
 }
}
export function fightQA(ctx,c,world,beast,{tactic='physical',retreat=true,regionalPilot=false,usePoison=false}={}){
 const key=encounterKey(world.seed,beast.instanceId),rng=battleRng(key+':round'),actions=[];
 let b=newBattle(beast,toCombatProfile(ctx.env,c,{regionalPilot}),key);const potions=b.potions;
 for(let turn=0;turn<100&&b.status==='active';turn++){
  const poison=usePoison&&!b.alchemyCoating&&poisonFactor(b.enemyId)>0&&b.preparations.find(p=>p.family==='veneno'&&p.effects.every(e=>e.id==='dano_saude'));
  const action=b.playerHp<b.playerMaxHp*.4&&b.potions>0?'potion':retreat&&b.playerHp<b.playerMaxHp*.2?'flee':poison?'prepared:'+poison.id:usePoison&&b.alchemyCoating?'attack':tactic==='tactical'&&b.charged?'defend':tactic==='tactical'&&b.playerMp>=3&&b.learned.includes('mag-raio-de-gelo')?'spell:mag-raio-de-gelo':'attack';
  actions.push(action);
  const next=stepBattle(b,action,rng);if(next.error)throw Error(next.error);b=next.state;ctx.battles.turns++;
 }
 if(b.status==='active'){actions.push('flee');b=stepBattle(b,'flee',rng).state;}
 const t=ctx.act({type:b.status==='won'?'victory':'escape',battle:b,actions});
 if(t.applied){ctx.battles[b.status]++;ctx.battles.potions+=potions-b.potions;if(usePoison)ctx.battles.prepared=(ctx.battles.prepared||0)+actions.filter(x=>x.startsWith('prepared:')).length;}
 return {status:b.status,items:t.result.items||{}};
}
export function maintainQA(ctx,c){
 const worn=ctx.env.character.gear.instances.filter(x=>Object.values(ctx.env.character.gear.active).includes(x.id)&&x.condition<=75);
 if(!worn.length)return false;
 // One workshop travel day, not a free repair in Portomonte.
 if(ctx.env.character.city!=='thargrid')ctx.act({type:'selectRegion',regionId:'thargrid',seed:'thargrid-c28-maintenance'});
 for(const x of worn){
  if(!ctx.env.character.survival.alive)break;
  const q=gearServiceQuote(ctx.env.character,c,x.id,'repairGear');
  if(q?.allowed){const before=ctx.env.character.gold;ctx.act({type:'repairGear',id:x.id});ctx.field.repairs++;ctx.field.repairGold+=before-ctx.env.character.gold;}
 }
 if(ctx.env.character.survival.alive)ctx.act({type:'selectRegion',regionId:'murin',seed:'murin-c28-return'});
 return true;
}
