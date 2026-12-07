import {normalizeProfessional,acceptProfessional,professionalStatus,professionalProgress,professionalReward,closeProfessional,consumeProfessionalUnits} from './professional-orders.js';
import {researchQuote,researchKey} from './research.js';
import {dungeonForSeed,dungeonForRegion,dungeonStatus,dungeonCollection} from './dungeons.js';
import {relicSpec,cursed,currentRelic,relicProfile,settleRelic,advanceRelics,craftRestriction,curseQuote,normalizeRelicFinds,relicDiscovery} from './relics.js';
import {alchemyLoot} from './alchemy-sources.js';
import {normalizeRelations,dailyOrder,matchingPreparations,orderReward,finishOrder} from './relations.js';
import {normalizePolitics,factionOffers,completeFactionService,factionName} from './factions.js';
import {normalizePoliticalGameplay,borderQuote,refugeOffer,huntOffer,huntStatus,registerHuntVictory} from './political-gameplay.js';
import {normalizeUrban,urbanOffers} from './urban-services.js';
import {normalizeGear,activeGear,bagGear,gainGear,removeGear,gearContribution,wearGear,gearServiceQuote} from './equipment-condition.js';
import {normalizeSigils,arcaneQuote,TIERS,battleInscription,settleInscription} from './enchantments.js';
import {ingredientValue,isLocalIngredient,normalizeDiscoveries,rememberSource} from './alchemy-economy.js';
/**
 * M1d -- shared, Phaser-independent, transaction-based RPG state adapter.
 * Nenhum save clássico é lido ou migrado. Saves Phaser usam chave própria.
 * All mutations return new immutable snapshots and commit through a single gate.
 */
