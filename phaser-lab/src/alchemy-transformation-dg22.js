/** DG22 — fictional progressive transformation QA, not live gameplay.
 * Canon: vampirism can culminate in becoming a vampire over time.
 * No canonical timeline, biological consequences, cure or combat bonus inferred.
 */
import {DG21_SCHEMA,advanceDG21,visibleDG21} from './alchemy-permanence-dg21.js';
import {resolveDG16} from './alchemy-bench-dg16.js';
import {compareModels,MODELS} from './alchemy-potency-dg17.js';
import {clockPosition} from './carcaca-time.js';
export const DG22_SCHEMA='peren.dg22.QA_ONLY.v1';
export const REVERSAL_POLICIES=Object.freeze(['locked_qa','before_terminal_qa','any_stage_qa']);
const need=(x,m)=>{if(!x)throw Error(m)};
const own=(o,k)=>Object.hasOwn(o,k);
const rec=x=>x&&typeof x==='object'&&!Array.isArray(x);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,30}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const copy=x=>JSON.parse(JSON.stringify(x));
const lab=s=>s.permanence.equipment.delivery.lab;
const now=s=>clockPosition(lab(s).bench.envelope.worlds.clock);
const active=x=>x.reversedAt===null;
function thresholdsValid(a){return Array.isArray(a)&&a.length===3&&a.every((v,i)=>Number.isSafeInteger(v)&&v>=1&&v<=525600&&(i===0||v>a[i-1]));}
function transitions(x,t){
 const stop=x.reversedAt===null?t:x.reversedAt;
 return x.thresholds.flatMap((v,i)=>x.start+v<=stop?[{stage:i+1,at:x.start+v}]:[]);
}
function stage(x,t){return transitions(x,t).length;}
function validate(s,equipment){
 need(s?.schema===DG22_SCHEMA&&s.permanence?.schema===DG21_SCHEMA&&Array.isArray(s.episodes)&&rec(s.ledger),'Estado DG22 inválido.');
 visibleDG21(s.permanence,equipment);
 const t=now(s),l=lab(s);
 need(new Set(s.episodes.map(x=>x.id)).size===s.episodes.length&&new Set(s.episodes.map(x=>x.source?.id)).size===s.episodes.length,'Identidade ou fonte duplicada.');
 need(s.episodes.filter(active).length<=1,'Transformação duplicada.');
 for(const x of s.episodes){
  need(x.target==='peren'&&x.effect==='vampirismo'&&x.source?.provenance==='qa-dg16-v1'&&!l.bench.preparations.some(p=>p.id===x.source.id)&&!l.conditions.some(c=>c.source===x.source.id)&&!s.permanence.equipment.treatments.some(p=>p.source.id===x.source.id)&&!s.permanence.changes.some(p=>p.source.id===x.source.id),'Fonte de transformação inválida.');
  need(Number.isSafeInteger(x.start)&&x.start<=t&&x.end===null&&thresholdsValid(x.thresholds)&&MODELS.includes(x.model)&&Number.isSafeInteger(x.powerEighths)&&x.powerEighths>0&&REVERSAL_POLICIES.includes(x.reversalPolicy),'Contrato progressivo inválido.');
  need(x.reversedAt===null||Number.isSafeInteger(x.reversedAt)&&x.reversedAt>=x.start&&x.reversedAt<=t&&x.reversalPolicy!=='locked_qa'&&(x.reversalPolicy!=='before_terminal_qa'||stage(x,t)<3),'Reversão inválida.');
  need(JSON.stringify(x.transitions)===JSON.stringify(transitions(x,t)),'Histórico progressivo divergente.');
 }
}
export function createDG22(permanence,equipment){
 const s={schema:DG22_SCHEMA,permanence:copy(permanence),episodes:[],ledger:{}};
 validate(s,equipment);return s;
}
function alive(s){const c=lab(s).bench.envelope.character;need(c.survival?.alive===true&&c.hp>0,'Peren indisponível.');}
function replay(s,k,f){
 if(!own(s.ledger,k))return null;
 need(s.ledger[k].fingerprint===f,'Colisão de transação.');
 return {next:s,applied:false,receipt:copy(s.ledger[k].receipt)};
}
function settle(s,equipment,k,f,receipt){
 s.ledger[k]={fingerprint:f,receipt:copy(receipt)};validate(s,equipment);return {next:s,applied:true,receipt};
}
function plan(s,equipment,cur,combos,contracts,cmd){
 validate(s,equipment);alive(s);
 need(cmd?.vehicle==='transformacao_qa'&&cmd.target==='peren'&&cmd.context==='exploration'&&typeof cmd.preparation==='string'&&thresholdsValid(cmd.thresholds)&&MODELS.includes(cmd.model)&&REVERSAL_POLICIES.includes(cmd.reversalPolicy),'Cenário progressivo inválido.');
 need(['pass','resisted','unresolved'].includes(cmd.resistance),'Resistência explícita requerida.');
 need(!s.episodes.some(active),'Transformação já ativa; acumulação não definida.');
 const p=lab(s).bench.preparations.find(p=>p.id===cmd.preparation);
 need(p?.provenance==='qa-dg16-v1'&&p.family===null&&p.potency===null&&p.duration===null,'Preparado fora do laboratório.');
 const m=resolveDG16(cur,combos,p.ingredients);
 need(m.valid&&JSON.stringify(m.effects)===JSON.stringify(p.effects)&&JSON.stringify(m.classification)===JSON.stringify(p.classification),'Composição divergente.');
 need(m.classification.kind!=='impuro'&&m.effects.length===1&&m.effects[0].id==='vampirismo','Lote fora do recorte progressivo.');
 need(contracts?.schema==='peren.dg07.persistencia.v1'&&Array.isArray(contracts.records)&&contracts.records.filter(r=>r.id==='vampirismo').length===1&&contracts.records.find(r=>r.id==='vampirismo')?.aprovacao_autoral===false,'Contrato DG07 indisponível.');
 const e=m.effects[0],knowledge=lab(s).bench.envelope.character.alchemy.known;
 need(e.origens.every(o=>knowledge[o.ingrediente]?.includes(e.id)),'Identificação integral requerida.');
 const powerEighths=compareModels(e.origens,'indefinido').models[cmd.model].powerEighths;
 const confirmation=JSON.stringify([p.id,p.ingredients,p.effects,p.classification,cmd.vehicle,cmd.target,cmd.context,cmd.thresholds,cmd.model,cmd.reversalPolicy,cmd.resistance]);
 return {p,powerEighths,confirmation};
}
export function previewDG22(s,equipment,cur,combos,contracts,cmd){
 try{const q=plan(s,equipment,cur,combos,contracts,cmd);return {ready:true,progressive:true,terminalPersistent:true,thresholds:[...cmd.thresholds],reversalPolicy:cmd.reversalPolicy,confirmation:q.confirmation};}
 catch{return {ready:false,message:'Transformação indisponível no laboratório.'};}
}
export function exposeDG22(s,equipment,cur,combos,contracts,cmd){
 validate(s,equipment);need(key(cmd?.txId)&&typeof cmd.confirmation==='string','Confirmação explícita requerida.');
 const k='expose:'+cmd.txId,f=JSON.stringify([cmd.preparation,cmd.vehicle,cmd.target,cmd.context,cmd.thresholds,cmd.model,cmd.reversalPolicy,cmd.resistance,cmd.confirmation]),old=replay(s,k,f);if(old)return old;
 const q=plan(s,equipment,cur,combos,contracts,cmd);
 need(cmd.confirmation===q.confirmation,'Confirmação divergente.');
 need(cmd.resistance==='pass','Resistência bloqueada ou indefinida.');
 const next=copy(s);lab(next).bench.preparations=lab(next).bench.preparations.filter(p=>p.id!==q.p.id);
 next.episodes.push({id:'trans-'+cmd.txId,target:'peren',effect:'vampirismo',source:copy(q.p),model:cmd.model,powerEighths:q.powerEighths,start:now(s),end:null,thresholds:[...cmd.thresholds],transitions:[],reversalPolicy:cmd.reversalPolicy,reversedAt:null});
 return settle(next,equipment,k,f,{consumed:1,progressive:true});
}
export function advanceDG22(s,equipment,c,cmd){
 validate(s,equipment);need(key(cmd?.txId)&&cmd.txId.length<=20,'Identidade inválida.');
 const k='time:'+cmd.txId,f=JSON.stringify([cmd.minutes]),old=replay(s,k,f);if(old)return old;
 const out=advanceDG21(s.permanence,equipment,c,{txId:'dg22-'+cmd.txId,minutes:cmd.minutes});need(out.applied,'Colisão temporal.');
 const next=copy(s);next.permanence=out.next;
 const t=now(next),crossed=[];
 for(const x of next.episodes.filter(active)){
  const changes=transitions(x,t);crossed.push(...changes.slice(x.transitions.length).map(v=>({episode:x.id,...v})));x.transitions=changes;
 }
 return settle(next,equipment,k,f,{elapsed:out.receipt.elapsed,crossed});
}
export function reverseDG22(s,equipment,cmd){
 validate(s,equipment);need(key(cmd?.txId)&&typeof cmd.episode==='string'&&cmd.qaAuthorized===true,'Intervenção QA explícita requerida.');
 const k='reverse:'+cmd.txId,f=JSON.stringify([cmd.episode]),old=replay(s,k,f);if(old)return old;
 alive(s);const x=s.episodes.find(x=>x.id===cmd.episode),t=now(s);
 need(x&&active(x)&&x.reversalPolicy!=='locked_qa'&&(x.reversalPolicy==='any_stage_qa'||stage(x,t)<3),'Reversão indisponível.');
 const next=copy(s);next.episodes.find(e=>e.id===x.id).reversedAt=t;
 return settle(next,equipment,k,f,{reversed:true,returned:0});
}
export function viewDG22(s,equipment){
 validate(s,equipment);const t=now(s),x=s.episodes.find(active);
 if(!x)return {state:'sem_transformacao_ativa',stage:null,transformedQA:false};
 const n=stage(x,t);
 return {state:n===3?'vampiro_qa':'progressao_qa',stage:n,transformedQA:n===3};
}

/** DG25: adopt the result of a DG16 brew already charged by Phaser.
 * No second clock advancement. Caller must own the whole QA transaction.
 */
export function reconcileDG22Brew(s,equipment,nextBench){
 validate(s,equipment);
 const next=copy(s),before=now(s);
 lab(next).bench=copy(nextBench);
 const t=now(next);need(t>=before,'Relógio retrocedeu.');
 const crossed=[];
 for(const x of next.episodes.filter(active)){
  const changes=transitions(x,t);crossed.push(...changes.slice(x.transitions.length).map(v=>({episode:x.id,...v})));x.transitions=changes;
 }
 validate(next,equipment);return {next,crossed,elapsed:t-before};
}
