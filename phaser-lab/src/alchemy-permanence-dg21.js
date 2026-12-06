/** DG21 — deliberate permanence laboratory. No gameplay imports.
 * Permanent records are separate from base stats, time-limited conditions,
 * equipment and progressive transformations. Explicit QA policies only.
 */
import {DG20_SCHEMA,advanceDG20,viewEquipmentDG20} from './equipment-treatments-dg20.js';
import {resolveDG16} from './alchemy-bench-dg16.js';
import {MODELS,compareModels} from './alchemy-potency-dg17.js';
import {internalDG18} from './alchemy-conditions-dg18.js';
import {clockPosition} from './carcaca-time.js';
export const DG21_SCHEMA='peren.dg21.QA_ONLY.v1';
export const REVERSAL_POLICIES=Object.freeze(['locked_qa','intervention_qa']);
const eligible=new Set(['aumentar_forca','aumentar_constituicao']);
const own=(o,k)=>Object.hasOwn(o,k);
const rec=x=>x&&typeof x==='object'&&!Array.isArray(x);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,40}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const need=(x,m)=>{if(!x)throw Error(m)};
const copy=x=>JSON.parse(JSON.stringify(x));
const lab=s=>s.equipment.delivery.lab;
const now=s=>clockPosition(lab(s).bench.envelope.worlds.clock);
const active=x=>x.reversedAt===null;
function validate(s,equipment){
 need(s?.schema===DG21_SCHEMA&&s.equipment?.schema===DG20_SCHEMA&&Array.isArray(s.changes)&&rec(s.ledger),'Estado DG21 inválido.');
 viewEquipmentDG20(s.equipment,equipment);
 const t=now(s),inventory=lab(s).bench.preparations;
 const allSources=s.changes.map(x=>x.source?.id);
 need(new Set(s.changes.map(x=>x.id)).size===s.changes.length&&new Set(allSources).size===allSources.length,'Identidade ou fonte duplicada.');
 const seen=new Set();
 for(const x of s.changes){
  need(x.target==='peren'&&x.source?.provenance==='qa-dg16-v1'&&!inventory.some(p=>p.id===x.source.id)&&!s.equipment.treatments.some(p=>p.source.id===x.source.id)&&!lab(s).conditions.some(c=>c.source===x.source.id),'Fonte permanente inválida.');
  need(x.end===null&&Number.isSafeInteger(x.start)&&x.start<=t&&REVERSAL_POLICIES.includes(x.reversalPolicy)&&MODELS.includes(x.model)&&(x.reversedAt===null||x.reversalPolicy==='intervention_qa'&&Number.isSafeInteger(x.reversedAt)&&x.reversedAt>=x.start&&x.reversedAt<=t),'Temporalidade permanente inválida.');
  need(Array.isArray(x.effects)&&x.effects.length>0&&new Set(x.effects.map(e=>e.id)).size===x.effects.length&&x.effects.every(e=>eligible.has(e.id)&&Number.isSafeInteger(e.powerEighths)&&e.powerEighths>0&&e.known===true),'Efeitos permanentes inválidos.');
  if(active(x))for(const e of x.effects){need(!seen.has(e.id),'Permanência duplicada.');seen.add(e.id);}
 }
}
export function createDG21(equipmentState,equipment){
 const s={schema:DG21_SCHEMA,equipment:copy(equipmentState),changes:[],ledger:{}};
 validate(s,equipment);return s;
}
function alive(s){const ch=lab(s).bench.envelope.character;need(ch.survival?.alive===true&&ch.hp>0,'Peren indisponível.');}
function replay(s,k,f){
 if(!own(s.ledger,k))return null;
 need(s.ledger[k].fingerprint===f,'Colisão de transação.');
 return {next:s,applied:false,receipt:copy(s.ledger[k].receipt)};
}
function settle(s,equipment,k,f,receipt){
 s.ledger[k]={fingerprint:f,receipt:copy(receipt)};validate(s,equipment);
 return {next:s,applied:true,receipt};
}
function plan(s,equipment,cur,combos,contracts,cmd){
 validate(s,equipment);alive(s);
 need(cmd?.vehicle==='elixir_qa'&&cmd.context==='exploration'&&cmd.target==='peren'&&typeof cmd.preparation==='string'&&MODELS.includes(cmd.model)&&REVERSAL_POLICIES.includes(cmd.reversalPolicy),'Cenário permanente inválido.');
 const p=lab(s).bench.preparations.find(x=>x.id===cmd.preparation);
 need(p?.provenance==='qa-dg16-v1'&&p.family===null&&p.potency===null&&p.duration===null,'Preparado fora do laboratório.');
 const m=resolveDG16(cur,combos,p.ingredients);
 need(m.valid&&JSON.stringify(m.effects)===JSON.stringify(p.effects)&&JSON.stringify(m.classification)===JSON.stringify(p.classification),'Composição divergente.');
 need(m.classification.kind!=='impuro'&&m.effects.every(e=>eligible.has(e.id)),'Lote fora do recorte permanente QA.');
 need(contracts?.schema==='peren.dg07.persistencia.v1'&&Array.isArray(contracts.records),'Contratos DG07 ausentes.');
 const rows=new Map(contracts.records.map(r=>[r.id,r]));need(rows.size===contracts.records.length,'Contrato duplicado.');
 const knowledge=lab(s).bench.envelope.character.alchemy.known;
 const effects=m.effects.map(e=>{
  need(rows.get(e.id)?.aprovacao_autoral===false,'Contrato indisponível.');
  need(e.origens.filter(o=>knowledge[o.ingrediente]?.includes(e.id)).length>=2,'Identificação integral requerida.');
  need(!s.changes.some(x=>active(x)&&x.effects.some(a=>a.id===e.id)),'Permanência equivalente ativa.');
  need(!internalDG18(lab(s),'peren').some(c=>c.effect===e.id&&c.status==='ativo'),'Conflito com condição temporária.');
  return {id:e.id,powerEighths:compareModels(e.origens,'indefinido').models[cmd.model].powerEighths,known:true};
 });
 // Confirmation binds exact source composition and scenario; not a security token.
 const confirmation=JSON.stringify([p.id,p.ingredients,p.effects,p.classification,cmd.target,cmd.context,cmd.vehicle,cmd.model,cmd.reversalPolicy]);
 return {p,effects,confirmation};
}
export function previewElixirDG21(s,equipment,cur,combos,contracts,cmd){
 try{
  const q=plan(s,equipment,cur,combos,contracts,cmd);
  return {ready:true,permanent:true,reversalPolicy:cmd.reversalPolicy,effects:q.effects.map(e=>e.id),confirmation:q.confirmation};
 }catch{return {ready:false,message:'Elixir indisponível para aplicação.'};}
}
export function applyElixirDG21(s,equipment,cur,combos,contracts,cmd){
 validate(s,equipment);need(key(cmd?.txId)&&typeof cmd.confirmation==='string','Confirmação explícita requerida.');
 const k='apply:'+cmd.txId,f=JSON.stringify([cmd.preparation,cmd.vehicle,cmd.target,cmd.context,cmd.model,cmd.reversalPolicy,cmd.confirmation]),old=replay(s,k,f);if(old)return old;
 const q=plan(s,equipment,cur,combos,contracts,cmd);
 need(cmd.confirmation===q.confirmation,'Confirmação não corresponde à aplicação.');
 const next=copy(s);
 lab(next).bench.preparations=lab(next).bench.preparations.filter(p=>p.id!==q.p.id);
 next.changes.push({id:'perm-'+cmd.txId,target:'peren',source:copy(q.p),effects:q.effects,model:cmd.model,start:now(s),end:null,reversedAt:null,reversalPolicy:cmd.reversalPolicy});
 return settle(next,equipment,k,f,{consumed:1,permanent:true});
}
export function reverseElixirDG21(s,equipment,cmd){
 validate(s,equipment);need(key(cmd?.txId)&&typeof cmd.change==='string'&&cmd.qaAuthorized===true,'Intervenção QA explícita requerida.');
 const k='reverse:'+cmd.txId,f=JSON.stringify([cmd.change]),old=replay(s,k,f);if(old)return old;
 alive(s);const x=s.changes.find(x=>x.id===cmd.change);
 need(x&&active(x)&&x.reversalPolicy==='intervention_qa','Reversão indisponível.');
 const next=copy(s);next.changes.find(x=>x.id===cmd.change).reversedAt=now(s);
 return settle(next,equipment,k,f,{reversed:true,returned:0});
}
export function advanceDG21(s,equipment,c,cmd){
 validate(s,equipment);need(key(cmd?.txId)&&cmd.txId.length<=30,'Identidade inválida.');
 const k='time:'+cmd.txId,f=JSON.stringify([cmd.minutes]),old=replay(s,k,f);if(old)return old;
 const t=advanceDG20(s.equipment,equipment,c,{txId:'dg21-'+cmd.txId,minutes:cmd.minutes});need(t.applied,'Colisão temporal.');
 const next=copy(s);next.equipment=t.next;return settle(next,equipment,k,f,{elapsed:t.receipt.elapsed});
}
export function visibleDG21(s,equipment){
 validate(s,equipment);
 return s.changes.filter(active).flatMap(x=>x.effects.map(e=>({effect:e.id,permanent:true,remaining:null})));
}
