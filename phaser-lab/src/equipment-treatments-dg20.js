/** DG20 — equipment instance and item-treatment sandbox. No live imports.
 * Explicit synthetic equipment fixtures, never converted from player inventory.
 * Treatment locks a QA preparation as source; final dose/reuse rules remain open.
 */
import {DG19_SCHEMA,advanceDG19,visibleDG19} from './alchemy-delivery-dg19.js';
import {resolveDG16} from './alchemy-bench-dg16.js';
import {MODELS,estimateTemporaryQA} from './alchemy-potency-dg17.js';
import {clockPosition} from './carcaca-time.js';
export const DG20_SCHEMA='peren.dg20.QA_ONLY.v1';
export const SLOTS=Object.freeze(['weapon','offhand','torso','head','feet','hands','ring_left','ring_right','neck','back','wrists']);
const need=(x,m)=>{if(!x)throw Error(m)};
const own=(o,k)=>Object.hasOwn(o,k);
const rec=x=>x&&typeof x==='object'&&!Array.isArray(x);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,50}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const copy=x=>JSON.parse(JSON.stringify(x));
const eligible=new Set(['aumentar_defesa','resistencia_fogo']);
const now=s=>clockPosition(s.delivery.lab.bench.envelope.worlds.clock);
const active=(t,minute)=>t.end>minute;
function models(catalog){
 need(catalog?.schema==='peren.dg04.identidade_equipamentos.v1'&&Array.isArray(catalog.records),'Contratos DG04 ausentes.');
 const map=new Map(catalog.records.map(r=>[r.id,r]));
 need(map.size===catalog.records.length,'Modelo duplicado.');
 return map;
}
function validate(s,catalog){
 need(s?.schema===DG20_SCHEMA&&s.delivery?.schema===DG19_SCHEMA&&Array.isArray(s.items)&&Array.isArray(s.treatments)&&rec(s.equip)&&rec(s.ledger),'Estado DG20 inválido.');
 visibleDG19(s.delivery,'peren');const map=models(catalog),t=now(s);
 need(new Set(s.items.map(i=>i.id)).size===s.items.length,'Instância duplicada.');
 for(const i of s.items)need(key(i.id)&&i.provenance==='qa-dg20-fixture'&&map.get(i.modelId)?.slots_propostos.length>0&&i.quality===null&&['clear_qa','unknown','enchanted_qa'].includes(i.enchantment)&&['clear_qa','unknown','coated_qa'].includes(i.coating),'Instância inválida.');
 need(Object.keys(s.equip).length===SLOTS.length&&SLOTS.every(k=>own(s.equip,k)),'Slots inválidos.');
 const equipped=Object.values(s.equip).filter(x=>x!==null);
 need(new Set(equipped).size===equipped.length,'Instância em dois slots.');
 for(const slot of SLOTS)if(s.equip[slot]!==null){
  const i=s.items.find(x=>x.id===s.equip[slot]);need(i&&map.get(i.modelId).slots_propostos.includes(slot),'Slot incompatível.');
 }
 const w=s.items.find(i=>i.id===s.equip.weapon);
 need(!(w&&map.get(w.modelId).maos===2&&s.equip.offhand),'Conflito de mãos.');
 need(new Set(s.treatments.map(x=>x.id)).size===s.treatments.length&&new Set(s.treatments.map(x=>x.source.id)).size===s.treatments.length,'Tratamento ou fonte duplicada.');
 const inventory=s.delivery.lab.bench.preparations;
 for(const x of s.treatments){
  need(s.items.some(i=>i.id===x.target)&&x.source.provenance==='qa-dg16-v1'&&!inventory.some(p=>p.id===x.source.id)&&Number.isSafeInteger(x.start)&&Number.isSafeInteger(x.end)&&x.start<=t&&x.end>x.start&&Array.isArray(x.effects)&&x.effects.length>0&&x.effects.every(e=>eligible.has(e.id)&&Number.isSafeInteger(e.powerEighths)&&e.powerEighths>0&&Number.isSafeInteger(e.end)&&e.end>x.start&&e.end<=x.end&&typeof e.known==='boolean'),'Tratamento inválido.');
 }
 return map;
}
export function createDG20(delivery,catalog,fixtures){
 need(Array.isArray(fixtures),'Fixtures explícitas requeridas.');
 const map=models(catalog),items=fixtures.map(f=>{
  const r=map.get(f.modelId);
  need(key(f.id)&&r?.slots_propostos.length>0,'Modelo não equipável no DG04.');
  need(['clear_qa','unknown','enchanted_qa'].includes(f.enchantment)&&['clear_qa','unknown','coated_qa'].includes(f.coating),'Conflitos precisam de cenário explícito.');
  return {id:f.id,modelId:f.modelId,provenance:'qa-dg20-fixture',quality:null,enchantment:f.enchantment,coating:f.coating};
 });
 const s={schema:DG20_SCHEMA,delivery:copy(delivery),items,equip:Object.fromEntries(SLOTS.map(k=>[k,null])),treatments:[],ledger:{}};
 validate(s,catalog);return s;
}
function replay(s,k,f){
 if(!own(s.ledger,k))return null;
 need(s.ledger[k].fingerprint===f,'Colisão de transação.');
 return {next:s,applied:false,receipt:copy(s.ledger[k].receipt)};
}
function settle(s,c,k,f,receipt){
 s.ledger[k]={fingerprint:f,receipt:copy(receipt)};validate(s,c);
 return {next:s,applied:true,receipt};
}
function alive(s){const c=s.delivery.lab.bench.envelope.character;need(c.survival?.alive===true&&c.hp>0,'Peren indisponível.');}
export function equipDG20(s,catalog,cmd){
 validate(s,catalog);
 need(key(cmd?.txId)&&SLOTS.includes(cmd.slot)&&cmd.context==='exploration'&&(cmd.item===null||key(cmd.item)),'Comando de slot inválido.');
 const k='equip:'+cmd.txId,f=JSON.stringify([cmd.slot,cmd.item]),old=replay(s,k,f);if(old)return old;
 alive(s);
 const next=copy(s);next.equip[cmd.slot]=cmd.item;
 return settle(next,catalog,k,f,{slot:cmd.slot,item:cmd.item});
}
export function applyBalmDG20(s,catalog,cur,combos,contracts,cmd){
 const map=validate(s,catalog);
 need(key(cmd?.txId)&&key(cmd.target)&&typeof cmd.preparation==='string'&&cmd.vehicle==='balsamo_qa'&&cmd.context==='exploration'&&MODELS.includes(cmd.model)&&Number.isSafeInteger(cmd.referenceMinutes)&&cmd.referenceMinutes>=1&&cmd.referenceMinutes<=1440,'Comando de bálsamo inválido.');
 const k='balm:'+cmd.txId,f=JSON.stringify([cmd.target,cmd.preparation,cmd.vehicle,cmd.context,cmd.model,cmd.referenceMinutes]),old=replay(s,k,f);if(old)return old;
 alive(s);const target=s.items.find(i=>i.id===cmd.target),r=map.get(target?.modelId);
 // Conservative fixture scope: documented physical torso armour, not relics.
 need(r?.origem==='forja'&&r.slots_propostos.includes('torso'),'Alvo fora do recorte de armadura QA.');
 need(target.enchantment==='clear_qa'&&target.coating==='clear_qa'&&r.encantamento.efeitos_aprovados.length===0,'Concorrência ou encantamento não resolvido.');
 const t=now(s);need(!s.treatments.some(x=>x.target===target.id&&active(x,t)),'Reaplicação/empilhamento não resolvidos.');
 const p=s.delivery.lab.bench.preparations.find(p=>p.id===cmd.preparation);
 need(p?.provenance==='qa-dg16-v1'&&p.family===null&&p.potency===null&&p.duration===null,'Preparado fora do laboratório.');
 const m=resolveDG16(cur,combos,p.ingredients);
 need(m.valid&&JSON.stringify(m.effects)===JSON.stringify(p.effects)&&JSON.stringify(m.classification)===JSON.stringify(p.classification),'Composição divergente.');
 need(m.classification.kind!=='impuro'&&m.effects.every(e=>eligible.has(e.id)),'Lote fora do recorte de bálsamo.');
 need(contracts?.schema==='peren.dg07.persistencia.v1'&&Array.isArray(contracts.records),'Contratos DG07 ausentes.');
 const rows=new Map(contracts.records.map(r=>[r.id,r]));need(rows.size===contracts.records.length,'Contrato duplicado.');
 const knowledge=s.delivery.lab.bench.envelope.character.alchemy.known;
 const effects=m.effects.map(e=>{
  need(rows.get(e.id)?.aprovacao_autoral===false,'Contrato indisponível.');
  const q=estimateTemporaryQA(e.origens,cmd.model,cmd.referenceMinutes);
  return {id:e.id,powerEighths:q.powerEighths,end:t+q.durationMinutesQA,known:e.origens.filter(o=>knowledge[o.ingrediente]?.includes(e.id)).length>=2};
 });
 const next=copy(s);
 // Reserve entire source in treatment record, no final dose or return policy.
 next.delivery.lab.bench.preparations=next.delivery.lab.bench.preparations.filter(x=>x.id!==p.id);
 next.treatments.push({id:'treat-'+cmd.txId,target:target.id,source:copy(p),start:t,end:Math.max(...effects.map(e=>e.end)),effects});
 return settle(next,catalog,k,f,{sourceReserved:1,conditionApplied:true});
}
export function advanceDG20(s,catalog,c,cmd){
 validate(s,catalog);need(key(cmd?.txId)&&cmd.txId.length<=40,'Identidade inválida.');
 const k='time:'+cmd.txId,f=JSON.stringify([cmd.minutes]),old=replay(s,k,f);if(old)return old;
 const tick=advanceDG19(s.delivery,c,{txId:'dg20-'+cmd.txId,minutes:cmd.minutes});need(tick.applied,'Colisão temporal.');
 const next=copy(s);next.delivery=tick.next;return settle(next,catalog,k,f,{elapsed:tick.receipt.elapsed});
}
export function viewEquipmentDG20(s,catalog){
 const map=validate(s,catalog),t=now(s);
 return s.items.map(i=>({id:i.id,modelId:i.modelId,name:map.get(i.modelId).nome,slot:SLOTS.find(k=>s.equip[k]===i.id)??null,
  visibleTreatments:s.treatments.filter(x=>x.target===i.id&&active(x,t)).flatMap(x=>x.effects.filter(e=>e.known&&e.end>t).map(e=>({effect:e.id,remaining:e.end-t})))}));
}
