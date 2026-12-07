/**
 * M1d -- shared, Phaser-independent, transaction-based RPG state adapter.
 * Nenhum save clássico é lido ou migrado. Saves Phaser usam chave própria.
 * All mutations return new immutable snapshots and commit through a single gate.
 */
import {BATTLE_MONSTERS,encounterKey} from './combat.js';
import {resolveAlchemyPair,nextStudyEffect,discoverShared,effectFamily,resolveAlchemyMix,discoverMix,mixtureFamily,validateAdvancedPreparation} from './alchemy.js';
import {reconcileTrackedBattle,applyExplorationPreparation} from './prepared-use.js';
import {mobilityProjection} from './exploration-mobility.js';
import {copyResistances} from './typed-damage.js';
import {initializeArmor,validateArmor,balmTarget,beginBalm,moveArmor,reconcileArmorStock,armorView,projectArmor,armorBonus,clearArmorProjection} from './armor-treatments.js';
import {assertBackupText,compactBackup,storagePayload,backupBudget} from './save-budget.js';
import {productionForecast,confirmedProductionStep} from './production-planning.js';
import {WAREHOUSE_MINUTES,warehouseBalances,previewWarehouse,warehouseReplay,warehouseView,loadReport} from './material-logistics.js';
import {RECTIFICATION_MODEL,RECTIFIED_PROVENANCE,RECTIFICATION_MINUTES,previewRectification,validateRectificationHistory} from './alchemy-rectification.js';
import {beginEvolution,previewEvolution,evolutionRecords,permanentRows,vampireState} from './alchemy-evolution.js';
import {beginModifier,modifierSchedules,activeModifiers,modifierBonus,projectedCharacter,setModifierProjection,clearModifierProjection} from './alchemy-modifiers.js';
import {beginRegeneration,regenerationSchedules,activeRegeneration,advanceRegeneration} from './alchemy-regeneration.js';
import {buildPotency} from './alchemy-potency.js';
import {validatePreparationList,initializeRegistry,validateRegistry,mintPreparationId,registerPreparation,settlePreparation} from './preparation-identity.js';
import {REGION_BY_ID,regionFromSeed} from './regions.js';
import {resourceAction,routeRenewRemaining} from './ecology.js';
import {normalizeMarket,chooseMerchant,merchantDay,stockAvailable,demandAvailable,preparationValue} from './economy.js';
import {EPOCH_EC,newWorldClock,normalizeWorldClock,advanceWorldClock,erisianDate,WORLD_HISTORY,initialWorldFlags,clockPosition,daysInEC} from './carcaca-time.js';
import {newSurvival,normalizeSurvival,advanceSurvival,eatMeal,canAct,survivalSummary} from './survival.js';
// The GitHub Pages M1h-F playtest runs in the same origin as the classic game.
// Use a private staging key and disable classic-save import for that BUILD only.
// import.meta.env is provided by Vite; Node tests use the stable defaults.
export const M1HF_PREVIEW=import.meta.env?.VITE_PEREN_M1HF_PREVIEW!=='0';
export const CLASSIC_KEY='peren_carcaca_save_v1';
// Pré-alfa: esta feature usa chave nova, sem migrar, sobrescrever ou apagar saves anteriores.
export const PHASER_KEY=M1HF_PREVIEW?'peren_phaser_save_m1hf_worlds_prealpha_v2':'peren_phaser_save_worlds_prealpha_v2';
export const PHASER_SCHEMA=2;
const MAX_GOLD=1e10, MAX_COUNT=1000000;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const integer=(value,a=0,b=MAX_COUNT)=>Number.isSafeInteger(value)?clamp(value,a,b):a;
const jsonCopy=v=>JSON.parse(JSON.stringify(v));
const safeRecord=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
export const skillLevel=points=>Math.min(100,1+Math.floor(Math.sqrt(Math.max(0,Number(points)||0)*4)));
export function buildCatalogs(data){
 const cat={...data};
 for(const key of ['itens','receitas','magias','monstros','cidades']){
  if(!Array.isArray(data[key])||!data[key].length)throw Error('Catálogo ausente: '+key);
  cat[key+'ById']=Object.fromEntries(data[key].map(x=>[x.id,x]));
 }
 if(data.curadoria_ingredientes?.itens)cat.curadoria_ingredientes=data.curadoria_ingredientes;
 for(const monster of Object.keys(BATTLE_MONSTERS))if(!cat.monstrosById[monster])throw Error('Monstro inexistente: '+monster);
 for(const [id,enemy] of Object.entries(BATTLE_MONSTERS)){
  const raw=cat.monstrosById[id];
  for(const [local,remote] of [['hp','hp'],['attack','ataque'],['defense','defesa'],['xp','xp'],['gold','ouro']])
   if(enemy[local]!==raw[remote])throw Error(`Atributo do monstro ${id} divergente (${local})`);
  if(!cat.itensById[enemy.drop])throw Error('Drop não encontrado: '+enemy.drop);
 }
 return cat;
}
export function newClassicState(){
 return {version:1,city:'portomonte',day:1,actions:3,level:1,exp:0,gold:180,hp:114,mp:68,fatigue:0,reputation:0,survival:newSurvival(),
  skills:{alquimia:20,forja:10,encantamento:0,curtume:0,escrita:6,joalheria:0,cozinha:12,combate:14,arcanismo:18,comercio:9,coleta:12},lastLevels:{},
  bag:{'ger-pocao-restauradora':3,'ger-pocao-de-foco':2,'ger-racoes-de-viagem':4,'ing-blue-mountain-flower':2,'ing-mudcrab-chitin':2,'ing-red-mountain-flower':2,'ing-butterfly-wing':2,'ing-white-cap':2,'mat-agua-purificada':4,'mat-ferro-bruto':3,'mat-carvao-de-forja':2,'mat-couro-curtido':2,'mat-cristal-de-alma-menor':1,'mat-tinta-runica':1},
  equip:{weapon:'eq-adaga-de-ferrugem',armor:'eq-peitoral-de-ferrugem',relic:null},learned:['mag-raio-de-fogo','mag-armadura-arcana','mag-raio-de-gelo','mag-misseis-magicos'],
  alchemy:{known:{},preparations:[],failed:0},
  completed:[],currentQuest:null,contractCount:0,battle:null,journal:['Dia 1 · Peren chega a Portomonte.'],achievements:[],flags:{},kills:0,sales:0,crafted:0};
}
export function normalizeClassic(raw,catalog){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1)throw Error('Save clássico incompatível (esperado version: 1).');
 if(!catalog.cidadesById[raw.city])throw Error('Cidade do save não existe no catálogo.');
 const original=jsonCopy(raw),base=newClassicState();
 const n={...base,...original};
 n.version=1;n.battle=null; // A classic battle cannot be safely resumed in the Phaser renderer.
 n.level=integer(n.level,1,200);n.exp=integer(n.exp,0,MAX_GOLD);n.gold=integer(n.gold,0,MAX_GOLD);
 n.hp=Number.isFinite(n.hp)?Math.round(clamp(n.hp,0,100000)):0;n.mp=integer(n.mp,0,100000);n.day=integer(n.day,1,100000);
 // Legacy 'actions' remains only for decoding old saves; no daily cap exists.
 n.actions=integer(n.actions,0,3);n.fatigue=integer(n.fatigue,0,100);
 n.survival=normalizeSurvival(raw.survival,n.fatigue);n.kills=integer(n.kills,0,MAX_COUNT);
 n.sales=integer(n.sales,0,MAX_COUNT);n.crafted=integer(n.crafted,0,MAX_COUNT);
 n.skills={...base.skills};for(const [key,value] of Object.entries(safeRecord(raw.skills)))if(key in n.skills)n.skills[key]=Number.isFinite(value)?clamp(value,0,500000):n.skills[key];
 n.lastLevels=safeRecord(n.lastLevels);
 n.bag={};for(const [id,count] of Object.entries(safeRecord(raw.bag)))if(catalog.itensById[id]&&Number.isSafeInteger(count)&&count>0&&count<=MAX_COUNT)n.bag[id]=count;
 n.learned=[...new Set((Array.isArray(raw.learned)?raw.learned:base.learned).filter(id=>catalog.magiasById[id]))];
 n.equip={...base.equip,...safeRecord(raw.equip)};
 for(const key of ['weapon','armor','relic'])if(n.equip[key]&&!catalog.itensById[n.equip[key]])n.equip[key]=null;
 n.journal=Array.isArray(n.journal)?n.journal.slice(0,90).map(x=>String(x).slice(0,250)):[];
 n.flags=safeRecord(n.flags);n.completed=Array.isArray(n.completed)?n.completed:[];
 // Save Phaser-only: discoverable knowledge remains private to the character.
 // The curator's ingredient definitions are never modified by player actions.
 const rawAlchemy=safeRecord(n.alchemy),rawKnown=safeRecord(rawAlchemy.known);
 const curated=catalog.curadoria_ingredientes?.itens||{};
 const known={};
 for(const [id,arr] of Object.entries(rawKnown)){
  if(!curated[id]||!Array.isArray(arr))continue;
  const accepted=new Set(curated[id].atributos.map(a=>a.id));
  const effects=[...new Set(arr.filter(a=>typeof a==='string'&&accepted.has(a)))].sort();
  if(effects.length)known[id]=effects;
 }
 n.alchemy={known,preparations:validatePreparationList(rawAlchemy.preparations===undefined?[]:rawAlchemy.preparations,catalog),
  failed:integer(rawAlchemy.failed,0,MAX_COUNT)};
 n.achievements=Array.isArray(n.achievements)?n.achievements:[];
 return n;
}
export const effectiveSkillLevel=(s,key)=>skillLevel(s.skills?.[key])+modifierBonus(s,key);
export function maxClassicHp(s,c){const relic=c.itensById[s.equip?.relic];return 100+s.level*14+Math.floor(skillLevel(s.skills?.combate)*.8)+((relic?.nome||'').toUpperCase().includes('SAÚDE')?15:0)+modifierBonus(s,'maxHp')}
export function maxClassicMp(s){return 58+s.level*10+Math.floor(skillLevel(s.skills?.arcanismo)*.5)+modifierBonus(s,'maxMp')}
export function weaponStats(s,c){const w=c.itensById[s.equip?.weapon],a=c.itensById[s.equip?.armor],r=c.itensById[s.equip?.relic];return {
 attack:10+s.level*2+Math.floor(skillLevel(s.skills?.combate)*.3)+(w?.ataque||0)+((r?.nivel||0)*2)+modifierBonus(s,'attack'),
 defense:3+Math.floor(s.level/2)+(a?.defesa||0)+(r?.nivel||0)+((r?.nome||'').toUpperCase().includes('PROTEÇÃO')?3:0)+Math.max(modifierBonus(s,'defense'),armorBonus(s,'defense'))
}}
// Preserve the classic three-slot contract until the body equipment design is approved.
export function equipmentSlot(item){return ({arma:'weapon',armadura:'armor',escudo:'armor',reliquia:'relic',acessorio:'relic'})[item?.categoria]||null}
export function equipmentPreview(s,c,id){
 const slot=equipmentSlot(c.itensById[id]);if(!slot)return null;
 const old=s.equip[slot]||null,changed={...s,equip:{...s.equip,[slot]:id}};
 const a=weaponStats(s,c),b=weaponStats(changed,c);
 const reason=!canAct(s.survival)||s.hp<=0?'Peren está morto.':old===id?'Modelo já equipado.':!(s.bag[id]>0)?'Item indisponível.':'';
 return {slot,old,allowed:!reason,reason,attack:b.attack-a.attack,defense:b.defense-a.defense,hp:maxClassicHp(changed,c)-maxClassicHp(s,c)};
}
export function consumablePreview(s,c,id){
 const item=c.itensById[id];if(!item)return null;
 let hp=0,mp=0,food=false;
 if(id==='ger-pocao-restauradora')hp=36;
 else if(id==='ger-pocao-de-foco')mp=34;
 else if(item.categoria==='comida'){
  food=true;
  // Catalogued meal healing only. Plain bread and rations restore satiety.
  if(item.efeito==='Restore Health'&&Number.isFinite(item.potencia))hp=Math.max(0,Math.floor(item.potencia));
 }else return null;
 const bio=normalizeSurvival(s.survival);
 const gains={hp:Math.max(0,Math.min(hp,maxClassicHp(s,c)-s.hp)),mp:Math.max(0,Math.min(mp,maxClassicMp(s)-s.mp)),hunger:food&&bio.physiology.diet==='food'?Math.min(40,100-bio.hunger):0};
 const reason=!bio.alive||s.hp<=0?'Peren está morto.':!(s.bag[id]>0)?'Item indisponível.':food&&bio.physiology.diet!=='food'?'Esta forma não se alimenta de comida comum.':gains.hp+gains.mp+gains.hunger<=0?'Nenhuma necessidade será recuperada.':'';
 return {type:food?'eat':'useItem',allowed:!reason,reason,...gains};
}
function newEnvelope(raw,c,origin='new'){
 return {schema:PHASER_SCHEMA,revision:0,origin,character:normalizeClassic(raw,c),ledger:{},worlds:{activeSeed:'murin-001',clock:newWorldClock(),historicalFlags:initialWorldFlags(),eventLog:[]},history:[]};
}
export function stageFromClassic(raw,c){return newEnvelope(raw,c,'classic-import');}
/** Validate imported v2 backup in-memory, without writing localStorage. */
export function validatePhaserBackup(text,catalogs){return checkEnvelope(JSON.parse(assertBackupText(text)),catalogs)}
function checkEnvelope(raw,c){
 if(!raw||raw.schema!==PHASER_SCHEMA||!Number.isSafeInteger(raw.revision)||raw.revision<0)throw Error('Arquivo Phaser incompatível.');
 if(!raw.ledger||typeof raw.ledger!=='object'||Array.isArray(raw.ledger))throw Error('Registro de transações inválido.');
 const world=safeRecord(raw.worlds),out={schema:PHASER_SCHEMA,revision:raw.revision,origin:raw.origin||'import',character:normalizeClassic(raw.character,c),ledger:{...raw.ledger},worlds:{...world},history:Array.isArray(raw.history)?raw.history.slice(-80):[]};
 // Non-destructive migration of pre-calendar Phaser saves: preserve the
 // elapsed legacy day count, never read or modify the classic edition.
 if(!world.clock){
   const daysPassed=Math.max(0,out.character.day-1);
   out.worlds.clock=advanceWorldClock(newWorldClock(),Math.min(daysPassed,100*366)*1440).clock;
 }else out.worlds.clock=normalizeWorldClock(world.clock);
 out.worlds.historicalFlags={...initialWorldFlags(),...safeRecord(world.historicalFlags)};
 out.worlds.eventLog=Array.isArray(world.eventLog)?world.eventLog.filter(e=>typeof e==='string').slice(-40):[];
 for(const event of WORLD_HISTORY)if(out.worlds.clock.year>=event.year){
  for(const flag of event.flags)out.worlds.historicalFlags[flag]=true;
  if(!out.worlds.eventLog.includes(event.id))out.worlds.eventLog.push(event.id);
 }
 out.worlds.eventLog=out.worlds.eventLog.slice(-40);
 const routes={};
 for(const [id,route] of Object.entries(safeRecord(world.routes)))if(REGION_BY_ID[id]&&typeof route?.seed==='string'&&route.seed.startsWith(id+'-')&&Number.isSafeInteger(route.createdAt)&&route.createdAt>=0)routes[id]={seed:route.seed,createdAt:route.createdAt};
 const active=out.worlds.activeSeed||'murin-001',id=regionFromSeed(active).id;
 if(!routes[id])routes[id]={seed:active,createdAt:clockPosition(out.worlds.clock)};
 out.worlds.routes=routes;
 out.worlds.market=normalizeMarket(world.market,c);
 const timeline=raw.preparationTimeline??0;
 if(!Number.isSafeInteger(timeline)||timeline<0)throw Error('Linha temporal de preparados inválida.');
 if(raw.preparationTimeline!==undefined)out.preparationTimeline=timeline;
 if(raw.preparationRegistry!==undefined)out.preparationRegistry=jsonCopy(validateRegistry(raw.preparationRegistry,out.character.alchemy.preparations,out.ledger,c));
 else initializeRegistry(out.character.alchemy.preparations,out.ledger);
 if(raw.armorRegistry!==undefined)out.armorRegistry=jsonCopy(raw.armorRegistry);
 regenerationSchedules(out);modifierSchedules(out);validateArmor(out,c);evolutionRecords(out);validateRectificationHistory(out,c);warehouseBalances(out,c);
 return out;
}
export function toCombatProfile(env,c){const s=projectArmor(projectedCharacter(env),env),stats=weaponStats(s,c),claims={};
 for(const [key,row] of Object.entries(env.ledger))if(key.startsWith('battle:'))claims[key.slice(7)]=row;
 const nature=vampireState(env).nature;
 return {version:1,...(nature!=='natural'?{nature}:{}),level:s.level,xp:s.exp,gold:s.gold,hp:Math.min(maxClassicHp(s,c),s.hp),mp:Math.min(maxClassicMp(s),s.mp),
  playerMaxHp:maxClassicHp(s,c),playerMaxMp:maxClassicMp(s),attack:stats.attack,defense:stats.defense,
  resistances:copyResistances({fire:Math.max(modifierBonus(s,'resist_fire'),armorBonus(s,'fire')),ice:modifierBonus(s,'resist_ice'),arcane:modifierBonus(s,'resist_arcane')}),
  potions:s.bag['ger-pocao-restauradora']||0,preparationTimeline:env.preparationTimeline??0,preparations:jsonCopy(s.alchemy.preparations),kills:s.kills,bag:{...s.bag},claims,learned:[...s.learned],encounters:0};
}
export function recoveredIds(env,seed,kind){const prefix=`${kind}:${encodeURIComponent(String(seed))}::`;return Object.keys(env.ledger).filter(k=>k.startsWith(prefix)).map(k=>decodeURIComponent(k.slice(prefix.length)));}
export function inventoryTotal(s){return Object.values(s.bag).reduce((n,c)=>n+c,0)}
function record(s,text){s.journal=[`Dia ${s.day} · ${text}`,...(s.journal||[])].slice(0,90)}
const COST_MINUTES=Object.freeze({collect:12,victory:8,escape:8,usePreparation:2,applyBalm:2,applyElixir:2,embraceVampirism:2,rectifyPreparation:RECTIFICATION_MINUTES,depositMaterial:WAREHOUSE_MINUTES,withdrawMaterial:WAREHOUSE_MINUTES,studyIngredient:90,brewPair:50,brewMix:50,craft:90,buy:8,sell:8,sellPreparation:8,selectSeed:0,selectRegion:180,eat:10,useItem:2,equip:2,unequip:2,sleep:480,passTime:0});
export function actionMinutes(type,command={}){
 if(type==='collect'){const node=command.world?.nodes?.find(n=>n.id===command.nodeId);return node?resourceAction(node,command.world).minutes:12;}
 if(type==='victory'||type==='escape')return Math.min(240,Math.max(8,(command.battle?.round||1)*2));
 if(type==='buy'||type==='sell')return 8+Math.max(0,(command.quantity||1)-1)*2;
 if(type==='craft')return Math.max(30,90+Math.floor((command.recipeLevel||0)*3));
 if(type==='selectRegion')return 120+(REGION_BY_ID[command.regionId]?.danger||1)*60;
 if(type==='sleep')return (command.hours||8)*60;
 if(type==='passTime')return command.minutes;
 return COST_MINUTES[type]??0;
}
function add(s,id,amount,c){if(!c.itensById[id]||!Number.isSafeInteger(amount)||amount===0)throw Error('Item inválido.');
 const v=(s.bag[id]||0)+amount;if(v<0||v>MAX_COUNT)throw Error('Quantidade indisponível.');
 if(v===0)delete s.bag[id];else s.bag[id]=v;
}
function levelUp(s,c,experience){
 s.exp+=experience;s.skills.combate+=Math.ceil(experience/2);let levels=0;
 while(s.level<200&&s.exp>=s.level*62&&levels<200){s.exp-=s.level*62;s.level++;levels++;
  s.hp=Math.min(maxClassicHp(s,c),s.hp+23);s.mp=Math.min(maxClassicMp(s),s.mp+15);
 }return levels;
}
export function purchasePrice(s,item,city){let k=1.15+(city.perigo*.04);
 if(item.zona===city.id)k*=item.categoria==='material'?.62:.78;if(item.nivel>city.perigo)k*=1.5;
 return Math.max(1,Math.ceil(item.valor*k*(1-Math.min(.18,skillLevel(s.skills.comercio)/800))))}
