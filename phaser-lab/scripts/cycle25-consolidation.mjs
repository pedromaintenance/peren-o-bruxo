// C25: deterministic economy stress test through the actual transaction engine.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,purchasePrice,salePrice,validatePhaserBackup,skillLevel,toCombatProfile} from '../src/progress.js';
import {merchantStockIds,merchantAccepts} from '../src/economy.js';
import {clockPosition} from '../src/carcaca-time.js';
import {professionalOffers,professionalStatus,ARTISAN_ORDERS} from '../src/professional-orders.js';
import {buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {newBattle,stepBattle,battleRng,encounterKey} from '../src/combat.js';
import {shortestWalk,exposureOnPath,walkQA,fightQA,maintainQA} from './expedition-risk.mjs';
import {routeRenewRemaining} from '../src/ecology.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const DAY=1440, horizons=[7,30,90], ration='ger-racoes-de-viagem';
const knownRejection=/24 horas|coleta exige|ouro insuficiente|estoque|demanda|indisponível|faltam|ingredientes insuficientes|requer|quantidade|prazo|requisitos|patrocinador|não negocia|não está|não pode|morto|morreu|limite|rota estará/i;
function simulate(name,city,work,trained=false){
 const init=newClassicState();init.city=city;
 if(trained)init.skills.forja=300; // explicit experienced fixture, not a normal progression claim
 let e=stageFromClassic(init,c),start=clockPosition(e.worlds.clock);
 const totals={income:0,expense:0,actions:0,food:0,sleepMinutes:0,field:{tiles:0,repairs:0,repairGold:0,exposures:0},battles:{won:0,lost:0,fled:0,potions:0,turns:0},blocked:{},byType:{}},snapshots=[];
 const now=()=>clockPosition(e.worlds.clock);
 function act(command,optional=false){
  const before=JSON.stringify(e),oldGold=e.character.gold,oldTime=now();
  let t;
  try{t=applyTransaction(e,command,c);}catch(err){
   assert.equal(JSON.stringify(e),before,'rejected transaction mutated input');
   if(!optional||!knownRejection.test(String(err.message)))throw err;
   const key=command.type+': '+err.message;totals.blocked[key]=(totals.blocked[key]||0)+1;return null;
  }
  assert.equal(JSON.stringify(e),before,'transaction mutated input');
  if(!t.applied)return t;
  e=t.next;const delta=e.character.gold-oldGold,elapsed=now()-oldTime;
  assert.ok(Number.isSafeInteger(e.character.gold)&&e.character.gold>=0);
  assert.ok(elapsed>=0);
  for(const n of Object.values(e.character.bag))assert.ok(Number.isSafeInteger(n)&&n>0);
  totals.income+=Math.max(0,delta);totals.expense+=Math.max(0,-delta);
  totals.actions++;const row=totals.byType[command.type]??={count:0,netGold:0,minutes:0};
  row.count++;row.netGold+=delta;row.minutes+=elapsed;
  if(command.type==='eat')totals.food++;
  if(command.type==='sleep')totals.sleepMinutes+=elapsed;
  return t;
 }
 function eatIfNeeded(){
  if(!e.character.survival.alive||e.character.survival.hunger>65)return;
  if(!e.character.bag[ration])act({type:'buy',id:ration},true);
  if(e.character.bag[ration])act({type:'eat'},true);
 }
 const ctx={act,get env(){return e},now,eatIfNeeded,battles:totals.battles,field:totals.field};
 function snapshot(day){
  const s=e.character;
  const markedInventory=Object.entries(s.bag).reduce((sum,[id,n])=>sum+n*salePrice(s,c.itensById[id],c.cidadesById[s.city]),0);
  assert.equal(s.gold,init.gold+totals.income-totals.expense);
  return {day,elapsedMinutes:now()-start,alive:s.survival.alive,cause:s.survival.causeOfDeath,gold:s.gold,netGold:s.gold-init.gold,inventoryReferenceValue:markedInventory,hunger:s.survival.hunger,rest:s.survival.rest,hp:s.hp,skills:Object.fromEntries(Object.entries(s.skills).map(([k,v])=>[k,skillLevel(v)])),contracts:s.contractCount,crafted:s.crafted,saveBytes:Buffer.byteLength(JSON.stringify(e)),...JSON.parse(JSON.stringify(totals))};
 }
 for(let day=1;day<=90;day++){
  const target=start+day*DAY;
  if(e.character.survival.alive){
   eatIfNeeded();if(e.character.survival.alive)work(ctx,day);eatIfNeeded();
   if(e.character.survival.alive&&now()+480<=target)act({type:'sleep',hours:8});
   while(now()<target&&e.character.survival.alive){
    eatIfNeeded();
    if(now()<target&&e.character.survival.alive)act({type:'passTime',minutes:Math.min(60,target-now())});
   }
   // Round-trip every simulated week; validate essential persistent state.
   if(day%7===0){
    const restored=validatePhaserBackup(JSON.stringify(e),c);
    for(const field of ['gold','bag','skills','professional','survival'])assert.deepEqual(restored.character[field],e.character[field],field);
    for(const field of ['clock','market','routes'])assert.deepEqual(restored.worlds[field],e.worlds[field],field);
    assert.deepEqual(restored.ledger,e.ledger);e=restored;
   }
  }
  if(horizons.includes(day))snapshots.push(snapshot(day));
 }
 return {name,initialCity:city,experiencedFixture:trained,initialGold:init.gold,snapshots};
}
const smithWork=(ctx)=>{
  if(skillLevel(ctx.env.character.skills.forja)<10){ctx.act({type:'urbanService',id:'train-forja'},true);}
  for(const kind of ['repair','upgrade']){
   if(!ctx.env.character.survival.alive||ctx.env.character.professional.active)break;
   const q=professionalOffers(ctx.env,c).find(x=>x.kind===kind&&x.allowed);if(!q)continue;
   if(!ctx.env.character.bag['mat-ferro-bruto'])ctx.act({type:'buy',id:'mat-ferro-bruto'},true);
   if(!ctx.env.character.bag['mat-ferro-bruto'])continue;
   ctx.act({type:'acceptProfessional',id:q.id});
   const active=professionalStatus(ctx.env,c);
   if(active?.allowed)ctx.act({type:'deliverProfessional',id:active.id});
  }
 };
function artisanWork(kind){
 const p=ARTISAN_ORDERS[kind],r=c.receitasById[p.recipe];
 return ctx=>{
  if(skillLevel(ctx.env.character.skills[r.pericia])<r.nivel){
   ctx.act({type:'urbanService',id:'train-'+r.pericia},true);return;
  }
  let offer=professionalOffers(ctx.env,c).find(x=>x.kind===kind&&x.allowed);
  if(!offer)return;
  for(const i of r.ingredientes){
   const missing=i.quantidade*p.batches-(ctx.env.character.bag[i.item]||0);
   if(missing>0&&!ctx.act({type:'buy',id:i.item,quantity:missing},true))return;
  }
  offer=professionalOffers(ctx.env,c).find(x=>x.kind===kind&&x.allowed);
  if(!offer||!ctx.env.character.survival.alive)return;
  ctx.act({type:'acceptProfessional',id:offer.id});
  for(let i=0;i<p.batches&&ctx.env.character.survival.alive;i++)ctx.act({type:'craft',id:r.id});
  const q=professionalStatus(ctx.env,c);
  if(ctx.env.character.survival.alive&&q?.allowed)ctx.act({type:'deliverProfessional',id:q.id});
 };
}
const scenarios=[
 simulate('subsistencia-sem-renda','portomonte',()=>{}),
 ...Object.entries(ARTISAN_ORDERS).map(([kind,p])=>simulate('artesao-'+kind,p.city,artisanWork(kind))),
 simulate('alquimista-urbano','portomonte',(ctx)=>{
  for(const id of ['ing-blue-mountain-flower','ing-butterfly-wing'])if(!ctx.env.character.bag[id])ctx.act({type:'buy',id},true);
  const t=ctx.act({type:'brewPair',ingredients:['ing-blue-mountain-flower','ing-butterfly-wing']},true);
  if(t?.result.valid)ctx.act({type:'sellPreparation',id:t.result.preparation.id},true);
 }),
 simulate('ferreiro-encomendas','thargrid',smithWork,true),
 simulate('ferreiro-aprendiz','thargrid',smithWork),
 simulate('coletor-murin','portomonte',(ctx,day)=>{
  const prior=ctx.env.worlds.routes?.murin;
  const renew=Boolean(prior)&&routeRenewRemaining(prior,ctx.now())===0;
  const t=ctx.act({type:'selectRegion',regionId:'murin',seed:'murin-c25-'+day,renew},true);
  if(!t)return;
  const world=buildExpedition(ctx.env.worlds.activeSeed);
  const city=c.cidadesById[ctx.env.character.city];
  const nodes=world.nodes.filter(n=>city.mercadores.some(m=>merchantAccepts(m,c.itensById[n.itemId]))).slice(0,4);
  for(const n of nodes){
   if(!ctx.env.character.survival.alive)break;
   const got=ctx.act({type:'collect',seed:world.seed,nodeId:n.id,world});
   if(got.applied&&ctx.env.character.survival.alive)ctx.act({type:'sell',id:n.itemId,quantity:n.count},true);
  }
 }),
 simulate('cacador-murin','portomonte',(ctx,day)=>{
  const prior=ctx.env.worlds.routes?.murin;
  const renew=Boolean(prior)&&routeRenewRemaining(prior,ctx.now())===0;
  if(!ctx.act({type:'selectRegion',regionId:'murin',seed:'murin-c26-hunt-'+day,renew},true))return;
  const world=buildExpedition(ctx.env.worlds.activeSeed);
  const beast=spawnRegionalCreatures(world).find(b=>!ctx.env.ledger['battle:'+encounterKey(world.seed,b.instanceId)]);
  if(!beast||!ctx.env.character.survival.alive)return;
  const key=encounterKey(world.seed,beast.instanceId),rng=battleRng(key);
  let b=newBattle(beast,toCombatProfile(ctx.env,c),key);const startPotions=b.potions;
  for(let turn=0;turn<100&&b.status==='active';turn++){
   const action=b.playerHp<b.playerMaxHp*.4&&b.potions>0?'potion':b.playerHp<b.playerMaxHp*.2?'flee':'attack';
   const step=stepBattle(b,action,rng);assert.ok(!step.error,step.error);b=step.state;ctx.battles.turns++;
  }
  if(b.status==='active')b=stepBattle(b,'flee',rng).state;
  const t=ctx.act({type:b.status==='won'?'victory':'escape',battle:b});
  if(t.applied){ctx.battles[b.status]++;ctx.battles.potions+=startPotions-b.potions;}
  if(ctx.env.character.survival.alive&&b.status==='won')for(const [id,quantity] of Object.entries(t.result.items||{}))ctx.act({type:'sell',id,quantity},true);
  if(ctx.env.character.survival.alive&&!(ctx.env.character.bag['ger-pocao-restauradora']>0))ctx.act({type:'buy',id:'ger-pocao-restauradora'},true);
 }),
 simulate('coletor-murin-com-risco','portomonte',(ctx,day)=>{
  if(maintainQA(ctx,c))return;
  const prior=ctx.env.worlds.routes?.murin;
  const renew=Boolean(prior)&&routeRenewRemaining(prior,ctx.now())===0;
  if(!ctx.act({type:'selectRegion',regionId:'murin',seed:'murin-c25-'+day,renew},true))return;
  const world=buildExpedition(ctx.env.worlds.activeSeed),beasts=spawnRegionalCreatures(world),city=c.cidadesById[ctx.env.character.city];
  const nodes=world.nodes.filter(n=>city.mercadores.some(m=>merchantAccepts(m,c.itensById[n.itemId]))).slice(0,4);
  let pos=world.entry,encounters=0,abort=false;
  for(const n of nodes){
   if(!ctx.env.character.survival.alive||abort)break;
   const path=shortestWalk(world,pos,n);if(!walkQA(ctx,path))break;pos=n;
   const threat=exposureOnPath(world,path,beasts,ctx.env.ledger);
   if(threat&&encounters<2){encounters++;ctx.field.exposures++;const b=fightQA(ctx,c,world,threat);if(b.status!=='won'||!ctx.env.character.survival.alive){abort=true;break;}}
   const t=ctx.act({type:'collect',seed:world.seed,nodeId:n.id,world});
   if(t.applied&&ctx.env.character.survival.alive)ctx.act({type:'sell',id:n.itemId,quantity:n.count},true);
  }
  if(ctx.env.character.survival.alive)walkQA(ctx,shortestWalk(world,pos,world.exit));
  if(ctx.env.character.survival.alive&&!(ctx.env.character.bag['ger-pocao-restauradora']>0))ctx.act({type:'buy',id:'ger-pocao-restauradora'},true);
 }),
 simulate('cacador-murin-com-manutencao','portomonte',(ctx,day)=>{
  if(maintainQA(ctx,c))return;
  const prior=ctx.env.worlds.routes?.murin;
  const renew=Boolean(prior)&&routeRenewRemaining(prior,ctx.now())===0;
  if(!ctx.act({type:'selectRegion',regionId:'murin',seed:'murin-c26-hunt-'+day,renew},true))return;
  const world=buildExpedition(ctx.env.worlds.activeSeed),beast=spawnRegionalCreatures(world).find(b=>!ctx.env.ledger['battle:'+encounterKey(world.seed,b.instanceId)]);
  if(!beast||!ctx.env.character.survival.alive)return;
  if(!walkQA(ctx,shortestWalk(world,world.entry,beast.spawn)))return;
  const t=fightQA(ctx,c,world,beast);
  if(ctx.env.character.survival.alive)walkQA(ctx,shortestWalk(world,beast.spawn,world.exit));
  if(ctx.env.character.survival.alive&&t.status==='won')for(const [id,quantity] of Object.entries(t.items))ctx.act({type:'sell',id,quantity},true);
  if(ctx.env.character.survival.alive&&!(ctx.env.character.bag['ger-pocao-restauradora']>0))ctx.act({type:'buy',id:'ger-pocao-restauradora'},true);
 }),
 simulate('comerciante-prata','thargrid',(ctx)=>{
  const id='mat-minerio-de-prata';
  if(ctx.env.character.city==='thargrid'){
   const reserve=12,price=purchasePrice(ctx.env.character,c.itensById[id],c.cidadesById.thargrid);
   const quantity=Math.min(5,Math.floor((ctx.env.character.gold-reserve)/price));
   if(quantity<1)return;
   const t=ctx.act({type:'buy',id,quantity},true);if(!t)return;
   ctx.act({type:'selectRegion',regionId:'garganta',seed:'garganta-c25-comercio'},true);
  }
  if(ctx.env.character.city==='garganta'){
   if(ctx.env.character.bag[id])ctx.act({type:'sell',id,quantity:ctx.env.character.bag[id]},true);
   ctx.act({type:'selectRegion',regionId:'thargrid',seed:'thargrid-c25-comercio'},true);
  }
 })
];
const resale=[];
for(const commerce of [9,2500]){
 const s=newClassicState();s.skills.comercio=commerce;
 for(const city of c.cidades)for(const id of new Set(city.mercadores.flatMap(m=>merchantStockIds(city,m,c)))){
  const item=c.itensById[id],buy=purchasePrice(s,item,city),sell=salePrice(s,item,city);
  if(sell>=buy)resale.push({city:city.id,id,commerceLevel:skillLevel(commerce),buy,sell});
 }
}
// Diagnose remaining trust-boundary issues without changing legacy save semantics.
const probes=[];
function probe(name,fn){try{probes.push({name,accepted:true,result:fn()});}catch(err){probes.push({name,accepted:false,reason:String(err.message)});}}
const baseline=stageFromClassic(newClassicState(),c);
probe('collect supplied fabricated node',()=>{
 const seed=baseline.worlds.activeSeed;
 const world={seed,nodes:[{id:'c25-fake-node',itemId:'mat-agua-purificada',count:99,x:1,y:1,sprite:'herb'}]};
 const t=applyTransaction(baseline,{type:'collect',seed,nodeId:'c25-fake-node',world},c);
 return {applied:t.applied,quantity:t.result.quantity};
});
probe('legacy selectSeed bypasses renewal cooldown',()=>{
 const a=applyTransaction(baseline,{type:'selectSeed',seed:'murin-c25-probe-a'},c).next;
 const b=applyTransaction(a,{type:'selectSeed',seed:'murin-c25-probe-b'},c).next;
 return {changed:a.worlds.activeSeed!==b.worlds.activeSeed,elapsed:clockPosition(b.worlds.clock)-clockPosition(a.worlds.clock)};
});
const professions={};
for(const r of c.receitas){
 const p=professions[r.pericia]??={recipes:0,withStation:0,zeroOrMissingInputs:0,missingCatalogInputs:0,stations:new Set()};
 p.recipes++;
 const cities=c.cidades.filter(city=>city.estacoes.includes(r.estacao));
 if(cities.length)p.withStation++;
 for(const city of cities)p.stations.add(city.id);
 if(!r.ingredientes?.length||r.ingredientes.some(i=>!Number.isSafeInteger(i.quantidade)||i.quantidade<=0))p.zeroOrMissingInputs++;
 if(r.ingredientes?.some(i=>!c.itensById[i.item]))p.missingCatalogInputs++;
}
for(const p of Object.values(professions))p.stations=[...p.stations].sort();
const report={professions,probes,scope:'Actual engine transactions; fixed policies, not optimal play. 7/30/90 elapsed calendar days unless death or action overshoot. Original collection excludes walking and combat; risk variant uses shortest walk, 2 QA minutes per tile, static detection and at most two encounters, aborts on retreat, and pays repair at <=75% condition; hunter uses deterministic real battle turns, sells drops and buys one restorative when empty, without walking or equipment replacement; all policies exclude human input; inventory value is a reference, not liquid wealth. Trained smith begins with 300 forge XP. Other scenarios use default skill and gold, with stated starting city. Four artisan policies train from default skills, acquire materials before accepting weekly orders and produce exact batches. No canonical data changes.',scenarios,nonnegativeSameCityResale:resale};
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});
writeFileSync(new URL('../qa/cycle29-artisans.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify({scenarios:scenarios.map(s=>({name:s.name,snapshots:s.snapshots.map(({day,alive,gold,netGold,elapsedMinutes,food,contracts,saveBytes,blocked,battles,income,expense,field})=>({day,alive,gold,netGold,elapsedMinutes,food,contracts,saveBytes,blocked,battles,income,expense,field}))})),nonnegativeSameCityResale:resale.length,professions,probes}));
assert.equal(resale.length,0,'Nonnegative resale spread');
assert.ok(probes.every(p=>!p.accepted),'Trust-boundary probe accepted');
// A dead baseline without income is intended; experimental professions must remain solvent.
for(const name of ['alquimista-urbano','ferreiro-encomendas','ferreiro-aprendiz','comerciante-prata',...Object.keys(ARTISAN_ORDERS).map(k=>'artesao-'+k)]){
 const last=scenarios.find(x=>x.name===name).snapshots.at(-1);
 assert.ok(last.alive&&last.gold>0,name+' failed 90-day solvency gate');
 if(name.startsWith('artesao-'))assert.ok(last.contracts>=10,name+' failed professional activity gate');
}
