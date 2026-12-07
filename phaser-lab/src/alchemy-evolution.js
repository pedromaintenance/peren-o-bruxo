/** DG36 — explicit experimental permanent and progressive routes.
 * All state is derived from settled source receipts, never free-standing stats.
 * No canonical physiology, cure, or production release is implied.
 */
import {clockPosition} from './carcaca-time.js';
import {marginalPowerEighths,validatePotency,POTENCY_PROVENANCES} from './alchemy-potency.js';
export const EVOLUTION_MODEL='evolution-preview-v1';
export const VAMPIRE_THRESHOLDS=Object.freeze([60,120,180]);
const need=(x,m)=>{if(!x)throw Error(m)},now=e=>clockPosition(e.worlds.clock);
export function evolutionPlan(p){
 if(!p||!POTENCY_PROVENANCES.includes(p.provenance)||p.classification?.kind==='impuro'||p.effects?.length!==1)return null;
 const e=p.effects[0];
 try{
  validatePotency(p);
  const power=marginalPowerEighths(e.origens);
  if(e.id==='aumentar_forca'&&p.family==='pocao')return {kind:'elixir',effect:e.id,amount:power};
  if(e.id==='vampirismo'&&p.family==='tonico'&&p.ingredients.length===2&&p.ingredients.includes('ing-vampire-dust')&&p.ingredients.includes('ing-briar-heart'))return {kind:'vampirism',effect:e.id,powerEighths:power};
 }catch{}
 return null;
}
export function evolutionRecords(env){
 const rows=[],seen=new Set();
 for(const [key,r] of Object.entries(env.ledger)){
  if(!Object.hasOwn(r||{},'evolution'))continue;
  const e=r.evolution,src=env.preparationRegistry?.records?.[r.id],p=evolutionPlan(src?.source);
  need(p&&key==='prepared-use:'+r.id&&r.type===(p.kind==='elixir'?'applyElixir':'embraceVampirism')&&r.quantityConsumed===1&&src.status==='settled'&&src.settlement?.domain==='evolution'&&src.settlement.reference===key,'Origem de alteração alquímica divergente.');
  need(e&&Object.keys(e).length===6&&e.model===EVOLUTION_MODEL&&e.kind===p.kind&&e.target==='peren'&&e.end===null&&e.reversalPolicy==='locked_preview'&&Number.isSafeInteger(e.start)&&e.start>=0&&e.start<=now(env),'Contrato de alteração alquímica divergente.');
  need(!seen.has(p.kind),'Alteração permanente ou transformação duplicada.');seen.add(p.kind);
  rows.push({...p,source:r.id,start:e.start,end:null});
 }
 for(const [id,r] of Object.entries(env.preparationRegistry?.records||{}))if(r.settlement?.domain==='evolution')need(rows.some(x=>x.source===id),'Recibo de alteração alquímica ausente.');
 return rows;
}
export function permanentRows(env){
 return evolutionRecords(env).filter(r=>r.kind==='elixir').map(r=>({id:r.effect,stat:'attack',amount:r.amount,source:r.source,start:r.start,end:Infinity}));
}
export function vampireState(env){
 const row=evolutionRecords(env).find(r=>r.kind==='vampirism');
 if(!row)return {nature:'natural',stage:null,transitions:[],remaining:null,frozen:false};
 const t=now(env),transitions=VAMPIRE_THRESHOLDS.flatMap((v,i)=>row.start+v<=t?[{stage:i+1,at:row.start+v}]:[]);
 const stage=transitions.length;
 return {nature:stage===3?'vampiro':'transformacao_vampirica',stage,source:row.source,start:row.start,transitions,remaining:stage===3?null:row.start+VAMPIRE_THRESHOLDS[stage]-t,frozen:stage<3&&env.worlds.clock.dimension!=='carcaca'};
}
export function previewEvolution(env,id,kind){
 const p=env.character.alchemy.preparations.find(p=>p.id===id),plan=evolutionPlan(p);
 need(plan&&plan.kind===kind,'Preparado sem via de alteração disponível.');
 need(env.worlds.clock.dimension==='carcaca'&&env.character.survival.alive&&env.character.hp>0,'Alteração indisponível nesta dimensão ou condição.');
 need(p.effects.every(e=>e.origens.every(o=>env.character.alchemy.known[o.ingrediente]?.includes(e.id))),'Identificação integral requerida.');
 need(!evolutionRecords(env).some(r=>r.kind===kind),'Alteração equivalente já registrada.');
 // Confirmation binds exact source, route, revision and timeline, not a secret.
 const confirmation=JSON.stringify([EVOLUTION_MODEL,env.revision,env.preparationTimeline??0,p.id,p.ingredients,p.effects,p.potency,kind,'peren','locked_preview']);
 return {...plan,confirmation};
}
export function beginEvolution(env,cmd){
 const kind=cmd.type==='applyElixir'?'elixir':'vampirism';
 need(cmd.context==='exploration'&&cmd.target==='peren'&&cmd.confirmed===true,'Confirmação explícita de alteração requerida.');
 const plan=previewEvolution(env,cmd.id,kind);
 need(cmd.confirmation===plan.confirmation,'Confirmação de alteração divergente ou desatualizada.');
 return {model:EVOLUTION_MODEL,kind,target:'peren',start:now(env)+2,end:null,reversalPolicy:'locked_preview'};
}