export function salePrice(s,item,city){const factor=item.zona===city.id?.48:item.zona&&item.categoria==='material'?.90:.72;return Math.max(1,Math.min(purchasePrice(s,item,city)-1,Math.floor(item.valor*factor*(1+Math.min(.35,skillLevel(s.skills.comercio)/260)))))}
/**
 * Price quote for a single atomic batch; reproduces N individual trades,
 * including commerce skill increments, without mutating the input state.
 * No vendor-specific stock is assumed by this game rule.
 */
export function tradeQuote(state,item,city,type,quantity=1){
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>99)throw Error('Quantidade inválida (1 a 99).');
 if(!item||!city||!['buy','sell'].includes(type))throw Error('Negociação inválida.');
 if(type==='sell'&&[state.equip?.weapon,state.equip?.armor,state.equip?.relic].includes(item.id))throw Error('Não é permitido vender um item equipado.');
 let gold=state.gold,owned=state.bag[item.id]||0,points=state.skills.comercio,total=0;
 for(let i=0;i<quantity;i++){
  const simulated={...state,skills:{...state.skills,comercio:points}};
  const price=type==='buy'?purchasePrice(simulated,item,city):salePrice(simulated,item,city);
  if(type==='buy'){
   if(gold<price)throw Error('Ouro insuficiente.');
   gold-=price;owned++;points+=2+Math.ceil(price/100);
  }else{
   if(owned<1)throw Error('Quantidade indisponível.');
   owned--;gold+=price;points+=4+Math.ceil(price/70);
  }
  if(gold>MAX_GOLD||owned>MAX_COUNT)throw Error('Limite de inventário ou ouro excedido.');
  total+=price;
 }
 return {type,item:item.id,quantity,gold:total,commercePoints:points};
}
/** The market quote is the same authoritative calculation used by UI and commit. */
export function marketQuote(env,c,command){
 const s=env.character,city=c.cidadesById[s.city],type=command.type;
 if(!canAct(s.survival))throw Error('Peren está morto.');
 if(type==='sellPreparation'){
  const prep=s.alchemy.preparations.find(x=>x.id===command.id);
  if(!prep)throw Error('Preparado indisponível.');
  if(command.quantity!==undefined&&command.quantity!==1)throw Error('Um preparado por negociação.');
  const merchant=(city.mercadores||[]).find(m=>m.perfil==='alquimia'&&(!command.merchantId||m.id===command.merchantId));
  if(!merchant)throw Error('Procure um alquimista para vender preparados.');
  const row=merchantDay(env,merchant.id);
  if(row.preparations>=8)throw Error('Demanda de preparados esgotada até amanhã.');
  const gold=preparationValue(prep,c);
  if(s.gold+gold>MAX_GOLD)throw Error('Limite de ouro excedido.');
  return {type,item:prep.id,quantity:1,gold,merchantId:merchant.id,commercePoints:s.skills.comercio+4+Math.ceil(gold/70)};
 }
 const item=c.itensById[command.id],quantity=command.quantity===undefined?1:command.quantity;
 const quote=tradeQuote(s,item,city,type,quantity);
 const merchant=chooseMerchant(city,c,item,type,command.merchantId);
 const available=type==='buy'?stockAvailable(env,merchant,item):demandAvailable(env,merchant,item);
 if(quantity>available)throw Error(type==='buy'?'Estoque insuficiente até a próxima reposição.':'Demanda diária deste mercador esgotada.');
 return {...quote,merchantId:merchant.id,available};
}
export function craftable(s,recipe,c){const city=c.cidadesById[s.city];return Boolean(recipe&&city?.estacoes?.includes(recipe.estacao)&&effectiveSkillLevel(s,recipe.pericia)>=recipe.nivel&&recipe.ingredientes.every(x=>(s.bag[x.item]||0)>=x.quantidade));}
const ledgerKey=(category,seed,id)=>`${category}:${encounterKey(seed,id)}`;
/** Returns {next,result,applied}; does not mutate the previous envelope. */
export function applyTransaction(env,command,c){
 const old=checkEnvelope(env,c),s=projectArmor(projectedCharacter(old),old);
 const type=command?.type;
 let key=null;
 const warehouseAction=['depositMaterial','withdrawMaterial'].includes(type);
 if(warehouseAction){
  if(typeof command.txId!=='string'||!/^warehouse:(0|[1-9]\d*):[1-9]\d*$/.test(command.txId))throw Error('Identidade de transferência inválida.');
  key=command.txId;
 }
 if(type==='collect')key=ledgerKey('collect',command.seed,command.nodeId);
 if(['usePreparation','applyBalm','applyElixir','embraceVampirism','rectifyPreparation'].includes(type)){
  if(typeof command.id!=='string'||!/^preparo-[a-zA-Z0-9_-]{1,70}$/.test(command.id))
   throw Error('Identidade de preparado inválida.');
  key='prepared-use:'+command.id;
 }
 if(type==='victory'||type==='escape')key=command.battle?.key?'battle:'+String(command.battle.key):null;
 if(key&&old.ledger[key]){
  if(warehouseAction)warehouseReplay(old.ledger[key],command);
  if(type==='rectifyPreparation'&&(old.ledger[key].type!==type||old.ledger[key].rectification?.preserve!==command.preserve||old.ledger[key].rectification?.remove!==command.remove||command.context!=='exploration'||command.confirmed!==true))throw Error('Identidade de Retificação divergente.');
  if(type==='applyBalm'&&(old.ledger[key].type!==type||old.ledger[key].balm?.target!==command.target))throw Error('Identidade de aplicação divergente.');
  if(['applyElixir','embraceVampirism'].includes(type)&&(old.ledger[key].type!==type||command.target!=='peren'||command.confirmed!==true||command.context!=='exploration'))throw Error('Identidade de alteração divergente.');
  return {next:env,result:old.ledger[key],applied:false};
 }
 const next=jsonCopy(old),char=next.character;let result={type};
 const registry=next.preparationRegistry??initializeRegistry(char.alchemy.preparations,next.ledger);
 next.preparationRegistry=registry;
 const modifiers=[...modifierSchedules(old),...permanentRows(old)];
 setModifierProjection(char,modifiers,clockPosition(next.worlds.clock));
 projectArmor(char,old);
 let battleSpent=[],battleHostile=[];
 if(!canAct(char.survival))throw Error('Peren morreu. Nenhuma ação é permitida sem uma mecânica de ressurreição.');
 if(type==='collect'){
  const w=command.world,node=w?.nodes?.find(n=>n.id===command.nodeId);
  if(!node||String(w.seed)!==String(command.seed)||!Number.isInteger(node.count))throw Error('Coleta não corresponde ao mapa.');
  add(char,node.itemId,node.count,c);char.skills.coleta+=node.count*2;
  result={type,item:node.itemId,quantity:node.count};
  record(char,`Coletou ${node.count}× ${c.itensById[node.itemId].nome}.`);
 }else if(type==='victory'){
  const b=command.battle,mon=c.monstrosById[b?.enemyId];
  if(b?.status!=='won'||!b.key||!mon||!BATTLE_MONSTERS[b.enemyId])throw Error('Vitória inválida.');
  if(!/^.+::.+$/.test(b.key))throw Error('Chave do combate inválida.');
  const reward=BATTLE_MONSTERS[b.enemyId];
  // XP and loot from same canonical monster; never from UI-supplied values.
  char.hp=integer(b.playerHp,0,maxClassicHp(char,c));char.mp=integer(b.playerMp,0,maxClassicMp(char));
  const settled=reconcileTrackedBattle(char.alchemy.preparations,b,next.preparationTimeline??0);
  char.alchemy.preparations=settled.remaining;battleSpent=settled.spent;battleHostile=settled.hostile||[];
  if(battleSpent.length&&!key)throw Error('Liquidação de combate sem identidade.');
  for(const id of battleSpent)settlePreparation(registry,id,'battle',key);
  const consumed=integer(b.potions,0,MAX_COUNT),before=char.bag['ger-pocao-restauradora']||0;
  if(consumed>before)throw Error('Poções do combate divergentes.');
  if(consumed===0)delete char.bag['ger-pocao-restauradora'];else char.bag['ger-pocao-restauradora']=consumed;
  add(char,reward.drop,1,c);char.gold+=mon.ouro;char.kills++;
  const levels=levelUp(char,c,mon.xp);char.skills.arcanismo+=4;
  result={type,monster:b.enemyId,gold:mon.ouro,xp:mon.xp,items:{[reward.drop]:1},levels,key:b.key};
  record(char,`Venceu ${mon.nome}: +${mon.ouro} moedas, +${mon.xp} XP.`);
 }else if(type==='escape'){
  const b=command.battle;if(!['fled','lost'].includes(b?.status))throw Error('Retirada inválida.');
  const settled=reconcileTrackedBattle(char.alchemy.preparations,b,next.preparationTimeline??0);
  char.alchemy.preparations=settled.remaining;battleSpent=settled.spent;battleHostile=settled.hostile||[];
  if(battleSpent.length&&!key)throw Error('Liquidação de combate sem identidade.');
  for(const id of battleSpent)settlePreparation(registry,id,'battle',key);
  char.hp=b.status==='lost'?Math.max(24,Math.floor(maxClassicHp(char,c)*.5)):integer(b.playerHp,1,maxClassicHp(char,c));
  char.mp=b.status==='lost'?Math.max(12,Math.floor(maxClassicMp(char)*.5)):integer(b.playerMp,0,maxClassicMp(char));
  const remaining=integer(b.potions,0,MAX_COUNT),had=char.bag['ger-pocao-restauradora']||0;
  if(remaining>had)throw Error('Poções divergentes.');
  if(remaining===0)delete char.bag['ger-pocao-restauradora'];else char.bag['ger-pocao-restauradora']=remaining;
  result={type,status:b.status,key:b.key||null};record(char,b.status==='fled'?'Escapou de uma batalha.':'Foi resgatado após uma derrota.');
 }else if(warehouseAction){
  if(command.context!=='city'||command.city!==char.city)throw Error('Transfira materiais no armazém da cidade atual.');
  const q=previewWarehouse(old,c,type,command.item,command.quantity);
  if(q.txId!==command.txId)throw Error('Transferência desatualizada.');
  add(char,q.item,type==='depositMaterial'?-q.quantity:q.quantity,c);
  result={type,item:q.item,quantity:q.quantity,warehouse:q.warehouse};
  record(char,(type==='depositMaterial'?'Depositou ':'Retirou ')+q.quantity+'× '+c.itensById[q.item].nome+' no armazém de '+c.cidadesById[q.city].nome+'.');
 }else if(type==='rectifyPreparation'){
  if(command.context!=='exploration'||command.confirmed!==true)throw Error('Confirmação explícita de Retificação requerida.');
  const q=previewRectification(old,c,skillLevel(s.skills.alquimia),command.id,command.preserve,command.remove);
  if(command.confirmation!==q.confirmation)throw Error('Confirmação de Retificação divergente ou desatualizada.');
  const original=char.alchemy.preparations.find(p=>p.id===command.id),start=clockPosition(old.worlds.clock);
  const preparation={id:mintPreparationId(registry,next.revision),family:q.family,ingredients:original.ingredients,effects:q.effects,classification:q.classification,createdDay:char.day,provenance:RECTIFIED_PROVENANCE,potency:q.potency??buildPotency(q.effects),rectification:{model:RECTIFICATION_MODEL,parent:original.id,preserve:q.preserve,remove:q.remove}};
  char.gold-=q.cost;
  settlePreparation(registry,original.id,'rectification',key);registerPreparation(registry,preparation);
  char.alchemy.preparations=char.alchemy.preparations.filter(p=>p.id!==original.id).concat(preparation);
  result={type,id:original.id,quantityConsumed:1,preparation,rectification:{model:RECTIFICATION_MODEL,output:preparation.id,preserve:q.preserve,remove:q.remove,residue:q.residue,gold:q.cost,start,end:start+q.minutes}};
  record(char,'Retificou um preparado Impuro; propriedade separada: '+q.residue.nome+'.');
 }else if(type==='applyElixir'||type==='embraceVampirism'){
  const evolution=beginEvolution(old,command);
  if(type==='applyElixir'&&modifiers.some(r=>r.stat==='attack'&&r.end>clockPosition(old.worlds.clock)))throw Error('Conflito com aprimoramento de Força ativo.');
  char.alchemy.preparations=char.alchemy.preparations.filter(p=>p.id!==command.id);
  settlePreparation(registry,command.id,'evolution',key);
  result={type,id:command.id,quantityConsumed:1,evolution};
  record(char,type==='applyElixir'?'Peren realizou uma alteração permanente de Força.':'Peren iniciou uma transformação vampírica voluntária.');
 }else if(type==='applyBalm'){
  if(command.context!=='exploration')throw Error('Aplique o tratamento fora de combate.');
  const prep=char.alchemy.preparations.find(p=>p.id===command.id);
  const balm=beginBalm(next,prep,command.target,c);
  char.alchemy.preparations=char.alchemy.preparations.filter(p=>p.id!==command.id);
  settlePreparation(registry,command.id,'equipment',key);
  result={type,id:command.id,quantityConsumed:1,balm};
  record(char,'Tratou o peitoral equipado com um preparado alquímico.');
 }else if(type==='usePreparation'){
  if(command.context!=='exploration')throw Error('Uso fora de combate exige contexto de exploração.');
  const preparation=char.alchemy.preparations.find(p=>p.id===command.id);
  const modifier=beginModifier(next,preparation);
  const regeneration=modifier?null:beginRegeneration(next,preparation);
  if(modifier){
   char.alchemy.preparations=char.alchemy.preparations.filter(p=>p.id!==command.id);
   settlePreparation(registry,command.id,'exploration',key);
   result={type,id:command.id,quantityConsumed:1,modifier,cost:{dailyActions:0},message:'Peren iniciou um aprimoramento alquímico.'};
   record(char,result.message);
  }else if(regeneration){
   char.alchemy.preparations=char.alchemy.preparations.filter(p=>p.id!==command.id);
   settlePreparation(registry,command.id,'exploration',key);
   result={type,id:command.id,quantityConsumed:1,regeneration,cost:{dailyActions:0},message:'Peren iniciou uma regeneração alquímica.'};
   record(char,result.message);
  }else{
  const evaluated=applyExplorationPreparation(char,command.id,maxClassicHp(char,c),maxClassicMp(char));
  if(evaluated.error)throw Error(evaluated.error);
  // A transação inteira (frascos, PV, PM, recibo) é gravada em uma revisão.
  char.hp=evaluated.character.hp;char.mp=evaluated.character.mp;
  char.alchemy=evaluated.character.alchemy;
  settlePreparation(registry,command.id,'exploration',key);
  result={type,id:command.id,quantityConsumed:1,cost:{dailyActions:0},message:evaluated.publicMessage};
  record(char,evaluated.publicMessage);
  }
 }else if(type==='studyIngredient'){
  if(!c.curadoria_ingredientes||!c.cidadesById[char.city]?.estacoes?.includes('alquimia'))
   throw Error('Estudo alquímico exige uma bancada e a curadoria canônica.');
  const id=String(command.id||'');
  if((char.bag[id]||0)<1)throw Error('Ingrediente não está na mochila.');
  const effect=nextStudyEffect(c.curadoria_ingredientes,char.alchemy.known,id);
  if(!effect)throw Error('Todos os efeitos desse ingrediente já foram estudados.');
  char.alchemy.known={...char.alchemy.known,
    [id]:[...new Set([...(char.alchemy.known[id]||[]),effect.id])].sort()};
  char.skills.alquimia+=2;
  result={type,ingredient:id,effect:{id:effect.id,nome:effect.nome},cost:{dailyActions:0,items:0}};
  record(char,`Estudou ${c.curadoria_ingredientes.itens[id].nome} e descobriu ${effect.nome}.`);
 }else if(type==='brewPair'||type==='brewMix'){
  if(!c.curadoria_ingredientes||!c.cidadesById[char.city]?.estacoes?.includes('alquimia'))
   throw Error('A mistura exige uma bancada alquímica e a curadoria canônica.');
  const advanced=type==='brewMix';
  if(advanced&&(!Array.isArray(command.ingredients)||command.ingredients.length<3||command.ingredients.length>4))throw Error('Mistura avançada exige três ou quatro fontes.');
  const mix=advanced?resolveAlchemyMix(c.curadoria_ingredientes,command.ingredients):resolveAlchemyPair(c.curadoria_ingredientes,command.ingredients);
  if(char.alchemy.preparations.length>=400)throw Error('Capacidade de preparados atingida.');
  for(const id of mix.ingredientIds)if((char.bag[id]||0)<1)throw Error('Ingredientes insuficientes.');
  // Experimentar é permitido sem estudar. O resultado vem exclusivamente
  // dos atributos canônicos, nunca de efeitos sugeridos pelo cliente/UI.
  for(const id of mix.ingredientIds)add(char,id,-1,c);
  // Consumir ingredientes e tempo, nunca ações diárias.
  char.skills.alquimia+=mix.valid?7:1;
  if(mix.valid){
    char.alchemy.known=advanced?discoverMix(char.alchemy.known,mix.effects):discoverShared(char.alchemy.known,mix.ingredientIds,mix.effects);
    const focus=typeof command.focusEffect==='string'?mix.effects.find(e=>e.id===command.focusEffect):null;
    const family=advanced?mixtureFamily(mix):focus?.familia||mix.effects[0].familia;
    const prep={id:mintPreparationId(registry,next.revision),family,
      ingredients:mix.ingredientIds,effects:mix.effects,createdDay:char.day,...(advanced?{provenance:'dg29-mix-v1',classification:mix.classification}:{provenance:'dg29-pair-v1'}),potency:buildPotency(mix.effects)};
    registerPreparation(registry,prep);
    char.alchemy.preparations=[...char.alchemy.preparations,prep];
    char.crafted++;
    result={type,valid:true,preparation:prep,cost:{dailyActions:0,items:mix.ingredientIds.length}};
    record(char,`Preparou uma mistura de ${mix.effects.map(e=>e.nome).join(', ')}.`);
  }else{
    char.alchemy.failed++;
    result={type,valid:false,ingredients:mix.ingredientIds,cost:{dailyActions:0,items:mix.ingredientIds.length}};
    record(char,'Experimentou ingredientes sem efeitos compartilhados; mistura fracassada.');
  }
 }else if(type==='craft'){
  const rec=c.receitasById[command.id];if(!craftable(char,rec,c))throw Error('Faltam materiais, oficina ou proficiência.');
  for(const ing of rec.ingredientes)add(char,ing.item,-ing.quantidade,c);
  add(char,rec.resultado,rec.quantidade,c);
  char.crafted++;char.skills[rec.pericia]+=7+rec.nivel/3;
  result={type,item:rec.resultado,quantity:rec.quantidade,recipe:rec.id};
  record(char,`Fabricou ${rec.quantidade}× ${c.itensById[rec.resultado].nome}.`);
 }else if(type==='buy'||type==='sell'||type==='sellPreparation'){
   const quote=marketQuote(next,c,command),row=merchantDay(next,quote.merchantId);
   if(type==='sellPreparation'){
    const prep=char.alchemy.preparations.find(x=>x.id===command.id);
    char.alchemy.preparations=char.alchemy.preparations.filter(x=>x.id!==prep.id);
    key='prepared-sale:'+prep.id;settlePreparation(registry,prep.id,'sale',key);
    row.preparations++;char.gold+=quote.gold;char.sales++;
    record(char,'Vendeu preparado '+prep.effects.map(e=>e.nome||e.id).join(', ')+' por '+quote.gold+' moedas.');
   }else{
    const item=c.itensById[command.id],quantity=quote.quantity;
    add(char,item.id,type==='buy'?quantity:-quantity,c);
    char.gold+=type==='buy'?-quote.gold:quote.gold;
    const counter=type==='buy'?row.bought:row.sold;
    counter[item.id]=(counter[item.id]||0)+quantity;
    if(type==='sell')char.sales+=quantity;
    record(char,(type==='buy'?'Comprou ':'Vendeu ')+quantity+'× '+item.nome+' por '+quote.gold+' moedas.');
   }
   next.worlds.market[quote.merchantId]=row;
   char.skills.comercio=quote.commercePoints;
   result={type,item:command.id,gold:quote.gold,quantity:quote.quantity,merchantId:quote.merchantId};
 }else if(type==='selectSeed'){
  const seed=String(command.seed||'');if(!/^[a-zA-Z0-9_-]{3,60}$/.test(seed))throw Error('Seed inválida.');
  next.worlds.activeSeed=seed;next.worlds.routes[regionFromSeed(seed).id]={seed,createdAt:clockPosition(next.worlds.clock)};result={type,seed};
 }else if(type==='selectRegion'){
   const region=REGION_BY_ID[String(command.regionId||'')],seed=String(command.seed||'');
   if(!region||!c.cidadesById[region.city])throw Error('Região não cadastrada na Carcaça.');
   if(!/^[a-zA-Z0-9_-]{3,60}$/.test(seed)||!seed.startsWith(region.id+'-'))throw Error('Seed incompatível com a região.');
   // Travel is one atomic commit: location, map and diary; no invented travel cost.
   const routes=next.worlds.routes,previous=routes[region.id],now=clockPosition(next.worlds.clock);
   if(command.renew&&routeRenewRemaining(previous,now)>0)throw Error('A nova rota estará disponível após 24 horas da Carcaça.');
   const selected=previous&&!command.renew?previous.seed:seed;
   if(!previous||command.renew)routes[region.id]={seed:selected,createdAt:now};
   char.city=region.city;next.worlds.activeSeed=selected;
   result={type,regionId:region.id,city:region.city,seed:selected,revisited:Boolean(previous&&!command.renew),cost:{dailyActions:0,gold:0}};
   record(char,'Viajou para '+region.name+'.');
  }else if(type==='equip'||type==='unequip'){
  if(command.context!=='exploration')throw Error('Troque equipamentos fora de combate.');
  if(char.hp<=0)throw Error('Peren está morto.');
  if(type==='equip'){
   const id=String(command.id||''),preview=equipmentPreview(char,c,id);
   if(!preview?.allowed)throw Error(preview?.reason||'Este item não possui slot implementado.');
   add(char,id,-1,c);
   if(preview.old)add(char,preview.old,1,c);
   char.equip[preview.slot]=id;
   if(preview.slot==='armor')moveArmor(next,id,command.instanceId);
   result={type,item:id,slot:preview.slot,replaced:preview.old};
   record(char,'Equipou '+c.itensById[id].nome+'.');
  }else{
   const slot=String(command.slot||'');
   if(!['weapon','armor','relic'].includes(slot))throw Error('Slot inválido.');
   const old=char.equip[slot];if(!old)throw Error('Slot vazio.');
   add(char,old,1,c);char.equip[slot]=null;
   if(slot==='armor')moveArmor(next,null);
   result={type,item:old,slot};
   record(char,'Desequipou '+c.itensById[old].nome+'.');
  }
  char.hp=Math.min(char.hp,maxClassicHp(char,c));
  char.mp=Math.min(char.mp,maxClassicMp(char));
 }else if(type==='eat'||type==='useItem'){
  const id=String(command.id||(type==='eat'?'ger-racoes-de-viagem':''));
  if(type==='useItem'&&command.context!=='exploration')throw Error('Use a poção fora de combate.');
  if(type==='eat'&&!(char.bag[id]>0))throw Error('Sem rações ou alimentos disponíveis.');
  const preview=consumablePreview(char,c,id);
  if(!preview||preview.type!==type)throw Error('Este consumível ainda não possui aplicação implementada.');
  if(!preview.allowed)throw Error(preview.reason);
  if(type==='eat'&&preview.hunger>0)char.survival=eatMeal(char.survival);
  char.hp+=preview.hp;char.mp+=preview.mp;
  add(char,id,-1,c);
  result={type,item:id,quantityConsumed:1,hunger:char.survival.hunger,hpRecovered:preview.hp,mpRecovered:preview.mp};
  record(char,(type==='eat'?'Comeu ':'Usou ')+c.itensById[id].nome+'.');
 }else if(type==='sleep'||type==='endDay'){
  const hours=type==='endDay'?8:command.hours??8;
  if(!Number.isSafeInteger(hours)||hours<1||hours>12)throw Error('O sono deve durar de 1 a 12 horas.');
  if(next.worlds.clock.dimension!=='carcaca')throw Error('Não é possível dormir sem passagem de tempo nesta dimensão.');
  result={type:'sleep',hours,cost:{dailyActions:0}};
  record(char,'Dormiu durante '+hours+' horas.');
 }else if(type==='passTime'){
  if(!Number.isSafeInteger(command.minutes)||command.minutes<1||command.minutes>60)
   throw Error('Pulso do relógio inválido (1 a 60 minutos).');
  result={type,minutes:command.minutes};
 }else throw Error('Transação desconhecida: '+type);
 if(type!=='applyBalm')reconcileArmorStock(next);
 const duration=result.type==='sleep'?result.hours*60:
  actionMinutes(type,type==='craft'?{...command,recipeLevel:c.receitasById[command.id]?.nivel}:command);
 if(duration>0){
  const from=clockPosition(next.worlds.clock);
  const moved=advanceWorldClock(next.worlds.clock,duration);
  next.worlds.clock=moved.clock;
  if(moved.elapsed){
   const to=clockPosition(moved.clock),regen=regenerationSchedules(old).filter(r=>r.end>from);
   const boundaries=[...new Set(modifiers.filter(r=>r.end>from&&r.end<to).map(r=>r.end).concat(to))].sort((a,b)=>a-b);
   let cursor=from;
   for(const end of boundaries){
    setModifierProjection(char,modifiers,cursor);
    advanceRegeneration(char,regen,cursor,end,{sleeping:result.type==='sleep',maximumHp:maxClassicHp(char,c),maximumMp:maxClassicMp(char)});
    setModifierProjection(char,modifiers,end);
    // Expiration preserves current resources unless they exceed the new cap.
    if(modifiers.some(r=>r.end===end&&(r.stat==='maxHp'||r.stat==='maxMp'))){
     char.hp=Math.min(char.hp,maxClassicHp(char,c));char.mp=Math.min(char.mp,maxClassicMp(char));
    }
    cursor=end;
   }
   char.fatigue=Math.round(100-char.survival.rest);
   char.day=Math.floor(clockPosition(moved.clock)/1440)-Math.floor(clockPosition(newWorldClock())/1440)+1;
   if(result.type==='sleep'&&char.survival.alive){
    char.hp=Math.min(maxClassicHp(char,c),char.hp+Math.ceil(maxClassicHp(char,c)*.04*result.hours));
    char.mp=Math.min(maxClassicMp(char),char.mp+Math.ceil(maxClassicMp(char)*.06*result.hours));
   }
   if(!char.survival.alive){char.flags={...char.flags,peren_morto:true};record(char,'Peren morreu de '+(char.survival.causeOfDeath||'causas desconhecidas')+'.');}
   for(const event of moved.events)if(!next.worlds.eventLog.includes(event.id)){
    next.worlds.eventLog.push(event.id);
    for(const flag of event.flags)next.worlds.historicalFlags[flag]=true;
    record(char,'MARCO HISTÓRICO '+event.year+' EC — '+event.description);
   }
   next.worlds.eventLog=next.worlds.eventLog.slice(-40);
  }
 }
 result.cost={...result.cost,dailyActions:0,minutes:next.worlds.clock.dimension==='carcaca'?duration:0};
 result.date=erisianDate(next.worlds.clock).label;
 if(type==='victory'||type==='escape'){result.preparedSpent=battleSpent;if(battleHostile.length){result.hostileReceipts=battleHostile;result.hostileEnemyId=command.battle.enemyId;result.hostileFinalRound=command.battle.round;}}
 if(key)next.ledger[key]=result;
 validateRegistry(registry,char.alchemy.preparations,next.ledger,c);
 regenerationSchedules(next);modifierSchedules(next);validateArmor(next,c);evolutionRecords(next);validateRectificationHistory(next,c);
 const former=vampireState(old),current=vampireState(next);
 for(const t of current.transitions.slice(former.transitions.length))record(char,t.stage===3?'A transformação vampírica de Peren atingiu o estágio terminal (experimental).':'Transformação vampírica: estágio '+t.stage+' (experimental).');
 clearModifierProjection(char);clearArmorProjection(char);
 next.revision++;warehouseBalances(next,c);next.history=[...(next.history||[]),{rev:next.revision,type,description:result.type==='victory'?result.monster:result.item||''}].slice(-80);
 return {next,result,applied:true};
}
/** Storage adapter. Commit verifies latest revision and atomically writes first. */
export function createProgressBridge(storage,c){
 let env;const staged=storage.getItem(PHASER_KEY);let confirmedRaw=staged;
 if(staged){env=checkEnvelope(JSON.parse(staged),c)}
 else{
  // Pré-alfa: nunca importar automaticamente progresso da edição clássica.
  // Dados e regras podem ser reaproveitados, mas o save é exclusivamente Phaser.
  env=newEnvelope(newClassicState(),c,M1HF_PREVIEW?'m1hf-preview':'new-game');
 }
 let mobilityEnv,mobilityCache,budgetEnv,budgetCache;
 const mobility=()=>{if(mobilityEnv!==env){mobilityCache=mobilityProjection(projectedCharacter(env));mobilityEnv=env;}return mobilityCache;};
 const read=()=>jsonCopy(env);
 // Compare the exact previously observed bytes, not merely the revision.
 // Same-revision restores, resets and external edits must not be overwritten.
 const sync=()=>{const latest=storage.getItem(PHASER_KEY);
  if(latest!==confirmedRaw)throw Error('Progresso mudou em outra aba ou foi modificado. Recarregue antes de salvar.');};
 const commit=next=>{
  const raw=storagePayload(next);
  // Recheck immediately before writing; localStorage is not a transactional CAS.
  sync();storage.setItem(PHASER_KEY,raw);confirmedRaw=raw;env=next;
 };
 function execute(command){sync();const tx=applyTransaction(env,command,c);if(!tx.applied)return jsonCopy(tx);
  commit(jsonCopy(tx.next));return tx;}
 return {
  read,routeInfo:id=>{const route=env.worlds.routes?.[id]||(regionFromSeed(env.worlds.activeSeed).id===id?{seed:env.worlds.activeSeed,createdAt:clockPosition(env.worlds.clock)}:null);return route?{...route,remaining:routeRenewRemaining(route,clockPosition(env.worlds.clock))}:null},get state(){return projectArmor(projectedCharacter({...env,character:jsonCopy(env.character)}),env)},get warehouse(){return warehouseView(env,c)},get load(){return loadReport(env.character,c)},previewWarehouse:(type,item,quantity)=>previewWarehouse(env,c,type,item,quantity),get balmTarget(){return balmTarget(env)},get armorTreatments(){return armorView(env)},previewRectification:(id,preserve,remove)=>previewRectification(env,c,skillLevel(env.character.skills.alquimia),id,preserve,remove),previewEvolution:(id,kind)=>previewEvolution(env,id,kind),get evolution(){return evolutionRecords(env)},get vampire(){return vampireState(env)},get mobility(){return mobility()},get modifiers(){return activeModifiers(env)},get regeneration(){return activeRegeneration(env)},get clock(){return {...env.worlds.clock}},get historicalFlags(){return {...env.worlds.historicalFlags}},get historicalEvents(){return jsonCopy(env.worlds.eventLog)},get source(){return env.origin},combatProfile:()=>toCombatProfile(env,c),
  committed:key=>Boolean(env.ledger[key]),collectedIds:seed=>recoveredIds(env,seed,'collect'),
  previewProduction:(orders,allowWithdraw=false)=>productionForecast(env,c,orders,allowWithdraw,applyTransaction),
  executeProductionStep:request=>{sync();const step=confirmedProductionStep(env,c,request,applyTransaction);return {...execute(step.command),productionAction:step.action};},
  execute,export:()=>JSON.stringify(env,null,2),exportCompact:()=>compactBackup(env),
  get saveBudget(){if(budgetEnv!==env){budgetCache=backupBudget(env);budgetEnv=env;}return {...budgetCache};},
  restore:text=>{const validated=checkEnvelope(JSON.parse(assertBackupText(text)),c);sync();
   // Treat import as a new revision, so old writes cannot silently overwrite this state.
   const previous=env.preparationRegistry??initializeRegistry(env.character.alchemy.preparations,env.ledger);
   const incoming=validated.preparationRegistry??initializeRegistry(validated.character.alchemy.preparations,validated.ledger);
   incoming.nextSerial=Math.max(previous.nextSerial,incoming.nextSerial);
   validated.preparationRegistry=incoming;
   validated.preparationTimeline=Math.max(env.preparationTimeline??0,validated.preparationTimeline??0)+1;
   validated.revision=Math.max(env.revision,validated.revision)+1;
   if(env.armorRegistry||validated.armorRegistry){
    const high=env.armorRegistry?.nextSerial??1;
    validated.armorRegistry=validated.armorRegistry??initializeArmor(validated,high);
    validated.armorRegistry.nextSerial=Math.max(high,validated.armorRegistry.nextSerial);
    validateArmor(validated,c);
   }
   validateRegistry(incoming,validated.character.alchemy.preparations,validated.ledger,c);
   commit(validated);return read();},
  finishBattle:b=>execute({type:b.status==='won'?'victory':'escape',battle:b})
 };
}
