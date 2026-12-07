/** DG30 provisional world-time regeneration. No combat activation, poison or resurrection.
 * Schedules are derived from settled source + receipt, never from a free-standing buff.
 */
import {marginalPowerEighths,validatePotency,POTENCY_PROVENANCES} from './alchemy-potency.js';
import {clockPosition} from './carcaca-time.js';
import {advanceSurvival} from './survival.js';
export const REGEN_MODEL='regen-preview-v1';
export const REGEN_INTERVAL=10, REGEN_DURATION=60;
const BASE=Object.freeze({regenerar_saude:24,regenerar_magia:12});
const need=(x,m)=>{if(!x)throw Error(m)};
export function regenerationPlan(p){
 if(!p?.effects?.some(e=>Object.hasOwn(BASE,e.id)))return null;
 need(POTENCY_PROVENANCES.includes(p.provenance)&&p.family==='pocao'&&p.classification?.kind!=='impuro'&&p.effects.every(e=>Object.hasOwn(BASE,e.id)),'Mistura com regeneração ainda indisponível para esta via.');
 validatePotency(p);
 return p.effects.map(e=>({id:e.id,total:Math.floor((BASE[e.id]*marginalPowerEighths(e.origens)+4)/8)}));
}
export function regenerationSchedules(env){
 const now=clockPosition(env.worlds.clock),rows=[];
 for(const [key,r] of Object.entries(env.ledger)){
  if(!Object.hasOwn(r||{},'regeneration'))continue;
  const g=r.regeneration,source=env.preparationRegistry?.records?.[r.id];
  need(key==='prepared-use:'+r.id&&r.type==='usePreparation'&&r.quantityConsumed===1&&source?.status==='settled'&&source.settlement?.domain==='exploration'&&source.settlement.reference===key,'Origem de regeneração divergente.');
  need(g&&g.model===REGEN_MODEL&&Number.isSafeInteger(g.start)&&g.start>=0&&g.start<=now&&g.end===g.start+REGEN_DURATION&&Object.keys(g).length===3,'Cronologia de regeneração divergente.');
  const plan=regenerationPlan(source.source);need(plan?.length,'Fonte de regeneração inválida.');
  for(const e of plan)rows.push({...e,source:r.id,start:g.start,end:g.end});
 }
 rows.sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id));
 const ends=new Map();
 for(const r of rows){need((ends.get(r.id)??-1)<=r.start,'Regenerações sobrepostas.');ends.set(r.id,r.end);}
 // A newly supported pure regeneration consumed in exploration must have a schedule.
 for(const [id,record] of Object.entries(env.preparationRegistry?.records||{})){
  if(record.settlement?.domain!=='exploration'||!record.source?.effects?.some(e=>Object.hasOwn(BASE,e.id)))continue;
  need(rows.some(r=>r.source===id),'Recibo de regeneração ausente.');
 }
 return rows;
}
export function activeRegeneration(env){
 const now=clockPosition(env.worlds.clock);
 return regenerationSchedules(env).filter(r=>r.start<=now&&r.end>now&&env.character.survival.alive&&env.character.hp>0).map(r=>({...r,remaining:r.end-now,frozen:env.worlds.clock.dimension!=='carcaca'}));
}
export function beginRegeneration(env,p){
 const plan=regenerationPlan(p);
 if(!plan)return null;
 need(env.worlds.clock.dimension==='carcaca','Regeneração exige passagem de tempo na Carcaça.');
 need(env.character.survival.alive&&env.character.hp>0,'Regeneração não revive Peren.');
 const active=activeRegeneration(env);
 need(!plan.some(e=>active.some(r=>r.id===e.id)),'Regeneração desta propriedade já está ativa.');
 // Activation completes after the existing two-minute use action.
 const start=clockPosition(env.worlds.clock)+2;
 return {model:REGEN_MODEL,start,end:start+REGEN_DURATION};
}
export function regenerationLabel(p){
 try{const rows=regenerationPlan(p);return rows?'Regeneração provisória: '+rows.map(r=>'+'+r.total+(r.id==='regenerar_saude'?' PV':' PM')).join(' · ')+' ao longo de 60 min (exploração)':'';}catch{return '';}
}
/** Process interval boundaries exactly once from absolute clock, including
 * the final tick. Biology precedes healing at each boundary; no revival.
 * Fractional total is distributed by cumulative integer rounding.
 */
export function advanceRegeneration(char,rows,from,to,{maximumHp,maximumMp,sleeping=false}){
 need(Number.isSafeInteger(from)&&Number.isSafeInteger(to)&&to>=from,'Intervalo de regeneração inválido.');
 const due=new Map(),count=REGEN_DURATION/REGEN_INTERVAL;
 for(const r of rows)for(let i=1;i<=count;i++){
  const at=r.start+i*REGEN_INTERVAL;if(at<=from||at>to)continue;
  const total=n=>Math.floor((r.total*n+count/2)/count);
  const tick={id:r.id,amount:total(i)-total(i-1)};
  if(!due.has(at))due.set(at,[]);due.get(at).push(tick);
 }
 let cursor=from;
 const biology=at=>{
  if(at===cursor)return;
  const b=advanceSurvival(char.survival,at-cursor,{sleeping,hp:char.hp,maximumHp});
  char.survival=b.survival;char.hp=b.hp;cursor=at;
 };
 for(const [at,ticks] of [...due].sort((a,b)=>a[0]-b[0])){
  biology(at);
  if(char.survival.alive&&char.hp>0)for(const t of ticks){
   if(t.id==='regenerar_saude')char.hp=Math.min(maximumHp,char.hp+t.amount);
   else char.mp=Math.min(maximumMp,char.mp+t.amount);
  }
 }
 biology(to);
}
