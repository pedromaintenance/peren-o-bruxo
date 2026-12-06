/** DG18: temporary-condition laboratory. No imports by gameplay/UI.
 * Conditions are annotations, not changes to actual actor stats.
 * Clock comes exclusively from DG16's cloned Phaser envelope.
 */
import {DG16_SCHEMA,resolveDG16} from './alchemy-bench-dg16.js';
import {MODELS,estimateTemporaryQA} from './alchemy-potency-dg17.js';
import {clockPosition,normalizeWorldClock} from './carcaca-time.js';
import {applyTransaction} from './progress.js';

export const DG18_SCHEMA='peren.dg18.QA_ONLY.v1';
export const QA_EFFECTS=Object.freeze({
 aumentar_forca:'self',aumentar_defesa:'self',resistencia_fogo:'self',
 invisibilidade:'self',diminuir_forca:'other'
});
const need=(x,m)=>{if(!x)throw Error(m)};
const own=(o,k)=>Object.hasOwn(o,k);
const copy=x=>JSON.parse(JSON.stringify(x));
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const integer=x=>Number.isSafeInteger(x)&&x>=0;
function now(s){
 const raw=s.bench.envelope.worlds.clock,c=normalizeWorldClock(raw);
 need(['year','day','minute','dimension'].every(k=>raw[k]===c[k]),'Relógio inválido.');
 return clockPosition(c);
}
function validate(s){
 need(s?.schema===DG18_SCHEMA&&s.bench?.schema===DG16_SCHEMA&&record(s.ledger)&&Array.isArray(s.conditions)&&Array.isArray(s.bench.preparations),'Estado DG18 inválido.');
 const t=now(s);
 need(Array.isArray(s.bench.envelope.character.alchemy.preparations),'Inventário real inválido.');
 const all=[...s.bench.preparations,...s.bench.envelope.character.alchemy.preparations];
 need(all.every(p=>record(p)&&typeof p.id==='string'&&p.id.length>0)&&new Set(all.map(p=>p.id)).size===all.length,'Identidade duplicada.');
 need(new Set(s.conditions.map(c=>c.id)).size===s.conditions.length,'Condição duplicada.');
 for(const c of s.conditions){
  need(record(c)&&typeof c.id==='string'&&own(QA_EFFECTS,c.effect)&&['peren','qa-target'].includes(c.target)&&integer(c.start)&&integer(c.end)&&c.end>c.start&&c.start<=t&&integer(c.powerEighths)&&c.powerEighths>0&&typeof c.known==='boolean'&&(c.dispelledAt===null||integer(c.dispelledAt)&&c.dispelledAt>=c.start&&c.dispelledAt<c.end&&c.dispelledAt<=t),'Condição inválida.');
 }
 return t;
}
const active=(c,t)=>c.dispelledAt===null&&t<c.end;
export function createDG18(bench){
 const s={schema:DG18_SCHEMA,bench:copy(bench),conditions:[],ledger:{}};
 validate(s);return s;
}
function replay(s,k,fingerprint){
 if(!own(s.ledger,k))return null;
 need(s.ledger[k].fingerprint===fingerprint,'Colisão de transação.');
 return {next:s,applied:false,receipt:copy(s.ledger[k].receipt)};
}
function saveReceipt(s,k,fingerprint,receipt){
 s.ledger[k]={fingerprint,receipt:copy(receipt)};validate(s);
 return {next:s,applied:true,receipt};
}
function alive(s){
 const ch=s.bench.envelope.character;
 need(ch.survival?.alive===true&&ch.hp>0,'Peren indisponível.');
}
function canonicalEffects(prep,curadoria,combos){
 need(prep?.provenance==='qa-dg16-v1'&&prep.family===null&&prep.potency===null&&prep.duration===null,'Instância fora do laboratório.');
 const mix=resolveDG16(curadoria,combos,prep.ingredients);
 need(mix.valid&&JSON.stringify(mix.effects)===JSON.stringify(prep.effects)&&JSON.stringify(mix.classification)===JSON.stringify(prep.classification),'Composição divergente.');
 need(mix.classification.kind!=='impuro','Purificação ainda não definida.');
 return mix.effects;
}
/** Only explicit temporary QA scenarios, never family inference or permanent states.
 * A resisted/unknown result rejects the whole batch before consumption.
 * This is the existing DG07 test convention, not final gameplay resistance.
 */