import {BATTLE_MONSTERS,encounterKey,newBattle,stepBattle,battleRng} from './combat.js';
import {SPELLS,MAGIC_BY_ID,healingAmount,STUDY_COST,STUDY_POINTS,STUDY_MINUTES,LEARN_MINUTES} from './magic.js';
import {resolveAlchemyMix,classifyMix,discoverMix,nextStudyEffect} from './alchemy.js';
import {craftBonus} from './exploration-alchemy.js';
import {hpBonus,mpBonus,spellHealingBonus,commerceBonus,TOXIN_SOURCE} from './alchemy-mastery.js';
import {normalizeField,permanentHp,vampireStage,advanceField,applyFieldPreparation,processPreparation,REFINEMENT_LEVEL,PURIFICATION_LEVEL} from './field-alchemy.js';
import {reconcileBattlePreparations,applyExplorationPreparation} from './prepared-use.js';
import {REGION_BY_ID,regionFromSeed,buildExpedition,spawnRegionalCreatures} from './regions.js';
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
 for(const s of SPELLS){const sp=cat.magiasById[s.id],book=cat.itensById[s.book];if(!sp||sp.mana!==s.mana||sp.potencia!==s.power||sp.tipo!==s.effect||sp.poder_requerido!==s.requirement||book?.magia!==s.id)throw Error('Contrato de magia divergente: '+s.id);}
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
 n.alchemy={known,preparations:Array.isArray(rawAlchemy.preparations)?
  rawAlchemy.preparations.slice(-400).filter(p=>p&&typeof p.id==='string'&&Array.isArray(p.effects)&&Array.isArray(p.ingredients)):[],
  failed:integer(rawAlchemy.failed,0,MAX_COUNT),sources:normalizeDiscoveries(rawAlchemy.sources,catalog),field:normalizeField(rawAlchemy.field,n.equip)};
 if(new Set(n.alchemy.preparations.map(p=>p.id)).size!==n.alchemy.preparations.length)throw Error('Save contém preparados duplicados; preserve o backup para recuperação.');
 n.relations=normalizeRelations(raw.relations,catalog);
 n.professional=normalizeProfessional(raw.professional,catalog);
 n.politics=normalizePolitics(raw.politics);
 n.politicalGameplay=normalizePoliticalGameplay(raw.politicalGameplay);
 n.urban=normalizeUrban(raw.urban);
 n.gear=normalizeGear(raw.gear,n.bag,n.equip,catalog);
 n.relicFinds=normalizeRelicFinds(raw.relicFinds);
 n.sigils=normalizeSigils(raw.sigils);
 n.achievements=Array.isArray(n.achievements)?n.achievements:[];
 return n;
}
export function maxClassicHp(s,c){const relic=c.itensById[s.equip?.relic];return 100+s.level*14+Math.floor(skillLevel(s.skills?.combate)*.8)+(relicSpec(relic?.id)?(relicSpec(relic.id).hp||0):((relic?.nome||'').toUpperCase().includes('SAÚDE')?15:0))+permanentHp(s.alchemy?.field)+hpBonus(s.alchemy?.field)}
export function maxClassicMp(s){return 58+s.level*10+Math.floor(skillLevel(s.skills?.arcanismo)*.5)+mpBonus(s.alchemy?.field)}
export function weaponStats(s,c){const w=c.itensById[s.equip?.weapon],a=c.itensById[s.equip?.armor],r=c.itensById[s.equip?.relic];return {
 attack:10+s.level*2+Math.floor(skillLevel(s.skills?.combate)*.3)+gearContribution(w,activeGear(s,'weapon'),'ataque')+(relicSpec(r?.id)?(relicSpec(r.id).attack||0):((r?.nivel||0)*2)),
 defense:3+Math.floor(s.level/2)+gearContribution(a,activeGear(s,'armor'),'defesa')+(relicSpec(r?.id)?(relicSpec(r.id).defense||0):(r?.nivel||0)+((r?.nome||'').toUpperCase().includes('PROTEÇÃO')?3:0))
}}
// Preserve the classic three-slot contract until the body equipment design is approved.
export function equipmentSlot(item){return ({arma:'weapon',armadura:'armor',escudo:'armor',reliquia:'relic',acessorio:'relic'})[item?.categoria]||null}
export function equipmentPreview(s,c,id,instanceId){
 const slot=equipmentSlot(c.itensById[id]);if(!slot)return null;
 const old=s.equip[slot]||null,instance=bagGear(s,id).find(x=>!instanceId||x.id===instanceId),changed={...s,equip:{...s.equip,[slot]:id},gear:s.gear?{...s.gear,active:{...s.gear.active,[slot]:instance?.id||null}}:undefined};
 const a=weaponStats(s,c),b=weaponStats(changed,c);
 const reason=!canAct(s.survival)||s.hp<=0?'Peren está morto.':slot==='relic'&&cursed(s)?'Relíquia vinculada por maldição.':old===id&&!instanceId?'Modelo já equipado.':!(s.bag[id]>0)?'Item indisponível.':instanceId&&!instance?'Instância indisponível.':'';
 return {slot,old,instanceId:instance?.id,allowed:!reason,reason,attack:b.attack-a.attack,defense:b.defense-a.defense,hp:maxClassicHp(changed,c)-maxClassicHp(s,c)};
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
export function magicActionPreview(s,c,id,{inCity=false}={}){
 const book=c.itensById[id],spell=MAGIC_BY_ID[book?.magia||id];
 const arcana=skillLevel(s.skills.arcanismo);
 if(id==='study-arcana'){
  const reason=!canAct(s.survival)?'Peren está morto.':!inCity?'Estude nos registros da cidade.':arcana>=100?'Arcanismo no máximo.':s.gold<STUDY_COST?'Precisa de 22 moedas.':'';
  return {type:'studyArcana',id,allowed:!reason,reason,detail:'Arcanismo '+arcana+'/100 · 22 ouro · 90 min · +15 pontos de prática'};
 }
 if(!spell){
  if(book?.categoria==='grimorio')return {type:'learnSpell',id,allowed:false,reason:'Esta magia ainda não possui executor no Phaser.',detail:'Grimório catalogado; efeito pendente.'};
  return null;
 }
 const known=s.learned.includes(spell.id);
 const learning=book?.categoria==='grimorio'||!known;
 if(learning){
  const reason=!canAct(s.survival)?'Peren está morto.':known?'Magia já conhecida.':!(s.bag[spell.book]>0)?'Adquira o grimório.':arcana<spell.requirement?'Arcanismo insuficiente.':'';
  return {type:'learnSpell',id:spell.book,allowed:!reason,reason,detail:'Arcanismo '+arcana+'/'+spell.requirement+' · '+LEARN_MINUTES+' min · consome um grimório'};
 }
 const reason=!canAct(s.survival)?'Peren está morto.':!spell.field?'Conjuração disponível em combate.':s.mp<spell.mana?'Mana insuficiente.':s.hp>=maxClassicHp(s,c)?'Vida já está no máximo.':'';
 return {type:'castField',id:spell.id,allowed:!reason,reason,detail:spell.field?'Cura até '+(healingAmount(spell)+spellHealingBonus(s.alchemy?.field))+' PV · '+spell.mana+' PM · 2 min':'Magia conhecida · '+spell.mana+' PM em combate'};
}
function newEnvelope(raw,c,origin='new'){
 return {schema:PHASER_SCHEMA,revision:0,origin,character:normalizeClassic(raw,c),ledger:{},worlds:{activeSeed:'murin-001',clock:newWorldClock(),historicalFlags:initialWorldFlags(),eventLog:[]},history:[]};
}
export function stageFromClassic(raw,c){return newEnvelope(raw,c,'classic-import');}
/** Validate imported v2 backup in-memory, without writing localStorage. */
export function validatePhaserBackup(text,catalogs){return checkEnvelope(JSON.parse(text),catalogs)}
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
 for(const [id,route] of Object.entries(safeRecord(world.routes)))if(REGION_BY_ID[id]&&typeof route?.seed==='string'&&route.seed.startsWith(id+'-')&&!dungeonForSeed(route.seed)&&Number.isSafeInteger(route.createdAt)&&route.createdAt>=0)routes[id]={seed:route.seed,createdAt:route.createdAt};
 const active=out.worlds.activeSeed||'murin-001',id=regionFromSeed(active).id;
 if(!routes[id]&&!dungeonForSeed(active))routes[id]={seed:active,createdAt:clockPosition(out.worlds.clock)};
 out.worlds.routes=routes;
 out.worlds.market=normalizeMarket(world.market,c);
 return out;
}
export function toCombatProfile(env,c,{regionalPilot=false}={}){const s=env.character,stats=weaponStats(s,c),claims={};
 for(const [key,row] of Object.entries(env.ledger))if(key.startsWith('battle:'))claims[key.slice(7)]=row;
 return {version:1,...(regionalPilot?{regionalDanger:regionFromSeed(env.worlds.activeSeed).danger,...(regionalPilot==='calibrated'?{regionalCurve:'calibrated'}:{})}:{}),level:s.level,xp:s.exp,gold:s.gold,hp:Math.min(maxClassicHp(s,c),s.hp),mp:Math.min(maxClassicMp(s),s.mp),
  playerMaxHp:maxClassicHp(s,c),playerMaxMp:maxClassicMp(s),attack:stats.attack,defense:stats.defense,weaponId:s.equip?.weapon||null,relic:relicProfile(s),relicFind:relicDiscovery(s,regionFromSeed(env.worlds.activeSeed).id,'mob-espectro'),gearIds:{weapon:activeGear(s,'weapon')?.id||null,armor:activeGear(s,'armor')?.id||null},inscriptions:{weapon:battleInscription(activeGear(s,'weapon')),armor:battleInscription(activeGear(s,'armor'))},field:jsonCopy(s.alchemy.field||{}),vampireDay:vampireStage(s.alchemy.field)===3&&env.worlds.clock.dimension==='carcaca'&&env.worlds.clock.minute>=360&&env.worlds.clock.minute<1080,
  potions:s.bag['ger-pocao-restauradora']||0,preparations:jsonCopy(s.alchemy.preparations),kills:s.kills,bag:{...s.bag},claims,learned:[...s.learned],encounters:0};
}
export function recoveredIds(env,seed,kind){const prefix=`${kind}:${encodeURIComponent(String(seed))}::`;return Object.keys(env.ledger).filter(k=>k.startsWith(prefix)).map(k=>decodeURIComponent(k.slice(prefix.length)));}
export function inventoryTotal(s){return Object.values(s.bag).reduce((n,c)=>n+c,0)}
function record(s,text){s.journal=[`Dia ${s.day} · ${text}`,...(s.journal||[])].slice(0,90)}
const COST_MINUTES=Object.freeze({collect:12,victory:8,escape:8,usePreparation:2,refinePreparation:45,purifyPreparation:60,studyIngredient:90,studyArcana:STUDY_MINUTES,learnSpell:LEARN_MINUTES,castField:2,brewPair:50,craft:90,buy:8,sell:8,sellPreparation:8,fulfillOrder:20,fulfillFactionService:30,refuge:60,acceptHunt:0,claimHunt:15,cancelHunt:0,selectSeed:0,selectRegion:180,eat:10,useItem:2,equip:2,unequip:2,sleep:480,passTime:0});
export function actionMinutes(type,command={}){
 if(type==='collect'){const node=command.world?.nodes?.find(n=>n.id===command.nodeId);return node?resourceAction(node,command.world).minutes:12;}
 if(type==='victory'||type==='escape')return Math.min(240,Math.max(8,(command.battle?.round||1)*2));
 if(type==='buy'||type==='sell')return 8+Math.max(0,(command.quantity||1)-1)*2;
 if(type==='craft')return Math.max(30,90+Math.floor((command.recipeLevel||0)*3));
 if(type==='selectDungeon')return 30;
 if(type==='selectRegion')return 120+(REGION_BY_ID[command.regionId]?.danger||1)*60;
 if(type==='sleep')return (command.hours||8)*60;
 if(type==='passTime')return command.minutes;
 return COST_MINUTES[type]??0;
}
function add(s,id,amount,c){if(!c.itensById[id]||!Number.isSafeInteger(amount)||amount===0)throw Error('Item inválido.');
 const v=(s.bag[id]||0)+amount;if(v<0||v>MAX_COUNT)throw Error('Quantidade indisponível.');
 if(amount<0)consumeProfessionalUnits(s,id,-amount);
 if(v===0)delete s.bag[id];else s.bag[id]=v;
}
function levelUp(s,c,experience){
 s.exp+=experience;s.skills.combate+=Math.ceil(experience/2);let levels=0;
 while(s.level<200&&s.exp>=s.level*62&&levels<200){s.exp-=s.level*62;s.level++;levels++;
  s.hp=Math.min(maxClassicHp(s,c),s.hp+23);s.mp=Math.min(maxClassicMp(s),s.mp+15);
 }return levels;
}
export function purchasePrice(s,item,city){let k=1.15+(city.perigo*.04);
 if(item.categoria==='ingrediente'?isLocalIngredient(item,city):item.zona===city.id)k*=item.categoria==='material'?.62:.78;// Common ingredients are ordinary trade supplies; their crafting level is not scarcity.
 if(item.nivel>city.perigo&&!(item.categoria==='ingrediente'&&item.raridade==='comum'))k*=1.5;
 return Math.max(2,Math.ceil(ingredientValue(item)*k*(1-Math.min(.18,Math.min(100,skillLevel(s.skills.comercio)+commerceBonus(s.alchemy?.field))/800))))}
