import {regionalCombatStats} from './regional-difficulty.js';
import {relicDamageFactor} from './relics.js';
import {alchemyLoot,ALCHEMY_LOOT} from './alchemy-sources.js';
/** Pure turn-combat engine (Phaser-independent). M1c is a safe sandbox, NOT the classic save. */
import {hashSeed} from './world.js';
import {SPELLS,healingAmount,addTimedEffect,tickTimedEffects} from './magic.js';
export {SPELLS} from './magic.js';
import {REGIONAL_BESTIARY,damageFactor} from './bestiary.js';
import {spendInscription} from './enchantments.js';
import {applyBattlePreparation,reconcileBattlePreparations} from './prepared-use.js';
import {applyAdvancedBattle,tickAlchemy,activePower,strikeCoating} from './advanced-alchemy.js';
import {fieldPower,balmPower,fieldSummary} from './field-alchemy.js';
import {elementalFactor,SPECIAL_ELEMENT,diseaseExposure} from './exploration-alchemy.js';
import {hpBonus,mpBonus,spellDamageBonus,spellHealingBonus,enemyManaLimit,enemyHpLimit,specialCost,TOXIN_SOURCE,ENEMY_LABELS} from './alchemy-mastery.js';

export const BATTLE_MONSTERS = Object.freeze({
 'mob-galho-infectado':{hp:24,attack:5,defense:1,xp:13,gold:8,drop:'ing-hanging-moss'},
 'mob-fungo-violeta':{hp:26,attack:5,defense:1,xp:15,gold:10,drop:'ing-imp-stool'},
 'mob-ettercap':{hp:51,attack:8,defense:2,xp:49,gold:38,drop:'ing-spider-egg'},
 ...REGIONAL_BESTIARY
});
export const BATTLE_REWARD_IDS = Object.freeze([...new Set([...Object.values(BATTLE_MONSTERS).map(m=>m.drop),...Object.values(ALCHEMY_LOOT).flat()])]);
export const defaultProfile = () => ({version:1,level:1,xp:0,gold:0,hp:114,mp:68,potions:3,preparations:[],kills:0,bag:{},claims:{},encounters:0});
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function maxHp(level){return 114+(level-1)*23}
export function maxMp(level){return 68+(level-1)*15}
export function encounterKey(seed,instanceId){return `${encodeURIComponent(String(seed))}::${encodeURIComponent(String(instanceId))}`}
export function newBattle(beast,profile,key){
 const m=BATTLE_MONSTERS[beast.type];if(!m)throw Error('Monster not supported: '+beast.type);
 if(!key||typeof key!=='string')throw Error('Battle requires a stable encounter key');
 const enemyBaseMana=m.special?12:0,stats=regionalCombatStats(m,profile.regionalDanger,profile.regionalCurve);
 return {key,enemyBaseHp:stats.hp,enemyBaseMana,enemyMana:enemyBaseMana,enemyId:beast.type,enemyName:beast.name,maxHp:stats.hp,hp:stats.hp,attack:stats.attack,defense:stats.defense,
   playerHp:clamp(profile.hp,1,profile.playerMaxHp||maxHp(profile.level)),playerMp:clamp(profile.mp,0,profile.playerMaxMp||maxMp(profile.level)),playerMaxHp:profile.playerMaxHp||maxHp(profile.level),playerMaxMp:profile.playerMaxMp||maxMp(profile.level),potions:profile.potions,preparations:(profile.preparations||[]).map(p=>({...p,effects:p.effects.map(e=>({...e})),ingredients:[...(p.ingredients||[])]})),playerAttack:profile.attack||null,playerDefense:profile.defense||null,learned:Array.isArray(profile.learned)?[...profile.learned]:null,
   weaponId:profile.weaponId||null,relic:profile.relic?{...profile.relic}:null,relicFind:beast.type==='mob-espectro'?profile.relicFind:null,gearIds:{...profile.gearIds},inscriptions:profile.inscriptions?JSON.parse(JSON.stringify(profile.inscriptions)):{},weaponWear:0,armorWear:0,field:profile.field?JSON.parse(JSON.stringify(profile.field)):{},vampireDay:profile.vampireDay===true,alchemyTimed:{},alchemyCoating:null,round:1,defending:false,frozen:0,burning:0,charged:false,timedEffects:{},castPoints:0,status:'active',log:['Uma ameaça da Carcaça se aproxima.'],lastEvent:'start'};
}
const sample=rng=>clamp(Number(rng()),0,0.999999);
export function stepBattle(battle,action,rng=Math.random){
 if(battle.status!=='active')return {state:battle,events:[],error:'Combate encerrado'};
 const b={...battle,log:[...battle.log],defending:false,lastEvent:action,preparations:[...(battle.preparations||[])]};
 let damage=0,effect='attack';const events=[];
 const roll=()=>sample(rng);
 if(action==='attack'){
   if(b.gearIds?.weapon)b.weaponWear=(b.weaponWear||0)+2;
   damage=(b.playerAttack?Math.max(8,Math.round(b.playerAttack*.62)):11)+Math.floor((b.round%3)*2)+Math.floor(roll()*7)+Math.max(activePower(b,'strength'),fieldPower(b.field,'strength'))+balmPower(b.field,'weapon')-(b.vampireDay?3:0);effect='physical';
 }else if(action==='relic:missiles'){
   if(b.relic?.itemId!=='dmg-varinha-de-misseis-magicos'||b.relic.charges<=0)return {state:battle,events:[],error:'Varinha equipada sem cargas.'};
   b.relic={...b.relic,charges:b.relic.charges-1};damage=15;effect='arcane';b.log.unshift('Varinha de Mísseis Mágicos · '+b.relic.charges+' cargas.');
 }else if(action.startsWith('spell:')){
   const sp=SPELLS.find(x=>x.id===action.slice(6));
   if(!sp)return {state:battle,events:[],error:'Magia desconhecida'};
   if(b.learned&&!b.learned.includes(sp.id))return {state:battle,events:[],error:'Peren ainda não aprendeu esta magia'};
   if(b.playerMp<sp.mana)return {state:battle,events:[],error:'Mana insuficiente'};
   if(sp.mode==='heal'&&b.playerHp>=b.playerMaxHp)return {state:battle,events:[],error:'Peren já está com vida máxima'};
   b.playerMp-=sp.mana;b.castPoints=(b.castPoints||0)+6+sp.level;effect=sp.effect;
   if(sp.mode==='heal'){const gain=Math.min(healingAmount(sp)+spellHealingBonus(b.field),b.playerMaxHp-b.playerHp);b.playerHp+=gain;b.log.unshift(sp.name+': recuperou '+gain+' PV.');}
   else if(sp.mode==='shield'){b.timedEffects=addTimedEffect(b.timedEffects,'arcane-armor',3);b.log.unshift('Armadura Arcana protege Peren por três rodadas.');}
   else damage=sp.power+7+Math.floor(roll()*6)+spellDamageBonus(b.field);
   if(effect==='ice'&&damageFactor(b.enemyId,'ice')>=1&&b.lastIceRound!==b.round-1){b.frozen=Math.max(b.frozen,1);b.lastIceRound=b.round;}
   if(effect==='fire'&&damageFactor(b.enemyId,'fire')>=1)b.burning=Math.max(b.burning,2);
 }else if(action==='defend'){
   b.defending=true;b.playerMp=Math.min(b.playerMaxMp,b.playerMp+4);effect='defend';
 }else if(action==='potion'){
   if(b.potions<=0)return {state:battle,events:[],error:'Nenhuma poção restante'};
   b.potions--;b.playerHp=Math.min(b.playerMaxHp,b.playerHp+36);effect='potion';
 }else if(action.startsWith('prepared:')){
   const id=action.slice('prepared:'.length),prep=b.preparations.find(p=>p.id===id);
   const advanced=prep?.advanced===1;
   const resolved=advanced&&!(prep.family==='pocao'&&prep.effects.every(e=>['restaurar_saude','restaurar_magia'].includes(e.id)))?applyAdvancedBattle(b,id):applyBattlePreparation(b,id);
   if(resolved.error)return{state:battle,events:[],error:resolved.error};
   Object.assign(b,resolved.state);
   b.log.unshift('Peren usa um preparado alquímico.');effect='prepared';
 }else if(action==='flee'){
   b.status='fled';b.log.unshift('Peren se afasta antes de ser encurralado.');events.push({kind:'flee'});
   return {state:b,events};
 }else return {state:battle,events:[],error:'Ação desconhecida'};
 if(damage>0){const vulnerability={fire:'weakFire',ice:'weakIce',lightning:'weakLightning',arcane:'weakArcane'}[effect];const factor=damageFactor(b.enemyId,effect)*(1+(vulnerability?activePower(b,vulnerability)*.08:0)),dealt=Math.max(1,Math.ceil((damage-Math.max(0,b.defense-activePower(b,'enemyDexterity')-activePower(b,'frenzy'))*.38)*factor));if(factor!==1)b.log.unshift(factor<1?'Resistência da criatura reduz o dano.':'Fraqueza da criatura amplifica o dano.');b.hp=Math.max(0,b.hp-dealt);events.push({kind:'hit',source:'player',damage:dealt,effect});b.log.unshift(`${b.enemyName} recebe ${dealt} de dano.`)}
 else events.push({kind:effect,source:'player'});
 if(action==='attack'&&damage>0&&b.hp>0){const sigil=spendInscription(b,'weapon');if(sigil){const weak={fire:'weakFire',ice:'weakIce',arcane:'weakArcane'}[sigil.element],extra=Math.max(0,Math.ceil(sigil.damage*damageFactor(b.enemyId,sigil.element)*(1+activePower(b,weak)*.08)));b.hp=Math.max(0,b.hp-extra);b.log.unshift('Inscrição '+sigil.element+': '+extra+' PV · '+b.inscriptions.weapon.charges+' cargas.');}}
 if(action==='attack'&&b.hp>0&&b.alchemyCoating){const poison=strikeCoating(b,poisonFactor(b.enemyId));Object.assign(b,poison.state);b.hp=Math.max(0,b.hp-poison.damage);if(poison.damage)b.log.unshift('Veneno: '+poison.damage+' de dano.');else if(poisonFactor(b.enemyId)===0)b.log.unshift('A criatura é imune ao veneno.');}
 if(b.hp===0){b.status='won';events.push({kind:'victory'});b.log.unshift('A ameaça caiu.');return {state:b,events};}
 if(b.burning>0){const burn=3;b.hp=Math.max(0,b.hp-burn);b.burning--;events.push({kind:'burn',damage:burn});if(b.hp===0){b.status='won';events.push({kind:'victory'});return {state:b,events}}}
 const ongoing=activePower(b,'enemyToxin')+activePower(b,'enemyDisease');
 if(ongoing>0){b.hp=Math.max(0,b.hp-ongoing);b.log.unshift('Condições do adversário: '+ongoing+' PV.');if(b.hp===0){b.status='won';events.push({kind:'victory'});return {state:b,events};}}
 if(b.paralyzed>0){b.paralyzed--;b.charged=false;b.log.unshift(b.enemyName+' está paralisado.');events.push({kind:'paralyzed'});}
 else if(b.frozen>0){b.frozen--;b.charged=false;b.log.unshift(`${b.enemyName} não consegue reagir ao gelo.`);events.push({kind:'frozen'});}
 else if(REGIONAL_BESTIARY[b.enemyId]?.special&&!b.charged&&b.round%3===2&&(b.enemyMana||0)>=specialCost&&!activePower(b,'fear')&&!activePower(b,'enemySlow')&&!activePower(b,'frenzy')){b.charged=true;b.log.unshift(b.enemyName+' prepara '+REGIONAL_BESTIARY[b.enemyId].special+'! Defenda-se ou interrompa com gelo.');events.push({kind:'charge',name:REGIONAL_BESTIARY[b.enemyId].special});}
 else{const powerful=b.charged===true&&(b.enemyMana||0)>=specialCost&&!activePower(b,'fear')&&!activePower(b,'enemySlow')&&!activePower(b,'frenzy');b.charged=false;if(powerful)b.enemyMana-=specialCost;const strike=Math.max(2,Math.floor((b.attack*.48+2+Math.floor(roll()*4))*(powerful?1.7:1)*(1+activePower(b,'frenzy')*.08)));const protectedStrike=Math.max(2,strike-Math.floor((b.playerDefense||0)*.22)-Math.max(activePower(b,'defense'),fieldPower(b.field,'defense'))-balmPower(b.field,'armor')-activePower(b,'enemyWeak')-activePower(b,'fear')-fieldPower(b.field,'dexterity'));const shielded=b.timedEffects?.['arcane-armor']>0?Math.ceil(protectedStrike*.5):protectedStrike;const damageType=powerful?(TOXIN_SOURCE.has(b.enemyId)?'poison':SPECIAL_ELEMENT[b.enemyId]||'physical'):'physical';let actual=Math.ceil((b.defending?Math.ceil(shielded*.48):shielded)*elementalFactor(b.field,damageType)*relicDamageFactor(b.relic,damageType));const ward=b.inscriptions?.armor;if(ward?.element===damageType&&ward.charges>0&&Math.ceil(actual*(1-(({minor:.25,major:.40}[ward.tier]||0)+(ward.affinity?.ward||0))))<actual){const sigil=spendInscription(b,'armor',damageType);if(sigil){actual=Math.ceil(actual*(1-sigil.ward));b.log.unshift('Proteção inscrita · '+b.inscriptions.armor.charges+' cargas.');}}if(powerful&&actual>0&&TOXIN_SOURCE.has(b.enemyId))b.exposedToxin=4;if(actual>0&&diseaseExposure(b.enemyId))b.exposedDisease=diseaseExposure(b.enemyId);if(actual>0&&damageType==='physical'&&b.gearIds?.armor)b.armorWear=(b.armorWear||0)+(powerful?3:1);b.playerHp=Math.max(0,b.playerHp-actual);b.log.unshift(`${b.enemyName} ${powerful?'desfere '+REGIONAL_BESTIARY[b.enemyId]?.special:'ataca'}: ${actual} PV.`);events.push({kind:'hit',source:'enemy',damage:actual,effect:damageType});}
 b.timedEffects=tickTimedEffects(b.timedEffects);
 const manaRegen=Math.max(0,2-activePower(b,'enemyManaRegen'));
 Object.assign(b,tickAlchemy(b));
 b.maxHp=enemyHpLimit(b,activePower);b.hp=Math.min(b.hp,b.maxHp);b.enemyMana=Math.min(enemyManaLimit(b,activePower),(b.enemyMana||0)+manaRegen);
 const previousField=b.field;b.field=ageBattleField(b.field);
 b.playerMaxHp-=hpBonus(previousField)-hpBonus(b.field);b.playerMaxMp-=mpBonus(previousField)-mpBonus(b.field);b.playerHp=Math.min(b.playerHp,b.playerMaxHp);b.playerMp=Math.min(b.playerMp,b.playerMaxMp);
 b.round++;
 if(b.playerHp===0){b.status='lost';events.push({kind:'defeat'});b.log.unshift('Peren cai diante da ameaça.');}
 return {state:b,events};
}
/** Atomic one-time settlement, keyed by region and instance. Never writes the classic save. */
export function settleBattle(profile,battle){
 if(battle.status!=='won')return {profile,reward:null,applied:false};
 if(profile.claims?.[battle.key])return {profile,reward:profile.claims[battle.key],applied:false};
 const source=BATTLE_MONSTERS[battle.enemyId];if(!source)throw Error('Unknown reward type');
 const reward={key:battle.key,monster:battle.enemyId,xp:source.xp,gold:source.gold,items:alchemyLoot(battle.enemyId,source.drop)};
 const next={...profile,claims:{...profile.claims,[battle.key]:reward},bag:{...profile.bag},hp:battle.playerHp,mp:battle.playerMp,potions:battle.potions,preparations:reconcileBattlePreparations(profile.preparations||[],battle.preparations||[]),level:profile.level,xp:profile.xp+source.xp,gold:profile.gold+source.gold,kills:profile.kills+1};
 for(const [id,n] of Object.entries(reward.items))next.bag[id]=(next.bag[id]||0)+n;
 let levels=0;while(next.level<200&&next.xp>=next.level*62&&levels<200){next.xp-=next.level*62;next.level++;levels++;next.hp=Math.min(maxHp(next.level),next.hp+23);next.mp=Math.min(maxMp(next.level),next.mp+15)}
 return {profile:next,reward:{...reward,levels},applied:true};
}
export function settleEscape(profile,battle){
 if(!['fled','lost'].includes(battle.status))return profile;
 if(battle.status==='lost')return {...profile,hp:Math.max(24,Math.floor(maxHp(profile.level)*.50)),mp:Math.max(12,Math.floor(maxMp(profile.level)*.50)),potions:battle.potions,preparations:reconcileBattlePreparations(profile.preparations||[],battle.preparations||[])};
 return {...profile,hp:Math.max(1,battle.playerHp),mp:battle.playerMp,potions:battle.potions,preparations:reconcileBattlePreparations(profile.preparations||[],battle.preparations||[])};
}
export function animationKey(action){return action.startsWith('spell:')?SPELLS.find(x=>x.id===action.slice(6))?.effect||'arcane':action}
/** A reproducible random stream used only for visuals/QA; no network or device time. */
export function battleRng(key){let s=hashSeed(key);return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}}

