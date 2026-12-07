import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,skillLevel,craftable,purchasePrice,validatePhaserBackup} from '../src/progress.js';
import {REGIONS,buildExpedition} from '../src/regions.js';
import {merchantStockIds,stockCapacity} from '../src/economy.js';
import {clockPosition} from '../src/carcaca-time.js';
import {professionalOffers,professionalStatus} from '../src/professional-orders.js';
import {urbanOffers} from '../src/urban-services.js';
import {BATTLE_MONSTERS} from '../src/combat.js';
import {ALCHEMY_NODES,ALCHEMY_LOOT} from '../src/alchemy-sources.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const sources=id=>({id,markets:c.cidades.flatMap(city=>city.mercadores.filter(m=>merchantStockIds(city,m,c).includes(id)).map(m=>({city:city.id,merchant:m.id,capacity:stockCapacity(c.itensById[id]),quote:purchasePrice(newClassicState(),c.itensById[id],city)}))),regionalNodes:REGIONS.filter(r=>r.resources.some(x=>x.id===id)||(ALCHEMY_NODES[r.id]||[]).some(x=>x[0]===id)).map(r=>r.id),additionalDrops:Object.keys(ALCHEMY_LOOT).filter(k=>ALCHEMY_LOOT[k].includes(id)),battleDrops:Object.entries(BATTLE_MONSTERS).filter(([,m])=>m.drop===id).map(([id])=>id)});
const ids=['ing-white-cap','ing-honeycomb','ing-deathbell','ing-imp-stool','ing-mudcrab-chitin','ing-river-betty','ing-hanging-moss','ing-bear-claws','mat-agua-purificada','mat-minerio-de-prata','mat-minerio-de-mitral','mat-couro-curtido'];
const sourcing=ids.map(sources);
const rows=[];
for(const material of ['prata','mitral']){
 const s=newClassicState();let e=stageFromClassic(s,c),start=clockPosition(e.worlds.clock),blocked={},income=0,expense=0,training=0,crafted=[],checkpoints=[];
 const now=()=>clockPosition(e.worlds.clock);
 function act(cmd,optional=false){
  const before=JSON.stringify(e),gold=e.character.gold;let t;
  try{t=applyTransaction(e,cmd,c,{verifyBattles:true});}catch(err){assert.equal(JSON.stringify(e),before);if(!optional)throw err;blocked[cmd.type+': '+err.message]=(blocked[cmd.type+': '+err.message]||0)+1;return null;}
  if(t.applied)e=t.next;
  const delta=e.character.gold-gold;income+=Math.max(0,delta);expense+=Math.max(0,-delta);
  assert.ok(e.character.gold>=0);return t;
 }
 const alive=()=>e.character.survival.alive;
 const food=()=>{if(!alive()||e.character.survival.hunger>65)return;if(!e.character.bag['ger-racoes-de-viagem'])act({type:'buy',id:'ger-racoes-de-viagem'},true);if(e.character.bag['ger-racoes-de-viagem'])act({type:'eat'});};
 const target=material==='prata'?24:48,region=material==='prata'?'thargrid':'garganta';
 act({type:'selectRegion',regionId:'thargrid',seed:'thargrid-c35-procurement'});
 for(let day=1;day<=90&&alive();day++){
  const deadline=start+day*1440;food();
  if(alive()&&e.character.city==='thargrid'){
   // Earn through existing commissions, then train only with subsistence reserve.
   for(const kind of ['repair','upgrade']){
    if(!alive()||e.character.professional.active)break;
    const q=professionalOffers(e,c).find(x=>x.kind===kind&&x.allowed);if(!q)continue;
    if(!e.character.bag['mat-ferro-bruto'])act({type:'buy',id:'mat-ferro-bruto'},true);
    if(e.character.bag['mat-ferro-bruto']){act({type:'acceptProfessional',id:q.id});const active=professionalStatus(e,c);if(active?.allowed)act({type:'deliverProfessional',id:active.id});}
   }
   const q=urbanOffers(e,c,{maxHp:999,maxMp:999}).find(x=>x.id==='train-forja');
   if(alive()&&skillLevel(e.character.skills.forja)<target&&q?.allowed&&e.character.gold>=q.gold+30){if(act({type:'urbanService',id:q.id},true))training++;}
  }
  if(alive()&&skillLevel(e.character.skills.forja)>=target&&crafted.length<2){
   if(e.character.city!==region)act({type:'selectRegion',regionId:region,seed:region+'-c35-procurement'});
   for(const model of ['adaga','peitoral']){
    if(!alive())break;const id='rec-'+model+'-de-'+material;if(crafted.includes(id))continue;
    const r=c.receitasById[id];
    for(const i of r.ingredientes){
     if(!alive())break;const missing=i.quantidade-(e.character.bag[i.item]||0);
     if(missing>0&&e.character.gold>=purchasePrice(e.character,c.itensById[i.item],c.cidadesById[e.character.city])*missing+30)act({type:'buy',id:i.item,quantity:missing},true);
    }
    if(alive()&&craftable(e.character,r,c)){act({type:'craft',id});if(alive()){act({type:'equip',id:r.resultado,context:'exploration'});crafted.push(id);}}
   }
   // Return to the commission market to keep earning if kit is unfinished.
   if(alive()&&e.character.city!=='thargrid')act({type:'selectRegion',regionId:'thargrid',seed:'thargrid-c35-procurement'});
  }
  food();if(alive()&&now()+480<=deadline)act({type:'sleep',hours:8});
  while(alive()&&now()<deadline){food();if(alive()&&now()<deadline)act({type:'passTime',minutes:Math.min(60,deadline-now())});}
  if(day%7===0)e=validatePhaserBackup(JSON.stringify(e),c);
  if([7,30,90].includes(day)||!alive()||crafted.length===2){checkpoints.push({day,alive:alive(),gold:e.character.gold,forge:skillLevel(e.character.skills.forja),contracts:e.character.contractCount,training,crafted:[...crafted],income,expense});}
  if(crafted.length===2)break;
 }
 assert.equal(e.character.gold,s.gold+income-expense);
 rows.push({material,target,checkpoints,blocked,finished:crafted.length===2,equip:e.character.equip});
}
// Buy the ingredients available at the starting market; missing inputs remain explicit.
const local=[];
for(const pair of [['ing-white-cap','ing-honeycomb'],['ing-deathbell','ing-imp-stool'],['ing-mudcrab-chitin','ing-river-betty'],['ing-hanging-moss','ing-bear-claws']]){
 let e=stageFromClassic(newClassicState(),c);const initial=e.character.gold,missing=[],purchased=[];
 for(const id of pair){if(e.character.bag[id])continue;try{const t=applyTransaction(e,{type:'buy',id},c);e=t.next;purchased.push({id,gold:t.result.gold});}catch(err){missing.push({id,reason:err.message});}}
 let prepared=false;if(!missing.length){const t=applyTransaction(e,{type:'brewPair',ingredients:pair},c);e=t.next;prepared=t.result.valid;}
 local.push({pair,purchased,missing,prepared,goldSpent:initial-e.character.gold});
}
const report={scope:'Fixed 90-day apprentice policy, starting purse 180 and initial skills, earned commission income, paid training, actual market transactions and crafting, no gifted equipment. Stops after kit acquired or death. Reserve 30 coins; not optimized. Local preparation buys missing inputs from Portomonte only; no claimed procurement from untested field sources. Node/drops audit not exhaustive; actual sales and purchase prices may vary.',sourcing,rows,local};
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});writeFileSync(new URL('../qa/cycle35-procurement.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