export function salePrice(s,item,city){const factor=(item.categoria==='ingrediente'?isLocalIngredient(item,city):item.zona===city.id)?.48:item.zona&&item.categoria==='material'?.90:.72;return Math.max(1,Math.min(purchasePrice(s,item,city)-1,Math.floor(ingredientValue(item)*factor*(1+Math.min(.35,Math.min(100,skillLevel(s.skills.comercio)+commerceBonus(s.alchemy?.field))/260)))))}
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
  const instance=type==='sell'?bagGear(state,item.id).reverse()[i]:null;
  const price=type==='buy'?purchasePrice(simulated,item,city):Math.max(1,Math.floor(salePrice(simulated,item,city)*(instance?(.25+.75*instance.condition/100):1)));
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
  const gold=preparationValue(prep,c,row.preparations);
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
export function effectiveCraftSkill(s,skill){return Math.min(100,skillLevel(s.skills?.[skill])+craftBonus(s.alchemy?.field,skill));}
export function craftable(s,recipe,c){const city=c.cidadesById[s.city];return Boolean(recipe&&!craftRestriction(recipe.resultado)&&city?.estacoes?.includes(recipe.estacao)&&effectiveCraftSkill(s,recipe.pericia)>=recipe.nivel&&recipe.ingredientes.every(x=>(s.bag[x.item]||0)>=x.quantidade));}
const ledgerKey=(category,seed,id)=>`${category}:${encounterKey(seed,id)}`;
/** Returns {next,result,applied}; does not mutate the previous envelope. */
// Strict live-game boundary: resolve encounter identity from the active map and
// replay legal actions. The supplied terminal snapshot is never authoritative.
// Offline client/save editing is outside this boundary.
export function verifyEncounterReceipt(env,c,command,{regionalPilot=false}={}){
 const old=checkEnvelope(env,c),seed=old.worlds.activeSeed,b=command.battle;
 const actions=command.actions;
 if(!b||typeof b.key!=='string'||!Array.isArray(actions)||!actions.length||actions.length>1000||actions.some(a=>typeof a!=='string'||a.length>160))throw Error('Recibo de combate sem sequência válida.');
 const world=buildExpedition(seed),d=dungeonForSeed(seed);
 let beast;
 if(d){
  const status=dungeonStatus(old,d);if(!status.won&&b.key===status.battleKey)beast=spawnRegionalCreatures(world)[0];
 }else beast=spawnRegionalCreatures(world).find(x=>encounterKey(seed,x.instanceId)===b.key);
 if(!beast||beast.type!==b.enemyId)throw Error('Encontro não corresponde à rota ativa.');
 let replay=newBattle(beast,toCombatProfile(old,c,{regionalPilot}),b.key);
 const rng=battleRng(b.key+':round');
 for(const action of actions){
  const step=stepBattle(replay,action,rng);
  if(step.error)throw Error('Sequência de combate inválida: '+step.error);
  replay=step.state;
 }
 if(replay.status!==b.status||(command.type==='victory'?replay.status!=='won':!['fled','lost'].includes(replay.status)))throw Error('Desfecho de combate divergente.');
 return {...command,battle:replay};
}
export function applyTransaction(env,command,c,{verifyBattles=false,regionalPilot=false}={}){
 const old=checkEnvelope(env,c),s=old.character;
 const type=command?.type;
 let key=null;
 if(type==='collect')key=ledgerKey('collect',command.seed,command.nodeId);
 if(type==='researchSite'&&/^(thargrid|garganta|vandar):(classify|compare|report|sigil)$/.test(command.id)){const [site,stage]=command.id.split(':');key=researchKey(site,stage);}
 if(type==='usePreparation'){
  if(typeof command.id!=='string'||!/^preparo-[a-zA-Z0-9_-]{1,70}$/.test(command.id))
   throw Error('Identidade de preparado inválida.');
  key='prepared-use:'+command.id;
 }
 if(type==='victory'||type==='escape')key=command.battle?.key?'battle:'+String(command.battle.key):null;
 if(key&&old.ledger[key])return {next:env,result:old.ledger[key],applied:false};
 if(verifyBattles&&(type==='victory'||type==='escape'))command=verifyEncounterReceipt(old,c,command,{regionalPilot});
 const next=jsonCopy(old),char=next.character;let result={type},collectionWorld=null;
 const activeDungeon=dungeonForSeed(next.worlds.activeSeed);
 if(activeDungeon&&(type==='victory'||type==='escape')){const status=dungeonStatus(next,activeDungeon);if(status.won||command.battle?.key!==status.battleKey||command.battle?.enemyId!==activeDungeon.guardian)throw Error('Guardião ou tentativa de masmorra inválida.');}
 if(!activeDungeon&&(type==='victory'||type==='escape')&&dungeonForSeed(String(command.battle?.key||'').split('::')[0]))throw Error('Entre na masmorra antes do combate.');
 if(!canAct(char.survival))throw Error('Peren morreu. Nenhuma ação é permitida sem uma mecânica de ressurreição.');
 if(type==='collect'){
  if(typeof command.seed!=='string'||command.seed!==next.worlds.activeSeed)throw Error('Coleta exige a rota ativa.');
  const d=dungeonForSeed(command.seed),w=buildExpedition(command.seed),node=d?dungeonCollection(next,command.seed,command.nodeId,w):w.nodes.find(n=>n.id===command.nodeId);
  collectionWorld=w;
  if(!node||String(w.seed)!==String(command.seed)||!Number.isInteger(node.count))throw Error('Coleta não corresponde ao mapa.');
  add(char,node.itemId,node.count,c);char.skills.coleta+=node.count*2;
  rememberSource(char,c,node.itemId,'collect',regionFromSeed(command.seed).id);
  result={type,item:node.itemId,quantity:node.count};
  if(d){char.hp-=node.damage;result.dungeon=d.seed;result.note=node.note||'';result.damage=node.damage;result.disarmed=node.disarmed;record(char,node.note?'Achado arqueológico em '+d.name+': '+node.note:'Abriu depósito de '+d.name+(node.damage?' · armadilha: -'+node.damage+' PV':node.disarmed?' · armadilha neutralizada':''));}
  record(char,`Coletou ${node.count}× ${c.itensById[node.itemId].nome}.`);
 }else if(type==='victory'){
  const b=command.battle,mon=c.monstrosById[b?.enemyId];
  if(b?.status!=='won'||!b.key||!mon||!BATTLE_MONSTERS[b.enemyId])throw Error('Vitória inválida.');
  if(!/^.+::.+$/.test(b.key))throw Error('Chave do combate inválida.');
  const reward=BATTLE_MONSTERS[b.enemyId];
  // XP and loot from same canonical monster; never from UI-supplied values.
  char.hp=integer(b.playerHp,0,maxClassicHp(char,c));char.mp=integer(b.playerMp,0,maxClassicMp(char));
  const wear=wearGear(char,b);
  const relicChargesSpent=settleRelic(char,b);
  const chargesSpent={weapon:settleInscription(char,b,'weapon'),armor:settleInscription(char,b,'armor')};
  char.alchemy.preparations=reconcileBattlePreparations(char.alchemy.preparations,b.preparations||[]);
  if(b.exposedToxin===4&&TOXIN_SOURCE.has(b.enemyId)){char.alchemy.field.toxin={power:4,remaining:60};record(char,'Peren foi intoxicado.');}
  if(b.exposedDisease==='febre_dos_esporos'&&['mob-fungo-violeta','mob-espeto-infectado'].includes(b.enemyId)&&!char.alchemy.field.disease){char.alchemy.field.disease={id:b.exposedDisease,elapsed:0};record(char,'Peren contraiu a febre dos esporos.');}
  const consumed=integer(b.potions,0,MAX_COUNT),before=char.bag['ger-pocao-restauradora']||0;
  if(consumed>before)throw Error('Poções do combate divergentes.');
  if(consumed===0)delete char.bag['ger-pocao-restauradora'];else char.bag['ger-pocao-restauradora']=consumed;
  const loot=alchemyLoot(b.enemyId,reward.drop);for(const [id,n] of Object.entries(loot)){add(char,id,n,c);rememberSource(char,c,id,'drop',regionFromSeed(next.worlds.activeSeed).id,b.enemyId);}char.gold+=mon.ouro;char.kills++;
  const find=relicDiscovery(char,regionFromSeed(next.worlds.activeSeed).id,b.enemyId);if(find){add(char,find,1,c);gainGear(char,find,1);char.relicFinds[find]=true;loot[find]=1;record(char,'Recuperou '+c.itensById[find].nome+' nas ruínas.');}
  if(registerHuntVictory(char,regionFromSeed(next.worlds.activeSeed).id,b.enemyId))record(char,'Objetivo de caça concluído. Retorne à facção contratante.');
  const levels=levelUp(char,c,mon.xp);char.skills.arcanismo+=4+integer(b.castPoints,0,Math.min(10000,(b.round||1)*15));
  result={type,monster:b.enemyId,gold:mon.ouro,xp:mon.xp,items:loot,levels,wear,chargesSpent,relicChargesSpent,key:b.key};
  record(char,`Venceu ${mon.nome}: +${mon.ouro} moedas, +${mon.xp} XP.`);
 }else if(type==='escape'){
  const b=command.battle;if(!['fled','lost'].includes(b?.status))throw Error('Retirada inválida.');
  const wear=wearGear(char,b);
  const relicChargesSpent=settleRelic(char,b);
  const chargesSpent={weapon:settleInscription(char,b,'weapon'),armor:settleInscription(char,b,'armor')};
  char.alchemy.preparations=reconcileBattlePreparations(char.alchemy.preparations,b.preparations||[]);
  if(b.exposedToxin===4&&TOXIN_SOURCE.has(b.enemyId)){char.alchemy.field.toxin={power:4,remaining:60};record(char,'Peren foi intoxicado.');}
  if(b.exposedDisease==='febre_dos_esporos'&&['mob-fungo-violeta','mob-espeto-infectado'].includes(b.enemyId)&&!char.alchemy.field.disease){char.alchemy.field.disease={id:b.exposedDisease,elapsed:0};record(char,'Peren contraiu a febre dos esporos.');}
  char.hp=b.status==='lost'?Math.max(24,Math.floor(maxClassicHp(char,c)*.5)):integer(b.playerHp,1,maxClassicHp(char,c));
  char.mp=b.status==='lost'?Math.max(12,Math.floor(maxClassicMp(char)*.5)):integer(b.playerMp,0,maxClassicMp(char));
  const remaining=integer(b.potions,0,MAX_COUNT),had=char.bag['ger-pocao-restauradora']||0;
  if(remaining>had)throw Error('Poções divergentes.');
  if(remaining===0)delete char.bag['ger-pocao-restauradora'];else char.bag['ger-pocao-restauradora']=remaining;
  char.skills.arcanismo+=integer(b.castPoints,0,Math.min(10000,(b.round||1)*15));
  result={type,status:b.status,wear,chargesSpent,relicChargesSpent,key:b.key||null};record(char,b.status==='fled'?'Escapou de uma batalha.':'Foi resgatado após uma derrota.');
 }else if(type==='usePreparation'){
  if(command.context!=='exploration')throw Error('Uso fora de combate exige contexto de exploração.');
  const matches=char.alchemy.preparations.filter(p=>p.id===command.id);
  if(matches.length!==1)throw Error('Preparado indisponível ou duplicado.');
  const prep=matches[0],restoration=prep.family==='pocao'&&prep.effects.every(e=>['restaurar_saude','restaurar_magia'].includes(e.id));
  const evaluated=prep.advanced===1&&!restoration?{character:applyFieldPreparation(char,prep,command.slot,maxClassicHp(char,c),maxClassicMp(char)),publicMessage:'Peren aplicou um preparado alquímico.'}:applyExplorationPreparation(char,command.id,maxClassicHp(char,c),maxClassicMp(char));
  if(evaluated.error)throw Error(evaluated.error);
  // A transação inteira (frascos, PV, PM, recibo) é gravada em uma revisão.
  char.hp=evaluated.character.hp;char.mp=evaluated.character.mp;
  char.alchemy=evaluated.character.alchemy;
  result={type,id:command.id,quantityConsumed:1,cost:{dailyActions:0},message:evaluated.publicMessage};
  record(char,evaluated.publicMessage);
 }else if(type==='refinePreparation'||type==='purifyPreparation'){
  if(command.context!=='city'||!c.cidadesById[char.city]?.estacoes?.includes('alquimia'))throw Error('Procure uma bancada alquímica na cidade.');
  const threshold=type==='purifyPreparation'?PURIFICATION_LEVEL:REFINEMENT_LEVEL;
  if(skillLevel(char.skills.alquimia)<threshold)throw Error('Requer Alquimia nível '+threshold+'.');
  const material='mat-agua-purificada';if((char.bag[material]||0)<1)throw Error('Requer água purificada.');
  const matches=char.alchemy.preparations.filter(p=>p.id===command.id);if(matches.length!==1)throw Error('Preparado indisponível.');
  const prep=processPreparation(matches[0],command);add(char,material,-1,c);char.skills.alquimia+=5;
  char.alchemy.preparations=char.alchemy.preparations.map(p=>p.id===prep.id?prep:p);
  result={type,id:prep.id,preparation:prep,cost:{items:1}};
  record(char,type==='purifyPreparation'?'Purificou um preparado.':'Refinou um preparado em '+prep.family+'.');
 }else if(type==='studyArcana'||type==='learnSpell'||type==='castField'){
  if(!['city','exploration'].includes(command.context))throw Error('Magia indisponível neste contexto.');
  const id=type==='studyArcana'?'study-arcana':String(command.id||'');
  const preview=magicActionPreview(char,c,id,{inCity:command.context==='city'});
  if(!preview?.allowed||preview.type!==type)throw Error(preview?.reason||'Ação mágica indisponível.');
  if(type==='studyArcana'){
   char.gold-=STUDY_COST;char.skills.arcanismo+=STUDY_POINTS;char.skills.escrita+=3;
   result={type,gold:STUDY_COST};record(char,'Estudou magia e os registros da cidade.');
  }else if(type==='learnSpell'){
   const spell=MAGIC_BY_ID[c.itensById[preview.id].magia];
   add(char,preview.id,-1,c);char.learned.push(spell.id);char.skills.arcanismo+=12;
   result={type,item:preview.id,spell:spell.id};record(char,'Aprendeu '+spell.name+'.');
  }else{
   const spell=MAGIC_BY_ID[id],gain=Math.min((healingAmount(spell)+spellHealingBonus(s.alchemy?.field)),maxClassicHp(char,c)-char.hp);
   char.mp-=spell.mana;char.hp+=gain;char.skills.arcanismo+=6+spell.level;
   result={type,spell:id,hpRecovered:gain,mana:spell.mana};record(char,'Conjurou '+spell.name+' e recuperou '+gain+' PV.');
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
 }else if(type==='brewPair'){
  if(!c.curadoria_ingredientes||!c.cidadesById[char.city]?.estacoes?.includes('alquimia'))
   throw Error('A mistura exige uma bancada alquímica e a curadoria canônica.');
  if(char.alchemy.preparations.length>=400)throw Error('Limite técnico de 400 preparados atingido. Use ou venda um frasco antes de misturar.');
  const mix=resolveAlchemyMix(c.curadoria_ingredientes,command.ingredients);
  for(const id of mix.ingredientIds)if((char.bag[id]||0)<1)throw Error('Ingredientes insuficientes.');
  // Experimentar é permitido sem estudar. O resultado vem exclusivamente
  // dos atributos canônicos, nunca de efeitos sugeridos pelo cliente/UI.
  for(const id of mix.ingredientIds)add(char,id,-1,c);
  // Consumir ingredientes e tempo, nunca ações diárias.
  char.skills.alquimia+=mix.valid?7:1;
  if(mix.valid){
    char.alchemy.known=discoverMix(char.alchemy.known,mix.effects);
    const identity=classifyMix(mix.effects);
    const prep={id:'preparo-'+String(next.revision+1),...identity,advanced:1,
      ingredients:mix.ingredientIds,effects:mix.effects,createdDay:char.day};
    char.alchemy.preparations=[...char.alchemy.preparations,prep];
    char.crafted++;
    result={type,valid:true,preparation:prep,cost:{dailyActions:0,items:mix.ingredientIds.length}};
    record(char,`Preparou uma mistura de ${mix.effects.map(e=>e.nome).join(', ')}.`);
  }else{
    char.alchemy.failed++;
    result={type,valid:false,ingredients:mix.ingredientIds,cost:{dailyActions:0,items:mix.ingredientIds.length}};
    record(char,'Experimentou ingredientes sem efeito compartilhado; mistura fracassada.');
  }
 }else if(type==='craft'){
  const rec=c.receitasById[command.id];if(craftRestriction(rec?.resultado))throw Error(craftRestriction(rec.resultado));if(!craftable(char,rec,c))throw Error('Faltam materiais, oficina ou proficiência.');
  for(const ing of rec.ingredientes)if(ing.quantidade!==0)add(char,ing.item,-ing.quantidade,c);
  add(char,rec.resultado,rec.quantidade,c);
  const gearSerial=char.gear.serial;
  if(equipmentSlot(c.itensById[rec.resultado]))gainGear(char,rec.resultado,rec.quantidade,Math.min(2,Math.floor(Math.max(0,skillLevel(char.skills[rec.pericia])-rec.nivel)/20)));
  char.crafted++;char.skills[rec.pericia]+=7+rec.nivel/3;
  result={type,item:rec.resultado,quantity:rec.quantidade,recipe:rec.id,...(char.gear.serial>gearSerial?{gearIds:char.gear.instances.filter(x=>Number(x.id.slice(5))>gearSerial).map(x=>x.id)}:{})};
  record(char,`Fabricou ${rec.quantidade}× ${c.itensById[rec.resultado].nome}.`);
 }else if(['studySigil','enchantGear','rechargeGear','disenchantGear'].includes(type)){
  if(next.worlds.clock.dimension!=='carcaca')throw Error('Oficina disponível apenas na Carcaça.');
  const q=arcaneQuote(char,c,command);if(!q?.allowed)throw Error(q?.reason||'Serviço arcano indisponível.');
  for(const [id,n] of Object.entries(q.materials))add(char,id,-n,c);
  char.gold-=q.gold;
  const x=char.gear.instances.find(x=>x.id===q.id);
  if(type==='studySigil')char.sigils.push(q.element);
  else if(type==='enchantGear')x.inscription={element:q.element,tier:q.tier,charges:TIERS[q.tier].charges};
  else if(type==='rechargeGear')x.inscription.charges=TIERS[q.tier].charges;
  else{char.sigils=normalizeSigils([...char.sigils,x.inscription.element]);delete x.inscription;}
  char.skills.encantamento+=type==='studySigil'?6:type==='enchantGear'?12:4;
  result={type,id:q.id,item:x?.itemId||q.id,element:q.element,tier:q.tier,service:q,cost:{gold:q.gold}};
  record(char,q.label+'.');
 }else if(type==='releaseCurse'){
  if(next.worlds.clock.dimension!=='carcaca')throw Error('Serviço disponível apenas na Carcaça.');const q=curseQuote(char,c);if(!q?.allowed||q.id!==command.id)throw Error(q?.reason||'Vínculo indisponível.');char.gold-=q.gold;currentRelic(char).curseReleased=true;result={type,id:q.id,service:q,cost:{gold:q.gold}};record(char,'Desfez o vínculo da Espada da Vingança.');
 }else if(type==='repairGear'||type==='upgradeGear'){
  if(next.worlds.clock.dimension!=='carcaca')throw Error('Oficina disponível apenas na Carcaça.');
  const q=gearServiceQuote(char,c,command.id,type);
  if(!q||!q.allowed)throw Error(q?.reason||'Equipamento indisponível.');
  const x=char.gear.instances.find(x=>x.id===q.id);char.gold-=q.gold;
  if(q.material)add(char,q.material,-q.quantity,c);
  if(type==='repairGear'){x.condition=100;delete x.wearRemainder;}else x.upgrade++;
  char.skills[q.skill]+=type==='repairGear'?3:8;
  result={type,item:x.itemId,id:x.id,condition:x.condition,upgrade:x.upgrade,service:q,cost:{gold:q.gold}};
  record(char,q.label+' '+c.itensById[x.itemId].nome+' · '+q.gold+' moedas.');
 }else if(type==='acceptProfessional'){
  const accepted=acceptProfessional(next,c,command);result={type,id:accepted.id,label:'Aceitou encomenda '+accepted.kind};
  record(char,result.label+' · prazo de 3 dias.');
 }else if(type==='cancelProfessional'||type==='deliverProfessional'){
  const q=professionalStatus(next,c);if(!q||q.id!==command.id||next.worlds.clock.dimension!=='carcaca')throw Error('Encomenda profissional indisponível.');
  if(type==='cancelProfessional'){
   closeProfessional(next,c,q,false);result={type,id:q.id,label:'Cancelou encomenda '+q.label};record(char,result.label+'.');
  }else{
   if(!q.allowed)throw Error(q.reason);
   const prep=q.kind==='alchemy'?q.preparations.find(x=>x.id===command.preparationId):null;
   if(q.kind==='alchemy'&&!prep)throw Error('Preparado não atende aos requisitos.');
   const reward=professionalReward(q,prep,c);if(char.gold+reward>MAX_GOLD)throw Error('Limite de ouro excedido.');
   if(q.kind==='craft'){
    add(char,q.itemId,-1,c);char.gear.instances=char.gear.instances.filter(x=>x.id!==q.gearId);
   }else if(q.recipeId){
    add(char,q.itemId,-q.quantity,c);
    if(q.gear){const delivered=new Set(q.gearIds);char.gear.instances=char.gear.instances.filter(x=>!delivered.has(x.id));}
   }else if(q.kind==='alchemy')char.alchemy.preparations=char.alchemy.preparations.filter(x=>x.id!==prep.id);
   else if(q.kind==='gather')add(char,q.itemId,-q.quantity,c);
   else for(const [id,n] of Object.entries(q.materials||{}))add(char,id,-n,c);
   result={type,id:q.id,label:q.label,service:{minutes:q.minutes},reward,completed:false,kind:q.kind,gearId:q.gearId,preparationId:prep?.id};
  }
 }else if(type==='researchSite'){
  const q=researchQuote(next,c,command.id);if(!q?.allowed)throw Error(q?.reason||'Pesquisa indisponível.');
  for(const [id,n] of Object.entries(q.materials))add(char,id,-n,c);
  result={type,id:q.id,label:q.label,site:q.site,stage:q.stage,service:q,completed:false,cost:{gold:0}};
 }else if(type==='urbanService'){
  const offer=urbanOffers(next,c,{maxHp:maxClassicHp(char,c),maxMp:maxClassicMp(char)}).find(x=>x.id===command.id);
  if(!offer||!offer.allowed)throw Error(offer?.reason||'Serviço indisponível nesta cidade.');
  char.gold-=offer.gold;
  if(offer.cure)char.alchemy.field[offer.cure]=null;
  if(offer.skill)char.urban.trainingDay=offer.day;
  result={type,id:offer.id,label:offer.label,service:offer,cost:{gold:offer.gold}};
  record(char,offer.label+' · '+offer.gold+' moedas · '+offer.minutes+' min.');
 }else if(['refuge','acceptHunt','claimHunt','cancelHunt'].includes(type)){
  if(next.worlds.clock.dimension!=='carcaca')throw Error('Serviço exige presença na Carcaça.');
  const p=normalizePoliticalGameplay(char.politicalGameplay);
  if(type==='refuge'){
   const offer=refugeOffer(next);if(!offer||offer.id!==command.id||offer.used)throw Error('Refúgio indisponível.');
   p.refuge[offer.factionId]=offer.day;result={type,factionId:offer.factionId,hp:offer.hp,rest:offer.rest};
   record(char,'Recebeu abrigo da resistência ou do pacto local.');
  }else if(type==='acceptHunt'){
   const offer=huntOffer(next,c);if(!offer||offer.id!==command.id)throw Error('Contrato indisponível.');
   p.contract={id:offer.id,factionId:offer.factionId,day:offer.day,done:false};result={type,id:offer.id,factionId:offer.factionId};record(char,'Aceitou contrato de caça: '+c.monstrosById[offer.enemy].nome+'.');
  }else{
   const t=huntStatus(char,c);if(!t||t.id!==command.id||t.city!==char.city)throw Error('Retorne à cidade contratante.');
   if(type==='claimHunt'){
    if(!t.done)throw Error('Objetivo ainda não concluído.');
    if(char.gold+t.gold>MAX_GOLD)throw Error('Limite de ouro excedido.');
    char.gold+=t.gold;p.claimed[t.factionId]=Math.floor(clockPosition(next.worlds.clock)/1440);result={type,id:t.id,gold:t.gold,factionId:t.factionId};
    record(char,'Recebeu '+t.gold+' moedas pelo contrato de caça.');
   }else{result={type,id:t.id,factionId:t.factionId};record(char,'Cancelou contrato de caça.');}
   p.contract=null;
  }char.politicalGameplay=p;
 }else if(type==='fulfillFactionService'){
  if(next.worlds.clock.dimension!=='carcaca')throw Error('Serviço político exige presença na Carcaça.');
  const offer=factionOffers(next,c).find(o=>o.id===command.id);
  if(!offer||offer.completed)throw Error('Serviço político indisponível ou já realizado.');
  if((char.bag[offer.itemId]||0)<offer.quantity)throw Error('Suprimentos insuficientes.');
  add(char,offer.itemId,-offer.quantity,c);
  const changes=completeFactionService(char,offer);
  result={type,id:offer.id,factionId:offer.factionId,items:{[offer.itemId]:offer.quantity},changes,gold:0};
  record(char,'Serviço político para '+offer.name+': '+Object.entries(changes).map(([id,n])=>factionName(id)+' '+(n>=0?'+':'')+n).join('; ')+'.');
 }else if(type==='fulfillOrder'){
  const order=dailyOrder(next,c,command.merchantId);
  if(!order||order.id!==command.id||order.completed)throw Error('Encomenda indisponível ou já entregue.');
  const city=c.cidadesById[char.city],merchant=city.mercadores.find(m=>m.id===order.merchantId);
  let gold,items={};
  if(order.kind==='item'){
   const item=c.itensById[order.itemId];
   if((char.bag[item.id]||0)<order.quantity)throw Error('Materiais insuficientes para a encomenda.');
   gold=Math.min(orderReward(order,null,c),purchasePrice(char,item,city)*order.quantity);
   add(char,item.id,-order.quantity,c);items[item.id]=order.quantity;
  }else{
   const prep=matchingPreparations(char,order).find(p=>p.id===command.preparationId);
   if(!prep)throw Error('Preparado incompatível com a encomenda.');
   gold=orderReward(order,prep,c);
   char.alchemy.preparations=char.alchemy.preparations.filter(p=>p.id!==prep.id);items[prep.id]=1;
  }
  if(char.gold+gold>MAX_GOLD)throw Error('Limite de ouro excedido.');
  char.gold+=gold;char.sales++;const trust=finishOrder(char,order,c);
  result={type,id:order.id,merchantId:merchant.id,gold,items,trust};
  record(char,'Concluiu encomenda de '+merchant.nome+' por '+gold+' moedas.');
 }else if(type==='buy'||type==='sell'||type==='sellPreparation'){
   const quote=marketQuote(next,c,command),row=merchantDay(next,quote.merchantId);
   if(type==='sellPreparation'){
    const prep=char.alchemy.preparations.find(x=>x.id===command.id);
    char.alchemy.preparations=char.alchemy.preparations.filter(x=>x.id!==prep.id);
    row.preparations++;char.gold+=quote.gold;char.sales++;
    record(char,'Vendeu preparado '+prep.effects.map(e=>e.nome||e.id).join(', ')+' por '+quote.gold+' moedas.');
   }else{
    const item=c.itensById[command.id],quantity=quote.quantity;
    add(char,item.id,type==='buy'?quantity:-quantity,c);
    if(equipmentSlot(item)){if(type==='buy')gainGear(char,item.id,quantity);else removeGear(char,item.id,quantity);}
    char.gold+=type==='buy'?-quote.gold:quote.gold;
    const counter=type==='buy'?row.bought:row.sold;
    counter[item.id]=(counter[item.id]||0)+quantity;
    if(type==='sell')char.sales+=quantity;
    else rememberSource(char,c,item.id,'merchant',char.city,quote.merchantId);
    record(char,(type==='buy'?'Comprou ':'Vendeu ')+quantity+'× '+item.nome+' por '+quote.gold+' moedas.');
   }
   next.worlds.market[quote.merchantId]=row;
   char.skills.comercio=quote.commercePoints;
   result={type,item:command.id,gold:quote.gold,quantity:quote.quantity,merchantId:quote.merchantId};
 }else if(type==='selectSeed'){
  const seed=String(command.seed||'');if(!/^[a-zA-Z0-9_-]{3,60}$/.test(seed)||dungeonForSeed(seed))throw Error('Seed inválida.');
  const region=regionFromSeed(seed),now=clockPosition(next.worlds.clock),prior=next.worlds.routes[region.id];
  if(region.id!==regionFromSeed(next.worlds.activeSeed).id||region.city!==char.city||dungeonForSeed(next.worlds.activeSeed))throw Error('Use a viagem regional para mudar de rota.');
  if(seed!==next.worlds.activeSeed&&old.revision>0&&routeRenewRemaining(prior,now)>0)throw Error('A nova rota estará disponível após 24 horas da Carcaça.');
  if(seed!==next.worlds.activeSeed){next.worlds.activeSeed=seed;next.worlds.routes[region.id]={seed,createdAt:now};}
  result={type,seed};
 }else if(type==='selectDungeon'){
  const d=dungeonForRegion(command.regionId),region=REGION_BY_ID[command.regionId];if(!d||!region||next.worlds.clock.dimension!=='carcaca')throw Error('Masmorra indisponível.');
  const crossing=borderQuote(char,region,command.travelMode??'regular');if(char.city!==region.city)crossing.minutes+=120+region.danger*60;char.gold-=crossing.gold;
  char.city=region.city;next.worlds.activeSeed=d.seed;result={type,seed:d.seed,regionId:d.regionId,label:d.name,crossing,cost:{gold:crossing.gold}};record(char,'Desceu a '+d.name+'.');
 }else if(type==='selectRegion'){
   const region=REGION_BY_ID[String(command.regionId||'')],seed=String(command.seed||'');
   if(!region||!c.cidadesById[region.city])throw Error('Região não cadastrada na Carcaça.');
   if(!/^[a-zA-Z0-9_-]{3,60}$/.test(seed)||!seed.startsWith(region.id+'-')||dungeonForSeed(seed))throw Error('Seed incompatível com a região.');
   // Recompute political crossing inside the atomic transaction.
   const crossing=borderQuote(char,region,command.travelMode??'regular');
   char.gold-=crossing.gold;
   if(crossing.inspection||crossing.mode==='clandestine')record(char,'Travessia '+crossing.mode+' · '+crossing.gold+' moedas · '+crossing.minutes+' min adicionais.');
   const routes=next.worlds.routes,previous=routes[region.id],now=clockPosition(next.worlds.clock);
   if(command.renew&&routeRenewRemaining(previous,now)>0)throw Error('A nova rota estará disponível após 24 horas da Carcaça.');
   const selected=previous&&!command.renew?previous.seed:seed;
   if(!previous||command.renew)routes[region.id]={seed:selected,createdAt:now};
   char.city=region.city;next.worlds.activeSeed=selected;
   result={type,regionId:region.id,city:region.city,seed:selected,revisited:Boolean(previous&&!command.renew),crossing,cost:{dailyActions:0,gold:crossing.gold}};
   record(char,'Viajou para '+region.name+'.');
  }else if(type==='equip'||type==='unequip'){
  if(command.context!=='exploration')throw Error('Troque equipamentos fora de combate.');
  if(char.hp<=0)throw Error('Peren está morto.');
  if(type==='equip'){
   const id=String(command.id||''),preview=equipmentPreview(char,c,id,command.instanceId);
   if(!preview?.allowed)throw Error(preview?.reason||'Este item não possui slot implementado.');
   add(char,id,-1,c);
   if(preview.old)add(char,preview.old,1,c);
   char.equip[preview.slot]=id;
   char.gear.active[preview.slot]=preview.instanceId;
   if(preview.slot==='relic'&&relicSpec(id)?.curse)currentRelic(char).curseReleased=false;
   delete char.alchemy.field.balms[preview.slot];
   result={type,item:id,slot:preview.slot,replaced:preview.old};
   record(char,'Equipou '+c.itensById[id].nome+'.');
  }else{
   const slot=String(command.slot||'');
   if(!['weapon','armor','relic'].includes(slot))throw Error('Slot inválido.');
   const old=char.equip[slot];if(!old)throw Error('Slot vazio.');if(slot==='relic'&&cursed(char))throw Error('Relíquia vinculada por maldição.');
   add(char,old,1,c);char.equip[slot]=null;char.gear.active[slot]=null;
   result={type,item:old,slot};
   record(char,'Desequipou '+c.itensById[old].nome+'.');
  }
  char.alchemy.field=normalizeField(char.alchemy.field,char.equip);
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
 const duration=['urbanService','repairGear','upgradeGear','studySigil','enchantGear','rechargeGear','disenchantGear','releaseCurse','researchSite','deliverProfessional'].includes(type)?result.service.minutes:result.type==='sleep'?result.hours*60:
  actionMinutes(type,type==='craft'?{...command,recipeLevel:c.receitasById[command.id]?.nivel}:type==='collect'?{...command,world:collectionWorld}:command)+(result.crossing?.minutes||0);
 if(duration>0){
  const beforeClock=clockPosition(next.worlds.clock),moved=advanceWorldClock(next.worlds.clock,duration);
  next.worlds.clock=moved.clock;
  if(moved.elapsed){
   const biology=advanceSurvival(char.survival,moved.elapsed,{sleeping:result.type==='sleep'||Boolean(result.service?.sleepHours),hp:char.hp,maximumHp:maxClassicHp(char,c)});
   char.survival=biology.survival;char.hp=biology.hp;
   const stageBefore=vampireStage(char.alchemy.field),pulse=advanceField(char.alchemy.field,char.equip,moved.elapsed);char.alchemy.field=pulse.field;
   if(char.survival.alive&&char.hp>0){char.hp=Math.min(maxClassicHp(char,c),char.hp+pulse.hp);char.mp=Math.min(maxClassicMp(char),char.mp+pulse.mp);char.hp=Math.max(0,char.hp-pulse.diseaseDamage-pulse.toxinDamage);if(char.hp===0){char.survival.alive=false;char.survival.causeOfDeath=pulse.toxinDamage?'intoxicação':'febre dos esporos';}}
   const relicHeal=advanceRelics(char,moved.elapsed,beforeClock,clockPosition(moved.clock));if(char.survival.alive&&char.hp>0)char.hp=Math.min(maxClassicHp(char,c),char.hp+relicHeal);
   if(vampireStage(pulse.field)>stageBefore)record(char,'Vampirismo avançou ao estágio '+vampireStage(pulse.field)+'.');
   char.fatigue=Math.round(100-char.survival.rest);
   char.day=Math.floor(clockPosition(moved.clock)/1440)-Math.floor(clockPosition(newWorldClock())/1440)+1;
   if((result.type==='sleep'||result.service?.sleepHours)&&char.survival.alive){
    const hours=result.hours||result.service.sleepHours;
    char.hp=Math.min(maxClassicHp(char,c),char.hp+Math.ceil(maxClassicHp(char,c)*.04*hours));
    char.mp=Math.min(maxClassicMp(char),char.mp+Math.ceil(maxClassicMp(char)*.06*hours));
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
 if(type==='deliverProfessional'){
  const q=professionalStatus(old,c);
  if(char.survival.alive&&char.hp>0){
   char.gold+=result.reward;char.skills.comercio=Math.min(500000,char.skills.comercio+4);
   if(['repair','upgrade'].includes(q.kind))char.skills.forja=Math.min(500000,char.skills.forja+(q.kind==='repair'?3:8));
   result.changes=closeProfessional(next,c,q,true);result.completed=true;char.contractCount++;
   record(char,'Concluiu '+q.label+' por '+result.reward+' moedas.');
  }else{closeProfessional(next,c,q,false);result.reward=0;}
 }
 if(type==='researchSite'){
  if(char.survival.alive&&char.hp>0){
   const q=result.service;for(const [skill,points] of Object.entries(q.points))char.skills[skill]=Math.min(500000,char.skills[skill]+points);
   if(q.element)char.sigils=normalizeSigils([...char.sigils,q.element]);
   if(q.reward)char.gold=Math.min(MAX_GOLD,char.gold+q.reward);
   result.completed=true;result.reward=q.reward||0;record(char,q.label+(q.reward?' · recebeu '+q.reward+' moedas.':'.'));
  }else key=null;
 }
 if(type==='urbanService'&&char.survival.alive&&char.hp>0){
  const offer=result.service;
  if(offer.hunger)char.survival.hunger=Math.min(100,char.survival.hunger+offer.hunger);
  if(offer.hp)char.hp=Math.min(maxClassicHp(char,c),char.hp+offer.hp);
  if(offer.mp)char.mp=Math.min(maxClassicMp(char),char.mp+offer.mp);
  if(offer.skill)char.skills[offer.skill]=Math.min(500000,char.skills[offer.skill]+offer.points);
 }
 if(type==='refuge'&&char.survival.alive&&char.hp>0){char.hp=Math.min(maxClassicHp(char,c),char.hp+result.hp);char.survival.rest=Math.min(100,char.survival.rest+result.rest);char.fatigue=Math.round(100-char.survival.rest);}
 result.cost={...result.cost,dailyActions:0,minutes:next.worlds.clock.dimension==='carcaca'?duration:0};
 result.date=erisianDate(next.worlds.clock).label;
 char.hp=Math.min(char.hp,maxClassicHp(char,c));char.mp=Math.min(char.mp,maxClassicMp(char));
 professionalProgress(next,c,command,result);
 if(key)next.ledger[key]=result;
 next.revision++;next.history=[...(next.history||[]),{rev:next.revision,type,description:result.type==='victory'?result.monster:['urbanService','researchSite','selectDungeon','acceptProfessional','deliverProfessional','cancelProfessional'].includes(type)?result.label:result.item||''}].slice(-80);
 return {next,result,applied:true};
}
/** Storage adapter. Commit verifies latest revision and atomically writes first. */
export function progressStorageKey(regionalPilot=false,reforged=false){
 const base=reforged?'peren_phaser_save_reforged_v1':PHASER_KEY;
 return regionalPilot==='calibrated'?base+'-calibrated-playtest':base;
}
export function createProgressBridge(storage,c,{verifyBattles=false,regionalPilot=false,reforged=false}={}){
 const key=progressStorageKey(regionalPilot,reforged);
 let env;const staged=storage.getItem(key);
 if(staged){env=checkEnvelope(JSON.parse(staged),c)}
 else{
  // Pré-alfa: nunca importar automaticamente progresso da edição clássica.
  // Dados e regras podem ser reaproveitados, mas o save é exclusivamente Phaser.
  env=newEnvelope(newClassicState(),c,M1HF_PREVIEW?'m1hf-preview':'new-game');
 }
 const read=()=>jsonCopy(env);
 const sync=()=>{const latest=storage.getItem(key);
  if(latest){const other=JSON.parse(latest);if(other.revision!==env.revision)throw Error('Progresso mudou em outra aba. Recarregue antes de salvar.');}
  else if(env.revision!==0)throw Error('Save Phaser foi removido por outra aba.');};
 function execute(command){sync();const tx=applyTransaction(env,command,c,{verifyBattles:verifyBattles||regionalPilot==='calibrated',regionalPilot});if(!tx.applied)return tx;
  storage.setItem(key,JSON.stringify(tx.next));env=tx.next;return tx;}
 return {
  read,key,regionalPilot,routeInfo:id=>{const route=env.worlds.routes?.[id]||(!dungeonForSeed(env.worlds.activeSeed)&&regionFromSeed(env.worlds.activeSeed).id===id?{seed:env.worlds.activeSeed,createdAt:clockPosition(env.worlds.clock)}:null);return route?{...route,remaining:routeRenewRemaining(route,clockPosition(env.worlds.clock))}:null},get state(){return env.character},get clock(){return {...env.worlds.clock}},get historicalFlags(){return {...env.worlds.historicalFlags}},get historicalEvents(){return [...env.worlds.eventLog]},get source(){return env.origin},combatProfile:()=>toCombatProfile(env,c,{regionalPilot}),
  committed:key=>Boolean(env.ledger[key]),collectedIds:seed=>recoveredIds(env,seed,'collect'),
  execute,export:()=>JSON.stringify(env,null,2),
  restore:text=>{const validated=checkEnvelope(JSON.parse(text),c);sync();
   // Treat import as a new revision, so old writes cannot silently overwrite this state.
   validated.revision=env.revision+1;storage.setItem(key,JSON.stringify(validated));env=validated;return read();},
  finishBattle:(b,actions)=>execute({type:b.status==='won'?'victory':'escape',battle:b,actions})
 };
}
