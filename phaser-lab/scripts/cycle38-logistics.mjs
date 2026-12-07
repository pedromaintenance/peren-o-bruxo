import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,skillLevel,marketQuote,salePrice,craftable,maxClassicHp,maxClassicMp} from '../src/progress.js';
import {buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {clockPosition} from '../src/carcaca-time.js';
import {routeRenewRemaining} from '../src/ecology.js';
import {encounterKey} from '../src/combat.js';
import {shortestWalk,walkQA,fightQA,exposureOnPath} from './expedition-risk.mjs';
import {professionalOffers,professionalStatus} from '../src/professional-orders.js';
import {buyerDirectory} from '../src/economy.js';
import {urbanOffers} from '../src/urban-services.js';
import {gearServiceQuote,activeGear} from '../src/equipment-condition.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const ration='ger-racoes-de-viagem',restorative='ger-pocao-restauradora',pair=['ing-blue-mountain-flower','ing-butterfly-wing'];
const matched=process.env.PEREN_MATCHED_LOGISTICS==='1';
const known=/indisponível|insuficiente|estoque|demanda|não negocia|não possui|faltam|requer|já realizada|não precisa|saciedade completa|24 horas|quantidade/i;
function journey(regionalPilot,policy,sample){
 const init=newClassicState();let e=stageFromClassic(init,c),start=clockPosition(e.worlds.clock),income=0,expense=0;
 const logistics={sold:0,gold:0,retained:0,inventoryReference:0};
 const field={tiles:0},battles={won:0,lost:0,fled:0,potions:0,turns:0},counts={},blocked={},milestones={},snapshots=[],regions={};
 const now=()=>clockPosition(e.worlds.clock),alive=()=>e.character.survival.alive,dayNow=()=>Math.floor((now()-start)/1440)+1;
 const mark=(id)=>{milestones[id]??={day:dayNow(),gold:e.character.gold,level:e.character.level};};
 function act(cmd,optional=false){
  const before=JSON.stringify(e),g=e.character.gold,time=now();let t;
  try{t=applyTransaction(e,cmd,c,{verifyBattles:true,regionalPilot});}catch(err){assert.equal(JSON.stringify(e),before);if(!optional||!known.test(err.message))throw err;const k=cmd.type+': '+err.message;blocked[k]=(blocked[k]||0)+1;return null;}
  assert.equal(JSON.stringify(e),before);
  if(t.applied){e=t.next;const d=e.character.gold-g;income+=Math.max(0,d);expense+=Math.max(0,-d);assert.ok(now()>=time);assert.ok(e.character.gold>=0);counts[cmd.type]=(counts[cmd.type]||0)+1;}
  return t;
 }
 const ctx={get env(){return e},act,battles,field};
 function buy(id,n=1,reserve=20){
  if(!alive()||n<=0)return false;
  try{const q=marketQuote(e,c,{type:'buy',id,quantity:n});if(e.character.gold-q.gold<reserve)return false;}
  catch(err){if(!known.test(err.message))throw err;const k='quote '+id+': '+err.message;blocked[k]=(blocked[k]||0)+1;return false;}
  return Boolean(act({type:'buy',id,quantity:n},true)?.applied);
 }
 function food(){
  if(!alive()||e.character.survival.hunger>65)return;
  if(!e.character.bag[ration])buy(ration,1,0);
  if(e.character.bag[ration])act({type:'eat'});
 }
 function travel(id,renew=false){
  if(!alive())return false;
  const prior=e.worlds.routes?.[id];
  const t=act({type:'selectRegion',regionId:id,seed:id+'-c36-'+sample+'-'+dayNow(),renew:renew&&!!prior&&routeRenewRemaining(prior,now())===0});
  if(alive())mark('visit-'+id);
  return !!t&&alive();
 }
 function repair(){
  for(const slot of ['weapon','armor']){
   if(!alive())return;
   const x=activeGear(e.character,slot);if(!x||x.condition>80)continue;
   const q=gearServiceQuote(e.character,c,x.id,'repairGear');
   if(q?.allowed&&e.character.gold>=q.gold+20){act({type:'repairGear',id:x.id});mark('first-repair');}
  }
 }
 function forge(){
  if(!['thargrid','garganta'].includes(e.character.city)||!alive())return;
  repair();
  const q=urbanOffers(e,c,{maxHp:maxClassicHp(e.character,c),maxMp:maxClassicMp(e.character)}).find(x=>x.id==='train-forja');
  if(skillLevel(e.character.skills.forja)<48&&q?.allowed&&e.character.gold>=q.gold+100){act({type:'urbanService',id:q.id});mark('first-training');}
  for(const kind of ['repair','upgrade']){
   if(!alive()||e.character.professional.active)break;
   const offer=professionalOffers(e,c).find(x=>x.kind===kind&&x.allowed);
   if(!offer)continue;
   if(!e.character.bag['mat-ferro-bruto'])buy('mat-ferro-bruto',1,20);
   if(!e.character.bag['mat-ferro-bruto'])continue;
   act({type:'acceptProfessional',id:offer.id});const active=professionalStatus(e,c);
   if(active?.allowed){const t=act({type:'deliverProfessional',id:active.id});if(t.result.completed)mark('first-commission');}
  }
  if(!alive())return;
  const material=e.character.city==='garganta'?'mitral':'prata',target=material==='mitral'?48:24;
  if(skillLevel(e.character.skills.forja)<target)return;
  for(const part of ['adaga','peitoral']){
   const r=c.receitasById['rec-'+part+'-de-'+material],slot=part==='adaga'?'weapon':'armor';
   if(milestones[material+'-'+part])continue;
   for(const i of r.ingredientes){const missing=i.quantidade-(e.character.bag[i.item]||0);if(missing>0)buy(i.item,material==='mitral'?Math.min(2,missing):missing,80);}
   if(alive()&&craftable(e.character,r,c)){act({type:'craft',id:r.id});if(alive()){act({type:'equip',id:r.resultado,context:'exploration'});mark(material+'-'+part);}}
  }
 }
 function liquidate(loot=null,firstOnly=false){
  const reserve=new Set([...pair,ration,restorative,'ger-pocao-de-foco','mat-agua-purificada','mat-minerio-de-prata','mat-minerio-de-mitral','mat-couro-curtido','mat-ferro-bruto','mat-carvao-de-forja','mat-tinta-runica','mat-cristal-de-alma-menor',...Object.values(e.character.equip)]);
  for(const [id,n] of Object.entries(loot||e.character.bag)){
   if(!alive())break;if(reserve.has(id)||!['ingrediente','material'].includes(c.itensById[id]?.categoria))continue;
   let left=Math.min(n,e.character.bag[id]||0);
   let buyers=buyerDirectory(e,c,id).filter(x=>x.local&&x.available>0);
   if(firstOnly){const first=c.cidadesById[e.character.city].mercadores.find(m=>buyers.some(b=>b.merchantId===m.id));buyers=buyers.filter(b=>b.merchantId===first?.id);}
   for(const b of buyers){
    if(!alive()||left<=0)break;const quantity=Math.min(left,b.available,99);
    const t=act({type:'sell',id,quantity,merchantId:b.merchantId},true);
    if(t?.applied){left-=quantity;logistics.sold+=quantity;logistics.gold+=t.result.gold;}
   }
  }
 }
 function prepare(){
  if(!alive()||!c.cidadesById[e.character.city].estacoes.includes('alquimia'))return;
  if(e.character.bag[restorative]<2||!e.character.bag[restorative])buy(restorative,Math.max(0,2-(e.character.bag[restorative]||0)),25);
  if(policy==='plain'||e.character.alchemy.preparations.some(p=>p.family==='pocao'&&p.effects.every(x=>x.id==='restaurar_saude')))return;
  for(const id of pair)if(!e.character.bag[id])buy(id,1,30);
  if(pair.every(id=>e.character.bag[id])&&alive()){
   const t=act({type:'brewPair',ingredients:pair});if(t.result.valid)mark('first-brew');
  }
 }
 function heal(){
  if(!alive()||e.character.hp>maxClassicHp(e.character,c)*.75)return;
  const p=policy!=='plain'&&e.character.alchemy.preparations.find(p=>p.family==='pocao'&&p.effects.every(x=>x.id==='restaurar_saude'));
  if(p){act({type:'usePreparation',id:p.id,context:'exploration'});mark('first-preparation-use');}
 }
 function expedition(id){
  if(!travel(id,true))return;
  const w=buildExpedition(e.worlds.activeSeed),beasts=spawnRegionalCreatures(w),r=regions[id]??={routes:0,wins:0,fled:0,lost:0,returned:0,lootSold:0};
  r.routes++;const before={...battles},loot={},add=(item,n)=>{loot[item]=(loot[item]||0)+n;};
  let pos=w.entry,abort=false,engaged=0;
  const targets=w.nodes.filter(n=>!e.ledger['collect:'+encounterKey(w.seed,n.id)]).slice(0,3);
  const encounter=(beast)=>{
   if(!beast||engaged>=2)return true;
   heal();if(!alive())return false;
   engaged++;
   const t=fightQA(ctx,c,w,beast,{tactic:'tactical',regionalPilot});
   for(const [item,n] of Object.entries(t.items))add(item,n);
   if(t.status==='won'){mark('first-victory');return alive();}
   mark('first-retreat-or-loss');return false;
  };
  for(const n of targets){
   food();if(!alive())break;
   const path=shortestWalk(w,pos,n);if(!walkQA(ctx,path)){abort=true;break;}pos=n;
   const beast=exposureOnPath(w,path,beasts,e.ledger);
   if(!encounter(beast)){abort=true;break;}
   const t=act({type:'collect',seed:w.seed,nodeId:n.id,world:w});if(t.applied){add(t.result.item,t.result.quantity);mark('first-collection');}
  }
  // One deliberate encounter if there was no contact; cap at two per outing.
  if(!abort&&alive()&&engaged===0){
   const beast=beasts.find(b=>!e.ledger['battle:'+encounterKey(w.seed,b.instanceId)]);
   if(beast){const path=shortestWalk(w,pos,beast.spawn);if(walkQA(ctx,path)){pos=beast.spawn;abort=!encounter(beast);}else abort=true;}
  }
  r.wins+=battles.won-before.won;r.fled+=battles.fled-before.fled;r.lost+=battles.lost-before.lost;
  // Sell only after walking to exit; after defeat the engine models rescue.
  if(alive()&&walkQA(ctx,shortestWalk(w,pos,w.exit))){
   r.returned++;
   if(matched){liquidate(policy==='logistics'?null:loot,policy==='first');}
   else if(policy==='logistics'){liquidate();}
   else for(const [item,n] of Object.entries(loot)){
    if(!alive())break;
    // Keep alchemical inputs and smithing materials for the integrated progression.
    if(pair.includes(item)||['mat-minerio-de-prata','mat-couro-curtido','mat-ferro-bruto'].includes(item))continue;
    const count=Math.min(n,e.character.bag[item]||0);if(!count)continue;
    const t=act({type:'sell',id:item,quantity:count},true);if(t?.applied)r.lootSold+=t.result.gold;
   }
  }
  if(abort)mark('first-aborted-route');
 }
 act({type:'selectSeed',seed:'murin-c36-'+sample+'-first'});
 for(let day=1;day<=(matched?30:90)&&alive();day++){
  const deadline=start+day*1440;food();if(!alive())break;
  // Scheduled opportunities, not forced unlocks: weaker characters keep training.
  let region=day<=7?'murin':day<=49?(day%7===0?'murin':'thargrid'):skillLevel(e.character.skills.forja)>=48?'garganta':(day%7===0?'murin':'thargrid');
  if(milestones['mitral-adaga']&&milestones['mitral-peitoral'])region=day%7===0?'murin':'drakport';
  if(region==='boca-abismo'&&(e.character.level<5||e.character.hp<maxClassicHp(e.character,c)*.7||e.character.gold<40))region='drakport';
  if(region==='drakport'&&e.character.level<3)region='thargrid';
  if(['thargrid','garganta'].includes(region)){
   if(e.character.city!==region)travel(region);
   if(policy==='logistics'&&alive())liquidate();
   forge();
  }else{
   const city=region==='murin'?'portomonte':region;
   if(e.character.city!==city)travel(region);
   if(policy==='logistics'&&alive())liquidate();
   repair();prepare();
  }
  food();
  if(alive()&&now()+180<deadline)expedition(region);
  food();if(alive()&&now()+480<=deadline)act({type:'sleep',hours:8});
  while(alive()&&now()<deadline){food();if(alive()&&now()<deadline)act({type:'passTime',minutes:Math.min(60,deadline-now())});}
  if(day%7===0){const restored=validatePhaserBackup(JSON.stringify(e),c);assert.deepEqual(restored.character.bag,e.character.bag);assert.deepEqual(restored.character.gear,e.character.gear);assert.deepEqual(restored.ledger,e.ledger);e=restored;}
  if([7,15,30,45,60,90].includes(day)||!alive())snapshots.push({day,alive:alive(),gold:e.character.gold,level:e.character.level,forge:skillLevel(e.character.skills.forja),alchemy:skillLevel(e.character.skills.alquimia),hp:e.character.hp,mp:e.character.mp,contracts:e.character.contractCount,equip:{...e.character.equip},weaponCondition:activeGear(e.character,'weapon')?.condition,armorCondition:activeGear(e.character,'armor')?.condition,income,expense});
 }
 assert.equal(e.character.gold,init.gold+income-expense);
 const stock=Object.entries(e.character.bag).filter(([id])=>['ingrediente','material'].includes(c.itensById[id]?.categoria));
 logistics.retained=stock.reduce((n,[,q])=>n+q,0);
 logistics.inventoryReference=stock.reduce((n,[id,q])=>n+q*salePrice(e.character,c.itensById[id],c.cidadesById[e.character.city]),0);
 return {curve:regionalPilot?'calibrated':'baseline',policy,sample,alive:alive(),deathCause:e.character.survival.causeOfDeath,elapsedMinutes:now()-start,gold:e.character.gold,level:e.character.level,forge:skillLevel(e.character.skills.forja),alchemy:skillLevel(e.character.skills.alquimia),equip:e.character.equip,milestones,snapshots,regions,counts,blocked,field,battles,income,expense,logistics};
}
const rows=[];
const policies=matched?['first','fresh','logistics']:['prepared','logistics'];
for(const policy of policies)for(let sample=0;sample<3;sample++)rows.push(journey('calibrated',policy,sample));
assert.equal(rows.length,policies.length*3);
const summary=policies.map(policy=>{
 const a=rows.filter(x=>x.policy===policy),mean=k=>Math.round(a.reduce((n,x)=>n+x[k],0)/a.length*10)/10;
 return {policy,n:a.length,survived:a.filter(x=>x.alive).length,meanGold:mean('gold'),meanForge:mean('forge'),mithralWeapon:a.filter(x=>x.milestones['mitral-adaga']).length,mithralArmor:a.filter(x=>x.milestones['mitral-peitoral']).length,saleRejections:a.reduce((n,x)=>n+(x.blocked['sell: Este mercador não negocia esse tipo de item.']||0),0),liquidationGold:a.reduce((n,x)=>n+x.logistics.gold,0),meanRetained:a.reduce((n,x)=>n+x.logistics.retained,0)/a.length,meanInventoryReference:a.reduce((n,x)=>n+x.logistics.inventoryReference,0)/a.length};
});
const report={scope:matched?'Nine paired 30-day journeys: identical material reserves, same route/seed policy, first available eligible buyer for fresh loot vs all eligible buyers for fresh loot vs liquidation of accumulated stock on arrival and return. Same paid progression; nominal inventory reference is not liquid wealth. Differences in commerce XP, time and demand are downstream consequences; not identical realized routes.':'Six paired 90-day nominal journeys from default save, calibrated curve, same route policy and seeds, control sells only fresh loot, logistics liquidates accumulated ingredients/materials at eligible merchants in visited towns, excluding reserves, using actual daily demand. Training and commissions in Thargrid to forge 48, periodic Portomonte restock/liquidation, Garganta purchases up to two mithral ores per recipe attempt under current stock, fabrication and equip. No granted materials, skill, gear or gold. Not optimized or proof of universal affordability. Record unsuccessful progress, costs, retained stock and cash reconciliation.',summary,rows};
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});writeFileSync(new URL(matched?'../qa/cycle39-matched-logistics.json':'../qa/cycle38-logistics.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify({logistics:summary,rows:rows.map(({policy,sample,alive,gold,forge,milestones,logistics,blocked})=>({policy,sample,alive,gold,forge,milestones,logistics,blocked}))}));