export function applyDG18(s,curadoria,combos,contracts,cmd){
 const t=validate(s);
 need(key(cmd?.txId)&&typeof cmd.preparation==='string'&&cmd.preparation.startsWith('preparo-dg16-')&&['peren','qa-target'].includes(cmd.target)&&MODELS.includes(cmd.model)&&Number.isSafeInteger(cmd.referenceMinutes)&&cmd.referenceMinutes>=1&&cmd.referenceMinutes<=1440,'Comando QA inválido.');
 need(cmd.resistance==='pass'||cmd.resistance==='resisted'||cmd.resistance==='unresolved','Resistência explícita requerida.');
 const fingerprint=JSON.stringify([cmd.preparation,cmd.target,cmd.model,cmd.referenceMinutes,cmd.resistance]),k='apply:'+cmd.txId;
 const old=replay(s,k,fingerprint);if(old)return old;
 alive(s);
 const p=s.bench.preparations.find(p=>p.id===cmd.preparation);
 const effects=canonicalEffects(p,curadoria,combos);
 need(contracts?.schema==='peren.dg07.persistencia.v1'&&Array.isArray(contracts.records),'Contratos DG07 ausentes.');
 const rows=new Map(contracts.records.map(r=>[r.id,r]));
 need(rows.size===contracts.records.length,'Contrato duplicado.');
 const route=cmd.target==='peren'?'self':'other';
 const pending=effects.map((e,i)=>{
  need(own(QA_EFFECTS,e.id)&&QA_EFFECTS[e.id]===route&&rows.has(e.id)&&rows.get(e.id).aprovacao_autoral===false,'Efeito ou alvo fora do recorte DG18.');
  need(cmd.resistance==='pass','Resistência bloqueou o lote ou não foi resolvida.');
  need(!s.conditions.some(c=>c.target===cmd.target&&c.effect===e.id&&active(c,t)),'Empilhamento/renovação bloqueados.');
  const q=estimateTemporaryQA(e.origens,cmd.model,cmd.referenceMinutes);
  const end=t+q.durationMinutesQA;need(integer(end)&&end>t,'Duração inválida.');
  const id='cond-dg18-'+cmd.txId+'-'+i;
  need(!s.conditions.some(c=>c.id===id),'Colisão de condição.');
  const knowledge=s.bench.envelope.character.alchemy.known;
  const known=e.origens.filter(o=>knowledge[o.ingrediente]?.includes(e.id)).length>=2;
  return {id,effect:e.id,target:cmd.target,source:p.id,start:t,end,powerEighths:q.powerEighths,model:cmd.model,known,dispelledAt:null};
 });
 const next=copy(s);
 next.bench.preparations=next.bench.preparations.filter(p=>p.id!==cmd.preparation);
 next.conditions.push(...pending);
 return saveReceipt(next,k,fingerprint,{consumed:1,visibleEffects:pending.filter(c=>c.known).map(c=>c.effect)});
}
/** Real passTime transaction, including physiology and historical events.
 * No independent counter, no application/dissipation time invented.
 */
export function advanceDG18(s,c,cmd){
 validate(s);
 need(key(cmd?.txId)&&Number.isSafeInteger(cmd.minutes)&&cmd.minutes>=1&&cmd.minutes<=60,'Pulso inválido.');
 const k='time:'+cmd.txId,fingerprint=JSON.stringify([cmd.minutes]),old=replay(s,k,fingerprint);if(old)return old;
 const before=now(s),next=copy(s);
 next.bench.envelope=applyTransaction(next.bench.envelope,{type:'passTime',minutes:cmd.minutes},c).next;
 const after=now(next);need(after>=before,'Relógio retrocedeu.');
 return saveReceipt(next,k,fingerprint,{elapsed:after-before});
}
/** Explicit QA intervention, not a spell or gameplay dispel rule. */
export function dissipateDG18(s,cmd){
 const t=validate(s);need(key(cmd?.txId)&&typeof cmd.condition==='string'&&cmd.qaAuthorized===true,'Dissipação QA não autorizada.');
 const k='dispel:'+cmd.txId,fingerprint=JSON.stringify([cmd.condition]),old=replay(s,k,fingerprint);if(old)return old;
 alive(s);
 const c=s.conditions.find(x=>x.id===cmd.condition);
 need(c&&active(c,t),'Condição indisponível.');
 const next=copy(s);next.conditions.find(x=>x.id===cmd.condition).dispelledAt=t;
 return saveReceipt(next,k,fingerprint,{message:'Condição encerrada no laboratório.'});
}
export function internalDG18(s,target){
 const t=validate(s);
 return s.conditions.filter(c=>c.target===target).map(c=>({...copy(c),status:c.dispelledAt!==null?'dissipado':active(c,t)?'ativo':'expirado',remaining:active(c,t)?c.end-t:0}));
}
export function visibleDG18(s,target){
 return internalDG18(s,target).filter(c=>c.known&&c.status==='ativo').map(c=>({effect:c.effect,remaining:c.remaining}));
}
export function publicDG18(result){
 return {applied:result?.applied===true,message:result?.applied===true?'Operação alquímica realizada.':'Operação alquímica indisponível.'};
}
