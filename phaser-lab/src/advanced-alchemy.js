
/** Cycle 06 experimental executor. Never silently drops an effect. */
import {mixIntensity} from './alchemy.js';
import {POISON_ENEMY,enemyManaLimit,enemyHpLimit} from './alchemy-mastery.js';
export const RULES=Object.freeze({
 ...Object.fromEntries(Object.entries(POISON_ENEMY).map(([id,kind])=>[id,{route:'coat',kind}])),
 medo:{route:'target',kind:'fear'},frenesi:{route:'target',kind:'frenzy'},
 restaurar_saude:{route:'drink',kind:'hp',amount:24},
 restaurar_magia:{route:'drink',kind:'mp',amount:12},
 aumentar_forca:{route:'drink',kind:'strength'},
 aumentar_defesa:{route:'drink',kind:'defense'},
 regenerar_saude:{route:'drink',kind:'regenHp'},
 regenerar_magia:{route:'drink',kind:'regenMp'},
 dano_saude:{route:'coat',kind:'poisonHp'},
 diminuir_forca:{route:'coat',kind:'enemyWeak'},
 fraqueza_fogo:{route:'coat',kind:'weakFire'},
 fraqueza_gelo:{route:'coat',kind:'weakIce'},
 fraqueza_eletricidade:{route:'coat',kind:'weakLightning'},
 fraqueza_magia:{route:'coat',kind:'weakArcane'},
 fraqueza_veneno:{route:'coat',kind:'weakPoison'},
 paralisia:{route:'target',kind:'paralyze'}
});
const familyRoute={pocao:'drink',veneno:'coat',tonico:'target'};
export function inspectAdvanced(prep,state){
 if(!prep||prep.advanced!==1)return {ok:false,error:'Preparo não pertence ao ciclo experimental.'};
 if(!Array.isArray(prep.effects)||!prep.effects.length||new Set(prep.effects.map(e=>e.id)).size!==prep.effects.length)return {ok:false,error:'Propriedades inválidas.'};
 if(prep.classification==='impure')return {ok:false,error:'Preparado Impuro: aplicação integral ainda não implementada.'};
 const route=familyRoute[prep.family];
 const effects=prep.effects.map(e=>({id:e.id,rule:RULES[e.id],power:mixIntensity(e)}));
 if(!route||effects.some(e=>!e.rule||e.rule.route!==route||e.power<2||e.power>6))return {ok:false,error:'Uma ou mais propriedades não têm aplicação integral nesta via.'};
 if(route==='coat'&&!state.weaponId)return {ok:false,error:'Equipe uma arma antes de impregná-la.'};
 if(route==='coat'&&state.alchemyCoating)return {ok:false,error:'A arma já possui uma dose de veneno.'};
 return {ok:true,route,effects};
}
export function applyAdvancedBattle(state,id){
 const matches=(state.preparations||[]).filter(p=>p.id===id);
 if(matches.length!==1||state.playerHp<=0)return {state,error:'Preparo indisponível.'};
 const check=inspectAdvanced(matches[0],state);
 if(!check.ok)return {state,error:check.error};
 const next={...state,alchemyTimed:{...state.alchemyTimed},preparations:state.preparations.filter(p=>p.id!==id)};
 if(check.route==='coat'){
  next.alchemyCoating={weaponId:state.weaponId,expires:state.round+3,effects:check.effects.map(e=>({kind:e.rule.kind,power:e.power}))};
 }else for(const {rule,power} of check.effects){
  if(rule.kind==='hp')next.playerHp=Math.min(state.playerMaxHp,next.playerHp+rule.amount);
  else if(rule.kind==='mp')next.playerMp=Math.min(state.playerMaxMp,next.playerMp+rule.amount);
  else if(rule.kind==='paralyze')next.paralyzed=Math.max(next.paralyzed||0,1);
  else if(rule.kind==='fear'||rule.kind==='frenzy')next.alchemyTimed[rule.kind]={power,remaining:3};
  else next.alchemyTimed[rule.kind]={power:Math.max(power,next.alchemyTimed[rule.kind]?.power||0),remaining:3};
 }
 return {state:next,route:check.route};
}
export function tickAlchemy(state){
 const timed={...state.alchemyTimed};const next={...state,alchemyTimed:timed};
 for(const [kind,e] of Object.entries(timed)){
  if(kind==='regenHp'&&next.playerHp>0)next.playerHp=Math.min(next.playerMaxHp,next.playerHp+e.power);
  if(kind==='regenMp')next.playerMp=Math.min(next.playerMaxMp,next.playerMp+e.power);
  if(e.remaining<=1)delete timed[kind];else timed[kind]={...e,remaining:e.remaining-1};
 }
 if(next.alchemyCoating&&next.round>=next.alchemyCoating.expires)next.alchemyCoating=null;
 return next;
}
export const activePower=(s,kind)=>s.alchemyTimed?.[kind]?.remaining>0?s.alchemyTimed[kind].power:0;
export function strikeCoating(state,resistance=1){
 const coating=state.alchemyCoating;
 if(!coating||coating.weaponId!==state.weaponId||state.round>coating.expires)return {state,damage:0};
 const next={...state,alchemyCoating:null,alchemyTimed:{...state.alchemyTimed}};
 let damage=0;
 for(const e of coating.effects){
  if(e.kind==='poisonHp'){damage+=Math.floor(e.power*3*resistance*(1+activePower(state,'weakPoison')*.08));if(resistance>0)next.alchemyTimed.enemyToxin={power:Math.max(activePower(state,'enemyToxin'),Math.ceil(e.power*resistance)),remaining:3};}
  else if(e.kind==='drainMana'&&resistance>0)next.enemyMana=Math.max(0,(next.enemyMana||0)-Math.ceil(3*e.power*resistance));
  else if((e.kind==='enemyWeak'||e.kind.startsWith('weak')||e.kind.startsWith('enemy'))&&resistance>0)next.alchemyTimed[e.kind]={power:Math.max(activePower(state,e.kind),Math.ceil(e.power*resistance)),remaining:3};
 }
 if(Number.isFinite(next.enemyMana))next.enemyMana=Math.min(next.enemyMana,enemyManaLimit(next,activePower));
 if(Number.isFinite(next.hp)){next.maxHp=enemyHpLimit(next,activePower);next.hp=Math.min(next.hp,next.maxHp);}
 return {state:next,damage};
}
