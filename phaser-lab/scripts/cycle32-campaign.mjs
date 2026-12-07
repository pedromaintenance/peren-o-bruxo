import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,maxClassicHp,maxClassicMp,weaponStats} from '../src/progress.js';
import {REGIONS,buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {clockPosition} from '../src/carcaca-time.js';
import {activeGear} from '../src/equipment-condition.js';
import {materialProfile} from '../src/materials.js';
import {encounterKey} from '../src/combat.js';
import {shortestWalk,walkQA,fightQA,waitForRouteQA} from './expedition-risk.mjs';
import {routeRenewRemaining} from '../src/ecology.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const ration='ger-racoes-de-viagem';
const kits={rust:['eq-adaga-de-ferrugem','eq-peitoral-de-ferrugem'],silver:['eq-adaga-de-prata','eq-peitoral-de-prata'],mithral:['eq-adaga-de-mitral','eq-peitoral-de-mitral']};
const rows=[];
for(const regionalPilot of [false,true,'calibrated'])for(const region of REGIONS)for(const kit of Object.keys(kits))for(const tactic of ['physical','tactical'])for(let sample=0;sample<4;sample++){
 const s=newClassicState();[s.equip.weapon,s.equip.armor]=kits[kit];
 // Comparative fixture only: equipped items gifted, same starting level and purse.
 let e=stageFromClassic(s,c),start=clockPosition(e.worlds.clock),minHp=1,days=[],stopped=null;
 const field={tiles:0},battles={won:0,lost:0,fled:0,potions:0,turns:0};
 const ctx={field,battles,get env(){return e},act(cmd){
  const before=JSON.stringify(e),t=applyTransaction(e,cmd,c,{verifyBattles:true,regionalPilot});assert.equal(JSON.stringify(e),before);
  if(t.applied)e=t.next;
  minHp=Math.min(minHp,e.character.hp/maxClassicHp(e.character,c));
  return t;
 }};
 const initialStats=weaponStats(e.character,c);
 if(region.id==='murin')ctx.act({type:'selectSeed',seed:'murin-c32-'+sample+'-1'});
 const food=()=>{if(e.character.survival.alive&&e.character.survival.hunger<=65&&e.character.bag[ration])ctx.act({type:'eat'});};
 for(let day=1;day<=3&&!stopped;day++){
  const prior=e.worlds.routes?.[region.id],renew=Boolean(prior)&&routeRenewRemaining(prior,clockPosition(e.worlds.clock))===0;
  ctx.act({type:'selectRegion',regionId:region.id,seed:region.id+'-c32-'+sample+'-'+day,renew});
  if(!e.character.survival.alive){stopped='physiology';break;}
  const w=buildExpedition(e.worlds.activeSeed),beasts=spawnRegionalCreatures(w);let pos=w.entry;
  const before={...battles},pvStart=e.character.hp,pmStart=e.character.mp;
  for(const b of beasts){
   if(!e.character.survival.alive){stopped='physiology';break;}
   if(e.ledger['battle:'+encounterKey(w.seed,b.instanceId)])continue;
   food();if(!e.character.survival.alive||!walkQA(ctx,shortestWalk(w,pos,b.spawn))){stopped='path-or-physiology';break;}
   pos=b.spawn;
   const result=fightQA(ctx,c,w,b,{tactic,retreat:true,regionalPilot});
   if(result.status!=='won'){stopped=result.status;break;}
  }
  if(!stopped&&e.character.survival.alive&&!walkQA(ctx,shortestWalk(w,pos,w.exit)))stopped='return';
  days.push({day,pvStart,pmStart,pvEnd:e.character.hp,pmEnd:e.character.mp,wins:battles.won-before.won,potions:battles.potions-before.potions,level:e.character.level,weapon:activeGear(e.character,'weapon')?.condition,armor:activeGear(e.character,'armor')?.condition});
  if(!e.character.survival.alive)stopped='physiology';
  // Real elapsed recovery only. No free refill or repair between battles.
  if(day<3&&!stopped){waitForRouteQA(ctx,region.id,food);if(!e.character.survival.alive)stopped='physiology';}
  e=validatePhaserBackup(JSON.stringify(e),c);
 }
 rows.push({curve:regionalPilot==='calibrated'?'calibrated':regionalPilot?'pilot':'baseline',region:region.id,danger:region.danger,kit,tactic,sample,initialStats,days,finalWeaponCondition:activeGear(e.character,'weapon')?.condition,finalArmorCondition:activeGear(e.character,'armor')?.condition,stopped,alive:e.character.survival.alive,elapsedMinutes:clockPosition(e.worlds.clock)-start,minHp,finalHp:e.character.hp,finalMp:e.character.mp,finalLevel:e.character.level,gold:e.character.gold,tiles:field.tiles,...battles});
}
const summary=[];
for(const curve of ['baseline','pilot','calibrated'])for(const r of REGIONS)for(const kit of Object.keys(kits))for(const tactic of ['physical','tactical']){
 const a=rows.filter(x=>x.curve===curve&&x.region===r.id&&x.kit===kit&&x.tactic===tactic);
 summary.push({curve,region:r.id,danger:r.danger,kit,tactic,n:a.length,completed:a.filter(x=>!x.stopped&&x.days.length===3).length,won:a.reduce((n,x)=>n+x.won,0),lost:a.reduce((n,x)=>n+x.lost,0),fled:a.reduce((n,x)=>n+x.fled,0),potions:a.reduce((n,x)=>n+x.potions,0),meanMinHp:Math.round(a.reduce((n,x)=>n+x.minHp,0)/a.length*100),meanWeaponCondition:Math.round(a.reduce((n,x)=>n+x.finalWeaponCondition,0)/a.length),meanArmorCondition:Math.round(a.reduce((n,x)=>n+x.finalArmorCondition,0)/a.length),meanLevel:Math.round(a.reduce((n,x)=>n+x.finalLevel,0)/a.length*10)/10});
}
assert.equal(rows.length,720);
for(const x of rows.filter(x=>x.curve==='baseline'&&x.danger===1)){
 const other=rows.find(y=>y.curve==='pilot'&&y.region===x.region&&y.kit===x.kit&&y.tactic===x.tactic&&y.sample===x.sample);
 assert.deepEqual({...x,curve:'pilot'},other,'danger 1 must remain identical');
 const calibrated=rows.find(y=>y.curve==='calibrated'&&y.region===x.region&&y.kit===x.kit&&y.tactic===x.tactic&&y.sample===x.sample);
 assert.deepEqual({...x,curve:'calibrated'},calibrated,'calibrated danger 1 must remain identical');
}
const equipment=Object.fromEntries(Object.entries(kits).map(([kit,ids])=>[kit,ids.map(id=>({id,value:c.itensById[id].valor,attack:c.itensById[id].ataque,defense:c.itensById[id].defesa,material:materialProfile(id)}))]));
const report={equipment,scope:'720 paired independent campaigns of up to three routes; baseline versus original pilot versus intermediate calibration; level 1 and starting gold, gifted comparison gear, default three potions and four rations, no replenishment purchases or repair, real route cooldown and sleep, strict battle replay, shortest walk with 2 QA minutes/tile, targets all spawned enemies without simulating pursuit. Retreat at low HP; defeat is rescue, not necessarily death. Same seeds across kits. Not a prediction of human play or evidence of acquisition affordability.',summary,rows};
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});
writeFileSync(new URL('../qa/cycle35-campaign.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify({campaigns:rows.length,equipment,summary}));
