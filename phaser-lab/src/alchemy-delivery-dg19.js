/** DG19 — fictional delivery/settlement QA. Not part of live gameplay.
 * No damage executor, real attack, actual weapon coating or new timer.
 * DG18 remains the authority for temporary condition creation.
 */
import {DG18_SCHEMA,applyDG18,advanceDG18,internalDG18,visibleDG18} from './alchemy-conditions-dg18.js';
import {resolveDG16} from './alchemy-bench-dg16.js';
import {MODELS} from './alchemy-potency-dg17.js';
import {POISON_ROUTES,inspectPoisonRoute} from './poison-route-proposal.js';

export const DG19_SCHEMA='peren.dg19.QA_ONLY.v1';
export const FAILURE_POLICIES=Object.freeze(['preserve','consume_resolved']);
const copy=x=>JSON.parse(JSON.stringify(x));
const need=(x,m)=>{if(!x)throw Error(m)};
const own=(o,k)=>Object.hasOwn(o,k);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,50}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const rec=x=>x&&typeof x==='object'&&!Array.isArray(x);
function validate(s){
 need(s?.schema===DG19_SCHEMA&&s.lab?.schema===DG18_SCHEMA&&rec(s.ledger),'Estado DG19 inválido.');
 internalDG18(s.lab,'peren');
 internalDG18(s.lab,'qa-target');
}
export function createDG19(lab){
 const s={schema:DG19_SCHEMA,lab:copy(lab),ledger:{}};
 validate(s);return s;
}
function replay(s,k,fingerprint){
 if(!own(s.ledger,k))return null;
 need(s.ledger[k].fingerprint===fingerprint,'Colisão de transação.');
 return {next:s,applied:false,receipt:copy(s.ledger[k].receipt)};
}
function settle(next,k,fingerprint,receipt){
 next.ledger[k]={fingerprint,receipt:copy(receipt)};
 validate(next);return {next,applied:true,receipt};
}
function canonical(s,cur,combos,id){
 const p=s.lab.bench.preparations.find(p=>p.id===id);
 need(p?.provenance==='qa-dg16-v1'&&p.family===null&&p.potency===null&&p.duration===null,'Instância QA indisponível.');
 const m=resolveDG16(cur,combos,p.ingredients);
 need(m.valid&&JSON.stringify(m.effects)===JSON.stringify(p.effects)&&JSON.stringify(m.classification)===JSON.stringify(p.classification),'Composição divergente.');
 need(m.classification.kind!=='impuro','Mistura Impura bloqueada.');
 return m;
}
/** Public route overview is composition-independent; no hidden effect count.
 * Weapon coating remains research-only until equipment identity DG20.
 */
