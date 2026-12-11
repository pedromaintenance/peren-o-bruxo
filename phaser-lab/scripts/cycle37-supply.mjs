import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,skillLevel,marketQuote,maxClassicHp,maxClassicMp} from '../src/progress.js';
import {buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {clockPosition} from '../src/carcaca-time.js';
import {routeRenewRemaining} from '../src/ecology.js';
import {encounterKey,poisonFactor} from '../src/combat.js';
import {shortestWalk,walkQA,fightQA,exposureOnPath} from './expedition-risk.mjs';
import {urbanOffers} from '../src/urban-services.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const ration='ger-racoes-de-viagem',restorative='ger-pocao-restauradora';
const recipes={
 balm:{ingredients:['ing-mudcrab-chitin','ing-river-betty'],family:'balsamo',slot:'weapon'},
 poison:{ingredients:['ing-deathbell','ing-imp-stool'],family:'veneno'},
 elixir:{ingredients:['ing-hanging-moss','ing-bear-claws'],family:'elixir'}
};
const keep=new Set([...Object.values(recipes).flatMap(x=>x.ingredients),'mat-agua-purificada']);
const targetRegion={murin:['ing-imp-stool','ing-hanging-moss'], 'costa-sul':['ing-river-betty','ing-mudcrab-chitin'],caatinga:['ing-deathbell'],ironwood:['ing-hanging-moss']};
function run(sample){
 const s=newClassicState();let e=stageFromClassic(s,c),start=clockPosition(e.worlds.clock),income=0,expense=0;
 const field={tiles:0},battles={won:0,lost:0,fled:0,potions:0,turns:0,prepared:0},acquired=[],made={},used={},blocked={},visits={},checkpoints=[];
 const now=()=>clockPosition(e.worlds.clock),alive=()=>e.character.survival.alive,day=()=>Math.floor((now()-start)/1440)+1;
 const known=/indisponível|insuficiente|estoque|demanda|não negocia|faltam|requer|já realizada|não precisa|saciedade completa|quantidade/i;
 function act(cmd,optional=false){
  const before=JSON.stringify(e),g=e.character.gold;let t;
  try{t=applyTransaction(e,cmd,c,{verifyBattles:true,regionalPilot:'calibrated'});}catch(err){assert.equal(JSON.stringify(e),before);if(!optional||!known.test(err.message))throw err;const k=cmd.type+': '+err.message;blocked[k]=(blocked[k]||0)+1;return null;}
  assert.equal(JSON.stringify(e),before);
  if(t.applied){e=t.next;const d=e.character.gold-g;income+=Math.max(0,d);expense+=Math.max(0,-d);}
  return t;
 }
 const ctx={get env(){return e},act,field,battles};
 function buy(id,n=1,reserve=25){
  if(!alive()||n<=0)return false;
  try{if(e.character.gold-marketQuote(e,c,{type:'buy',id,quantity:n}).gold<reserve)return false;}catch(err){if(!known.test(err.message))throw err;const k='quote '+id+': '+err.message;blocked[k]=(blocked[k]||0)+1;return false;}
  return Boolean(act({type:'buy',id,quantity:n},true)?.applied);
 }
 function food(){if(!alive()||e.character.survival.hunger>65)return;if(!e.character.bag[ration])buy(ration,1,0);if(e.character.bag[ration])act({type:'eat'});}
 function travel(region,renew=false){
  const prior=e.worlds.routes?.[region];if(!alive())return false;
  act({type:'selectRegion',regionId:region,seed:region+'-c37-'+sample+'-'+day(),renew:renew&&!!prior&&routeRenewRemaining(prior,now())===0});visits[region]=(visits[region]||0)+1;return alive();
 }
 function prepare(){
  if(!alive()||e.character.city!=='portomonte')return;
  if((e.character.bag[restorative]||0)<3)buy(restorative,3-(e.character.bag[restorative]||0));
  const train=urbanOffers(e,c,{maxHp:maxClassicHp(e.character,c),maxMp:maxClassicMp(e.character)}).find(x=>x.id==='train-alquimia');
  if(skillLevel(e.character.skills.alquimia)<20&&train?.allowed&&e.character.gold>=train.gold+40)act({type:'urbanService',id:train.id});
  for(const [name,p] of Object.entries(recipes)){
   if(!alive()||made[name]||!p.ingredients.every(id=>e.character.bag[id]>0))continue;
   if(name!=='poison'&&skillLevel(e.character.skills.alquimia)<20)continue;
   if(name!=='poison'&&!e.character.bag['mat-agua-purificada']&&!buy('mat-agua-purificada'))continue;
   const t=act({type:'brewPair',ingredients:p.ingredients});assert.ok(t.result.valid);
   const id=t.result.preparation.id;
   if(name!=='poison')act({type:'refinePreparation',id,context:'city',family:p.family});
   made[name]={day:day(),id,ingredients:p.ingredients};
   if(name==='elixir'){act({type:'usePreparation',id,context:'exploration'});used[name]={day:day()};}
  }
 }
 function outing(region){
  if(!travel(region,true))return;
  const w=buildExpedition(e.worlds.activeSeed),beasts=spawnRegionalCreatures(w),loot={};let pos=w.entry,contacts=0,abort=false;
  const add=(id,n)=>loot[id]=(loot[id]||0)+n;
  function battle(beast){
   if(!beast||contacts>=2)return true;
   if(made.balm&&!used.balm&&e.character.alchemy.preparations.some(p=>p.id===made.balm.id)&&!e.character.alchemy.field.balms.weapon){
    act({type:'usePreparation',id:made.balm.id,context:'exploration',slot:'weapon'});used.balm={day:day(),region};
   }
   if(!alive())return false;contacts++;
   const before=battles.prepared;
   const r=fightQA(ctx,c,w,beast,{tactic:'tactical',regionalPilot:'calibrated',usePoison:true});
   if(battles.prepared>before&&!used.poison)used.poison={day:day(),region,enemy:beast.type};
   if(r.status==='won')for(const [id,n] of Object.entries(r.items)){add(id,n);if(keep.has(id))acquired.push({day:day(),region,id,n,source:'drop',enemy:beast.type});}
   return r.status==='won'&&alive();
  }
  const needs=new Set((targetRegion[region]||[]).filter(id=>!e.character.bag[id]));
  const available=w.nodes.filter(n=>!e.ledger['collect:'+encounterKey(w.seed,n.id)]);
  const targets=[...available.filter(n=>needs.has(n.itemId)),...available.filter(n=>!needs.has(n.itemId))].slice(0,4);
  for(const n of targets){
   food();if(!alive())break;const path=shortestWalk(w,pos,n);if(!walkQA(ctx,path)){abort=true;break;}pos=n;
   if(!battle(exposureOnPath(w,path,beasts,e.ledger))){abort=true;break;}
   const t=act({type:'collect',seed:w.seed,nodeId:n.id,world:w});if(t.applied){add(t.result.item,t.result.quantity);if(keep.has(t.result.item))acquired.push({day:day(),region,id:t.result.item,n:t.result.quantity,source:'node'});}
  }
  if(!abort&&alive()&&contacts<2&&region==='ironwood'&&!e.character.bag['ing-bear-claws']){
   const b=beasts.find(x=>x.type==='mob-urso-coruja'&&!e.ledger['battle:'+encounterKey(w.seed,x.instanceId)]);
   if(b&&walkQA(ctx,shortestWalk(w,pos,b.spawn))){pos=b.spawn;abort=!battle(b);}
  }
  if(alive()&&walkQA(ctx,shortestWalk(w,pos,w.exit)))for(const [id,n] of Object.entries(loot)){
   if(!alive())break;if(keep.has(id))continue;
   const amount=Math.min(n,e.character.bag[id]||0);if(amount)act({type:'sell',id,quantity:amount},true);
  }
 }
 act({type:'selectSeed',seed:'murin-c37-'+sample+'-first'});
 for(let d=1;d<=30&&alive();d++){
  const end=start+d*1440;food();if(!alive())break;
  // Earn and train at home, then coastal gathering, Caatinga and Ironwood.
  // Return to the alchemy station between excursions rather than gift ingredients.
  const region=d<=8?'murin':d<=12?'costa-sul':d<=16?'caatinga':d<=20?'ironwood':'murin';
  if(region==='murin'||region==='costa-sul'){
   if(e.character.city!=='portomonte')travel('murin');
   prepare();
  }else if(e.character.city==='portomonte')prepare();
  if(alive()&&now()+180<end)outing(region);
  food();if(alive()&&now()+480<=end)act({type:'sleep',hours:8});
  while(alive()&&now()<end){food();if(alive()&&now()<end)act({type:'passTime',minutes:Math.min(60,end-now())});}
  if(d%7===0){const reload=validatePhaserBackup(JSON.stringify(e),c);assert.deepEqual(reload.character.alchemy,e.character.alchemy);e=reload;}
  if([7,15,30].includes(d)||!alive())checkpoints.push({day:d,alive:alive(),gold:e.character.gold,level:e.character.level,alchemy:skillLevel(e.character.skills.alquimia),made:Object.keys(made),used:Object.keys(used)});
 }
 assert.equal(e.character.gold,s.gold+income-expense);
 return {sample,alive:alive(),gold:e.character.gold,level:e.character.level,alchemy:skillLevel(e.character.skills.alquimia),acquired,made,used,missing:Object.fromEntries(Object.entries(recipes).filter(([k])=>!made[k]).map(([k,p])=>[k,p.ingredients.filter(id=>!e.character.bag[id])])),blocked,visits,checkpoints,income,expense,field,battles};
}
const rows=[0,1,2].map(run);
const report={scope:'Three 30-day calibrated journeys from original state, targeted collection and owl-bear hunting, two encounters max, actual stock/paid training/refinement, no granted materials. Fixed route schedule, no optimal strategy or guarantee of all ingredients; unsuccessful acquisition is a result. Poison policy uses physical strike after coating. Not human playtest.',rows};
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});writeFileSync(new URL('../qa/cycle37-supply.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify({supply:rows.map(({sample,alive,gold,level,alchemy,made,used,missing,visits,checkpoints,battles,blocked})=>({sample,alive,gold,level,alchemy,made,used,missing,visits,checkpoints,battles,blocked}))}));