export function poisonFactor(id){const category=REGIONAL_BESTIARY[id]?.category;return ['elemental','constructo','morto-vivo'].includes(category)?0:damageFactor(id,'poison');}
function ageBattleField(field){const next={...field,timed:{},balms:{}};for(const group of ['timed','balms'])for(const [k,e] of Object.entries(field?.[group]||{}))if(e.remaining>2)next[group][k]={...e,remaining:e.remaining-2};return next;}
export function battleAlchemySummary(b){const labels={...ENEMY_LABELS,strength:'Força',defense:'Defesa',regenHp:'Regeneração PV',regenMp:'Regeneração PM',enemyWeak:'Inimigo enfraquecido',weakFire:'Inimigo vulnerável ao fogo',weakIce:'Inimigo vulnerável ao gelo',weakLightning:'Inimigo vulnerável à eletricidade',weakArcane:'Inimigo vulnerável à magia',weakPoison:'Inimigo vulnerável a veneno'};return [...(b.enemyBaseMana?['Mana inimiga '+b.enemyMana+'/'+enemyManaLimit(b,activePower)]:[]),...fieldSummary(b.field),...Object.entries(b.alchemyTimed||{}).map(([k,e])=>(labels[k]||k)+' +'+e.power+' · '+e.remaining+' rod.'),...(b.alchemyCoating?['Veneno na arma']:[]),...(b.vampireDay?['Luz diurna: −3 dano físico']:[])];}
