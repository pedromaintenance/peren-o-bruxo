/** DG34: fictional, battle-local hostile flask prototype. No world/NPC poison,
 * coating, real substances, enemy mana pool, disease or permanent state.
 */
import {marginalPowerEighths,validatePotency,POTENCY_PROVENANCES} from './alchemy-potency.js';
export const HOSTILE_MODEL='hostile-flask-preview-v1';
export const HOSTILE_RULES=Object.freeze({
 dano_saude:{family:'veneno',kind:'damage',base:24},
 fraqueza_fogo:{family:'veneno',kind:'weakness',type:'fire',base:40,rounds:3},
 fraqueza_gelo:{family:'veneno',kind:'weakness',type:'ice',base:40,rounds:3},
 fraqueza_magia:{family:'veneno',kind:'weakness',type:'arcane',base:40,rounds:3},
 diminuir_forca:{family:'veneno',kind:'attack',base:30,rounds:3},
 paralisia:{family:'tonico',kind:'paralysis',base:1,rounds:1}
});
export function inspectHostilePreparation(p){
 if(!p||typeof p.id!=='string'||!POTENCY_PROVENANCES.includes(p.provenance)||p.classification?.kind==='impuro'||!Array.isArray(p.effects)||!p.effects.length||
    new Set(p.effects.map(e=>e?.id)).size!==p.effects.length||!p.effects.every(e=>Object.hasOwn(HOSTILE_RULES,e?.id)&&HOSTILE_RULES[e.id].family===p.family))
  return {ok:false,error:'Preparado sem via hostil disponível.'};
 try{
  validatePotency(p);
  return {ok:true,plan:p.effects.map(e=>{const r=HOSTILE_RULES[e.id];return {id:e.id,...r,amount:r.kind==='paralysis'?1:Math.floor((r.base*marginalPowerEighths(e.origens)+4)/8)};})};
 }catch{return {ok:false,error:'Composição ou potência hostil inválida.'};}
}
export function hostileOutcome(hitRoll,resistRoll){
 if(!Number.isInteger(hitRoll)||hitRoll<0||hitRoll>99||!(resistRoll===null||Number.isInteger(resistRoll)&&resistRoll>=0&&resistRoll<=99))throw Error('Rolagem hostil inválida.');
 if(hitRoll>=80){if(resistRoll!==null)throw Error('Rolagem de resistência inesperada.');return 'miss';}
 if(resistRoll===null)throw Error('Rolagem de resistência ausente.');
 return resistRoll<25?'resisted':'hit';
}
export const activeHostile=b=>(b.hostileConditions||[]).filter(r=>r.untilRound>b.round);
export function hostileWeaknessFactor(b,type){
 const r=activeHostile(b).find(r=>r.kind==='weakness'&&r.type===type);return 1+(r?.amount||0)/100;
}
export function hostileAttackFactor(b){
 const r=activeHostile(b).find(r=>r.kind==='attack');return 1-(r?.amount||0)/100;
}
export const hostileParalyzed=b=>activeHostile(b).some(r=>r.kind==='paralysis');
export function applyHostileFlask(b,id,roll){
 const p=b.preparations?.find(p=>p.id===id),checked=inspectHostilePreparation(p);
 if(!checked.ok)return {state:b,error:checked.error};
 if(b.status!=='active'||b.hp<=0||b.playerHp<=0||!b.key||!b.enemyId)return {state:b,error:'Alvo de combate indisponível.'};
 const current=activeHostile(b);
 if(checked.plan.some(r=>r.kind!=='damage'&&current.some(x=>x.id===r.id)))return {state:b,error:'Propriedade hostil já está ativa.'};
 const hitRoll=Math.floor(roll()*100),resistRoll=hitRoll>=80?null:Math.floor(roll()*100),outcome=hostileOutcome(hitRoll,resistRoll);
 const receipt={model:HOSTILE_MODEL,id,target:b.key,enemyId:b.enemyId,round:b.round,hitRoll,resistRoll,outcome};
 const next={...b,preparations:b.preparations.filter(p=>p.id!==id),preparedSpent:[...(b.preparedSpent||[]),id],hostileReceipts:[...(b.hostileReceipts||[]),receipt],hostileConditions:[...current]};
 const events=[];
 if(outcome==='hit'){
  for(const r of checked.plan){
   if(r.kind==='damage'){const damage=Math.min(next.hp,r.amount);next.hp-=damage;events.push({kind:'hit',source:'player',damage,effect:'poison'});}
   else next.hostileConditions.push({...r,source:id,untilRound:b.round+r.rounds+(r.kind==='weakness'?1:0)});
  }
 }
 events.push({kind:'hostile',source:'player',outcome});
 return {state:next,events,outcome};
}
/** Validate evidence, not a cryptographic proof or a replay of combat RNG. */
export function validateHostileReceipts(original,spent,battle){
 const expected=spent.filter(id=>inspectHostilePreparation(original.find(p=>p.id===id)).ok);
 const rows=battle.hostileReceipts??[];
 if(!Array.isArray(rows)||rows.length!==expected.length||new Set(rows.map(r=>r?.id)).size!==rows.length)throw Error('Recibo hostil de combate divergente.');
 let priorRound=0;
 for(const r of rows){
  if(!r||Object.keys(r).length!==8||r.model!==HOSTILE_MODEL||!expected.includes(r.id)||r.target!==battle.key||r.enemyId!==battle.enemyId||!Number.isSafeInteger(r.round)||r.round<=priorRound||!Number.isSafeInteger(battle.round)||r.round>battle.round||r.outcome!==hostileOutcome(r.hitRoll,r.resistRoll))throw Error('Recibo hostil de combate divergente.');
  priorRound=r.round;
 }
 return rows;
}
