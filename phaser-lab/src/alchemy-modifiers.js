/** DG31: provisional temporary modifiers, derived from settled flask receipts.
 * Never persist derived stats or change XP. Physical strength uses the existing
 * attack projection only; no new ability-score system or carrying rules.
 */
import {marginalPowerEighths,validatePotency,POTENCY_PROVENANCES} from './alchemy-potency.js';
import {permanentRows} from './alchemy-evolution.js';
import {clockPosition} from './carcaca-time.js';
export const MODIFIER_MODEL='modifier-preview-v1',MODIFIER_DURATION=60;
export const RULES=Object.freeze({
 aumentar_forca:{stat:'attack',base:8,label:'Força (ataque)'},
 aumentar_defesa:{stat:'defense',base:6,label:'Defesa'},
 aumentar_saude:{stat:'maxHp',base:20,label:'Saúde máxima'},
 aumentar_magia:{stat:'maxMp',base:12,label:'Magia máxima'},
 aumentar_ferraria:{stat:'forja',base:6,label:'Ferraria'},
 aumentar_encantamento:{stat:'encantamento',base:6,label:'Encantamento'},
 resistencia_fogo:{stat:'resist_fire',base:40,label:'Resistência a Fogo',percent:true},
 resistencia_gelo:{stat:'resist_ice',base:40,label:'Resistência a Gelo',percent:true},
 resistencia_magia:{stat:'resist_arcane',base:40,label:'Resistência à Magia (arcano)',percent:true},
 velocidade:{stat:'travel_speed',base:40,label:'Velocidade',percent:true,family:'tonico'},
 visao_a_distancia:{stat:'field_vision',base:40,label:'Visão a distância',percent:true,family:'tonico'},
 invisibilidade:{stat:'invisible',base:1,label:'Invisibilidade',binary:true,family:'tonico'}
});
const need=(x,m)=>{if(!x)throw Error(m)};
const MODIFIERS=Symbol('derived temporary modifiers');
export function modifierPlan(p){
 if(!p?.effects?.some(e=>Object.hasOwn(RULES,e.id)))return null;
 need(POTENCY_PROVENANCES.includes(p.provenance)&&p.classification?.kind!=='impuro'&&p.effects.every(e=>Object.hasOwn(RULES,e.id)&&p.family===(RULES[e.id].family||'pocao')),'Mistura com modificador ainda indisponível para esta via.');
 validatePotency(p);
 return p.effects.map(e=>({id:e.id,stat:RULES[e.id].stat,amount:RULES[e.id].binary?1:Math.floor((RULES[e.id].base*marginalPowerEighths(e.origens)+4)/8)}));
}
export function modifierSchedules(env){
 const now=clockPosition(env.worlds.clock),rows=[];
 for(const [key,r] of Object.entries(env.ledger)){
  if(!Object.hasOwn(r||{},'modifier'))continue;
  const g=r.modifier,source=env.preparationRegistry?.records?.[r.id];
  need(key==='prepared-use:'+r.id&&r.type==='usePreparation'&&r.quantityConsumed===1&&source?.status==='settled'&&source.settlement?.domain==='exploration'&&source.settlement.reference===key,'Origem de modificador divergente.');
  need(g&&g.model===MODIFIER_MODEL&&Number.isSafeInteger(g.start)&&g.start>=0&&g.start<=now&&g.end===g.start+MODIFIER_DURATION&&Object.keys(g).length===3,'Cronologia de modificador divergente.');
  const plan=modifierPlan(source.source);need(plan?.length,'Fonte de modificador inválida.');
  for(const e of plan)rows.push({...e,source:r.id,start:g.start,end:g.end});
 }
 rows.sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id));
 const ends=new Map();
 for(const r of rows){need((ends.get(r.stat)??-1)<=r.start,'Modificadores sobrepostos.');ends.set(r.stat,r.end);}
 for(const [id,record] of Object.entries(env.preparationRegistry?.records||{})){
  if(record.settlement?.domain!=='exploration'||!record.source?.effects?.some(e=>Object.hasOwn(RULES,e.id)))continue;
  need(rows.some(r=>r.source===id),'Recibo de modificador ausente.');
 }
 for(const permanent of permanentRows(env))need(!rows.some(r=>r.stat===permanent.stat&&r.end>permanent.start),'Conflito entre alteração permanente e modificador temporário.');
 return rows;
}
export function activeModifiers(env){
 const now=clockPosition(env.worlds.clock);
 return modifierSchedules(env).filter(r=>r.start<=now&&r.end>now&&env.character.survival.alive&&env.character.hp>0).map(r=>({...r,label:RULES[r.id].label,...(RULES[r.id].percent?{percent:true}:{}),...(RULES[r.id].binary?{binary:true}:{}),remaining:r.end-now,frozen:env.worlds.clock.dimension!=='carcaca'}));
}
export function beginModifier(env,p){
 const plan=modifierPlan(p);if(!plan)return null;
 need(env.worlds.clock.dimension==='carcaca','Modificador exige passagem de tempo na Carcaça.');
 need(env.character.survival.alive&&env.character.hp>0,'Modificador não revive Peren.');
 const active=[...activeModifiers(env),...permanentRows(env)];
 need(!plan.some(e=>active.some(r=>r.stat===e.stat)),'Modificador desta característica já está ativo.');
 const start=clockPosition(env.worlds.clock)+2;
 return {model:MODIFIER_MODEL,start,end:start+MODIFIER_DURATION};
}
export function modifierLabel(p){
 try{const plan=modifierPlan(p);return plan?'Modificador provisório: '+plan.map(r=>RULES[r.id].label+(RULES[r.id].binary?'':' +'+r.amount+(RULES[r.id].percent?'%':''))).join(' · ')+' por 60 min':'';}catch{return '';}
}
export function setModifierProjection(char,rows,at){
 delete char[MODIFIERS];
 if(!char.survival?.alive||char.hp<=0)return char;
 const values={};for(const r of rows)if(r.start<=at&&at<r.end)values[r.stat]=r.amount;
 if(Object.keys(values).length)char[MODIFIERS]=Object.freeze(values);
 return char;
}
export const modifierBonus=(char,stat)=>char[MODIFIERS]?.[stat]||0;
export function projectedCharacter(env){return setModifierProjection({...env.character},[...modifierSchedules(env),...permanentRows(env)],clockPosition(env.worlds.clock));}
export function clearModifierProjection(char){delete char[MODIFIERS];}