export function routeDirectoryDG19(){
 return [
  ...Object.entries(POISON_ROUTES).map(([route,v])=>({route,family:'veneno',contexts:[...v.contexts],status:route==='weapon_coating'?'research_only':'qa_scenario',playable:false})),
  {route:'self_tonic',family:'tonico',contexts:['combat','exploration'],status:'qa_scenario',playable:false}
 ];
}
export function attemptDG19(s,cur,combos,contracts,cmd){
 validate(s);
 need(key(cmd?.txId)&&typeof cmd.preparation==='string'&&['veneno','tonico'].includes(cmd.family)&&['combat','exploration'].includes(cmd.context)&&MODELS.includes(cmd.model)&&Number.isSafeInteger(cmd.referenceMinutes)&&cmd.referenceMinutes>=1&&cmd.referenceMinutes<=1440&&FAILURE_POLICIES.includes(cmd.failurePolicy),'Comando QA inválido.');
 need(['hit','miss','unresolved'].includes(cmd.delivery)&&['pass','resisted','unresolved','not_applicable'].includes(cmd.resistance)&&['granted','denied','unresolved','not_applicable'].includes(cmd.consent),'Resultado de cenário inválido.');
 const k='attempt:'+cmd.txId,fingerprint=JSON.stringify([cmd.preparation,cmd.family,cmd.route,cmd.context,cmd.target,cmd.model,cmd.referenceMinutes,cmd.failurePolicy,cmd.delivery,cmd.resistance,cmd.consent]);
 const old=replay(s,k,fingerprint);if(old)return old;
 const m=canonical(s,cur,combos,cmd.preparation);
 need(m.effects.every(e=>e.familia===cmd.family),'Semântica mista ou família incompatível.');
 if(cmd.family==='veneno'){
  need(own(POISON_ROUTES,cmd.route),'Via de veneno indefinida.');
  const route=POISON_ROUTES[cmd.route];
  need(route.contexts.includes(cmd.context),'Contexto incompatível.');
  // Research stays blocked, never consumes or equips an actual weapon.
  need(cmd.route!=='weapon_coating','Cobertura de arma pendente DG20.');
  need(cmd.target==='qa-target','Alvo QA incompatível.');
  const research=inspectPoisonRoute({family:cmd.family,effects:m.effects},{route:cmd.route,context:cmd.context,targetKind:'enemy',targetId:'qa-target'});
  need(research.status==='awaiting_authorial_rules'&&!research.ready,'Contrato de pesquisa incompatível.');
  need(cmd.consent===(cmd.route==='administered'?'granted':'not_applicable'),'Consentimento do cenário não resolvido.');
 }else{
  need(cmd.route==='self_tonic'&&cmd.target==='peren'&&cmd.consent==='granted','Autoadministração voluntária QA requerida.');
  need(cmd.delivery!=='miss','Resultado de entrega incompatível com autoadministração.');
 }
 // Restrict the laboratory to the exact condition executors inherited from DG18.
 // Other poison/tonic effects, including damage and vampirism, remain blocked.
 need(m.effects.every(e=>e.id===(cmd.family==='veneno'?'diminuir_forca':'invisibilidade')),'Efeito fora do recorte DG19.');
 need(cmd.delivery!=='unresolved'&&(cmd.delivery==='miss'?cmd.resistance==='not_applicable':['pass','resisted'].includes(cmd.resistance)),'Entrega ou resistência não resolvida.');
 // Dry-run the same DG18 gate even for failed delivery, to check actor,
 // stacking, contracts, origin and time before any possible debit.
 const accepted=applyDG18(s.lab,cur,combos,contracts,{txId:'dg19-'+cmd.txId,preparation:cmd.preparation,target:cmd.target,model:cmd.model,referenceMinutes:cmd.referenceMinutes,resistance:'pass'});
 need(accepted.applied,'Colisão de aplicação.');
 const outcome=cmd.delivery==='miss'?'missed':cmd.resistance==='resisted'?'resisted':'accepted';
 const next=copy(s);
 let consumed=0;
 if(outcome==='accepted'){
  next.lab=accepted.next;consumed=1;
 }else if(cmd.failurePolicy==='consume_resolved'){
  next.lab.bench.preparations=next.lab.bench.preparations.filter(p=>p.id!==cmd.preparation);consumed=1;
 }
 return settle(next,k,fingerprint,{outcome,consumed,conditionApplied:outcome==='accepted'});
}
export function advanceDG19(s,c,cmd){
 validate(s);need(key(cmd?.txId),'Identidade inválida.');
 const k='time:'+cmd.txId,fingerprint=JSON.stringify([cmd.minutes]),old=replay(s,k,fingerprint);if(old)return old;
 const t=advanceDG18(s.lab,c,{txId:'dg19-'+cmd.txId,minutes:cmd.minutes});
 need(t.applied,'Colisão de relógio.');
 const next=copy(s);next.lab=t.next;return settle(next,k,fingerprint,{elapsed:t.receipt.elapsed});
}
export function visibleDG19(s,target){validate(s);return visibleDG18(s.lab,target);}
export function publicDG19(result){
 return {applied:result?.applied===true,message:result?.applied===true?'Tentativa alquímica registrada no laboratório.':'Operação alquímica indisponível.'};
}
