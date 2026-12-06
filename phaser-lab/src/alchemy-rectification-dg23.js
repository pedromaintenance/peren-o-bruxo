/** DG23 — rectification laboratory. Outputs are quarantined, never DG16
 * preparations or usable items. Explicit QA scores, budget and outcomes only.
 */
import {DG22_SCHEMA,advanceDG22,viewDG22} from './alchemy-transformation-dg22.js';
import {resolveDG16} from './alchemy-bench-dg16.js';
import {clockPosition} from './carcaca-time.js';
import {skillLevel} from './progress.js';
export const DG23_SCHEMA='peren.dg23.QA_ONLY.v1';
export const THRESHOLDS=Object.freeze([65,75,85]);
const approved=new Set(['aprovado','nome_e_sinergia_aprovados','exemplo_canonico_aprovado']);
const need=(v,m)=>{if(!v)throw Error(m)};
const own=(o,k)=>Object.hasOwn(o,k);
const rec=x=>x&&typeof x==='object'&&!Array.isArray(x);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,30}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const copy=x=>JSON.parse(JSON.stringify(x));
const lab=s=>s.transformation.permanence.equipment.delivery.lab;
const now=s=>clockPosition(lab(s).bench.envelope.worlds.clock);
export function classifyDG23(effects,combos){
 need(combos?.schema==='peren.alquimia.interacoes.v1'&&Array.isArray(combos.incompatibilidades)&&Array.isArray(combos.sinergias),'Catálogo de interações ausente.');
 const ids=new Set(effects.map(e=>e.id));need(ids.size===effects.length&&ids.size>0,'Efeitos inválidos.');
 const matches=(rows,field)=>rows.filter(r=>approved.has(r.estado)&&Array.isArray(r[field])&&r[field].length&&r[field].every(e=>ids.has(e))).sort((a,b)=>a.id.localeCompare(b.id));
 const incompat=matches(combos.incompatibilidades,'efeitos'),syn=matches(combos.sinergias,'efeitos_necessarios');
 return {kind:incompat.length?'impuro':syn.length===1?'sinergia':syn.length>1?'sinergias_multiplas':'comum',name:incompat.length?'Impuro':syn.length===1?syn[0].nome:null,incompatibilityIds:incompat.map(r=>r.id),synergyIds:syn.map(r=>r.id)};
}
function validate(s,equipment,combos){
 need(s?.schema===DG23_SCHEMA&&s.transformation?.schema===DG22_SCHEMA&&integer(s.credits)&&rec(s.ledger)&&Array.isArray(s.operations),'Estado DG23 inválido.');
 viewDG22(s.transformation,equipment);
 const l=lab(s),t=now(s),sources=new Set();
 need(new Set(s.operations.map(o=>o.id)).size===s.operations.length,'Operação duplicada.');
 for(const o of s.operations){
  need(o.source?.provenance==='qa-dg16-v1'&&o.source.classification.kind==='impuro'&&integer(o.start)&&integer(o.end)&&o.start<=o.end&&o.end<=t&&['success','failure'].includes(o.outcome)&&integer(o.cost)&&o.cost>0,'Operação inválida.');
  if(o.outcome==='failure'){need(o.retained===null&&o.residue===null,'Falha não produz saídas.');continue;}
  need(!sources.has(o.source.id)&&!l.bench.preparations.some(p=>p.id===o.source.id)&&!l.conditions.some(p=>p.source===o.source.id)&&!s.transformation.episodes.some(p=>p.source.id===o.source.id)&&!s.transformation.permanence.changes.some(p=>p.source.id===o.source.id)&&!s.transformation.permanence.equipment.treatments.some(p=>p.source.id===o.source.id),'Fonte já utilizada.');
  sources.add(o.source.id);
  const a=o.retained,b=o.residue;
  need(a?.provenance==='qa-dg23-retained'&&b?.provenance==='qa-dg23-residue'&&a.executable===false&&b.executable===false&&a.sourceId===o.source.id&&b.sourceId===o.source.id&&b.effects.length===1&&b.effects[0].id===o.secondary&&a.effects.some(e=>e.id===o.dominant),'Saídas inválidas.');
  const sorted=x=>[...x].sort((a,b)=>a.id.localeCompare(b.id));
  need(JSON.stringify(sorted([...a.effects,...b.effects]))===JSON.stringify(sorted(o.source.effects)),'Conservação de efeitos violada.');
  need(JSON.stringify(a.classification)===JSON.stringify(classifyDG23(a.effects,combos)),'Classificação divergente.');
 }
}
export function createDG23(transformation,equipment,combos,credits){
 const s={schema:DG23_SCHEMA,transformation:copy(transformation),credits,operations:[],ledger:{}};
 validate(s,equipment,combos);return s;
}
function replay(s,k,f){
 if(!own(s.ledger,k))return null;
 need(s.ledger[k].fingerprint===f,'Colisão de transação.');
 return {next:s,applied:false,receipt:copy(s.ledger[k].receipt)};
}
function plan(s,equipment,c,combos,cmd){
 validate(s,equipment,combos);const ch=lab(s).bench.envelope.character;
 need(ch.survival?.alive===true&&ch.hp>0,'Peren indisponível.');
 need(c.cidadesById[ch.city]?.estacoes?.includes('alquimia'),'Bancada alquímica requerida.');
 need(lab(s).bench.envelope.worlds.clock.dimension==='carcaca','Retificação temporal fora da Carcaça não definida.');
 need(cmd?.context==='exploration'&&THRESHOLDS.includes(cmd.threshold)&&cmd.learned===true&&cmd.instrument===true&&Number.isFinite(ch.skills.alquimia)&&ch.skills.alquimia>=0&&skillLevel(ch.skills.alquimia)>=cmd.threshold,'Requisitos de Retificação insuficientes.');
 need(integer(cmd.cost)&&cmd.cost>0&&s.credits>=cmd.cost&&Number.isSafeInteger(cmd.minutes)&&cmd.minutes>=1&&cmd.minutes<=60,'Custo ou tempo QA indisponível.');
 need(['success','failure','unresolved'].includes(cmd.outcome),'Resultado QA inválido.');
 const p=lab(s).bench.preparations.find(p=>p.id===cmd.preparation);
 need(p?.provenance==='qa-dg16-v1'&&p.family===null&&p.potency===null&&p.duration===null,'Preparado fora do laboratório.');
 const mix=resolveDG16(c.curadoria_ingredientes,combos,p.ingredients);
 need(mix.valid&&JSON.stringify(mix.effects)===JSON.stringify(p.effects)&&JSON.stringify(mix.classification)===JSON.stringify(p.classification),'Composição divergente.');
 need(mix.classification.kind==='impuro','Somente Impuros podem ser retificados.');
 const known=ch.alchemy.known;
 need(mix.effects.every(e=>e.origens.every(o=>known[o.ingrediente]?.includes(e.id))),'Identificação integral requerida.');
 need(rec(cmd.scores)&&Object.keys(cmd.scores).length===mix.effects.length&&mix.effects.every(e=>own(cmd.scores,e.id)&&integer(cmd.scores[e.id])),'Dominância QA indefinida.');
 const max=Math.max(...mix.effects.map(e=>cmd.scores[e.id])),leaders=mix.effects.filter(e=>cmd.scores[e.id]===max).map(e=>e.id);
 need(leaders.includes(cmd.dominant),'Dominante inválido ou empate não resolvido.');
 need(cmd.secondary!==cmd.dominant&&mix.effects.some(e=>e.id===cmd.secondary),'Selecione um efeito secundário identificado.');
 const kept=mix.effects.filter(e=>e.id!==cmd.secondary),removed=mix.effects.filter(e=>e.id===cmd.secondary);
 const classification=classifyDG23(kept,combos);
 const confirmation=JSON.stringify([p.id,p.ingredients,p.effects,cmd.context,cmd.threshold,cmd.learned,cmd.instrument,mix.effects.map(e=>[e.id,cmd.scores[e.id]]),cmd.dominant,cmd.secondary,cmd.cost,cmd.minutes,cmd.outcome]);
 return {p,kept,removed,classification,confirmation};
}
export function previewDG23(s,equipment,c,combos,cmd){
 try{const q=plan(s,equipment,c,combos,cmd);return {ready:true,dominant:cmd.dominant,secondary:cmd.secondary,resultKind:q.classification.kind,cost:cmd.cost,minutes:cmd.minutes,confirmation:q.confirmation};}
 catch{return {ready:false,message:'Retificação indisponível no laboratório.'};}
}
export function rectifyDG23(s,equipment,c,combos,cmd){
 validate(s,equipment,combos);need(key(cmd?.txId)&&cmd.txId.length<=12&&typeof cmd.confirmation==='string','Confirmação explícita requerida.');
 const k='rectify:'+cmd.txId,f=JSON.stringify([cmd.preparation,cmd.context,cmd.threshold,cmd.learned,cmd.instrument,Object.entries(cmd.scores||{}).sort(),cmd.dominant,cmd.secondary,cmd.cost,cmd.minutes,cmd.outcome,cmd.confirmation]),old=replay(s,k,f);if(old)return old;
 const q=plan(s,equipment,c,combos,cmd);need(cmd.confirmation===q.confirmation,'Confirmação divergente.');
 need(cmd.outcome!=='unresolved','Resultado de Retificação indefinido.');
 const start=now(s),tick=advanceDG22(s.transformation,equipment,c,{txId:'r23-'+cmd.txId,minutes:cmd.minutes});
 need(tick.applied&&tick.receipt.elapsed===cmd.minutes,'Avanço temporal incompleto.');
 const next=copy(s);next.transformation=tick.next;
 need(lab(next).bench.envelope.character.survival?.alive===true&&lab(next).bench.envelope.character.hp>0,'Interrupção fisiológica; liquidação pendente.');
 next.credits-=cmd.cost;
 const op={id:'rect-'+cmd.txId,source:copy(q.p),start,end:now(next),cost:cmd.cost,dominant:cmd.dominant,secondary:cmd.secondary,outcome:cmd.outcome,retained:null,residue:null};
 if(cmd.outcome==='success'){
  lab(next).bench.preparations=lab(next).bench.preparations.filter(p=>p.id!==q.p.id);
  op.retained={id:op.id+'-retained',provenance:'qa-dg23-retained',sourceId:q.p.id,effects:copy(q.kept),classification:q.classification,executable:false};
  op.residue={id:op.id+'-residue',provenance:'qa-dg23-residue',sourceId:q.p.id,effects:copy(q.removed),executable:false};
 }
 next.operations.push(op);
 const receipt={outcome:cmd.outcome,creditsSpent:cmd.cost,elapsed:tick.receipt.elapsed,sourceReserved:cmd.outcome==='success'?1:0};
 next.ledger[k]={fingerprint:f,receipt:copy(receipt)};validate(next,equipment,combos);
 return {next,applied:true,receipt};
}
export function publicDG23(result){return {applied:result?.applied===true,message:result?.applied===true?'Operação de Retificação registrada.':'Retificação indisponível.'};}
