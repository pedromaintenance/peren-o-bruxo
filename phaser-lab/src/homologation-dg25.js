/** DG25 — cumulative QA dispatcher, not imported by game/UI.
 * Fresh synthetic snapshot, deterministic journal replay, one command authority.
 * No storage or network writes; not cryptographic authentication.
 */
import {validatePhaserBackup} from './progress.js';
import {createDG16Bench,brewDG16,MAX_PREPARATIONS} from './alchemy-bench-dg16.js';
import {createDG18,applyDG18,dissipateDG18,internalDG18} from './alchemy-conditions-dg18.js';
import {createDG19,attemptDG19} from './alchemy-delivery-dg19.js';
import {createDG20,equipDG20,applyBalmDG20,viewEquipmentDG20} from './equipment-treatments-dg20.js';
import {createDG21,previewElixirDG21,applyElixirDG21,reverseElixirDG21,visibleDG21} from './alchemy-permanence-dg21.js';
import {createDG22,previewDG22,exposeDG22,reverseDG22,advanceDG22,reconcileDG22Brew,viewDG22} from './alchemy-transformation-dg22.js';
import {createDG23,previewDG23,rectifyDG23} from './alchemy-rectification-dg23.js';
import {createDG24,executePlanDG24} from './crafting-chains-dg24.js';
export const DG25_SCHEMA='peren.dg25.QA_ONLY.v1';
export const MAX_JOURNAL=256;
const need=(v,m)=>{if(!v)throw Error(m)};
const copy=x=>JSON.parse(JSON.stringify(x));
const own=(o,k)=>Object.hasOwn(o,k);
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const fingerprint=x=>JSON.stringify(stable(x));
const eq=(a,b)=>fingerprint(a)===fingerprint(b);
const transform=s=>s.alchemy.transformation;
const permanence=s=>transform(s).permanence;
const equipmentState=s=>permanence(s).equipment;
const delivery=s=>equipmentState(s).delivery;
const lab=s=>delivery(s).lab;
const bench=s=>lab(s).bench;
const available=s=>bench(s).preparations.map(p=>p.id);
function fresh(initial,d){
 const envelope=validatePhaserBackup(JSON.stringify(initial.envelope),d.catalogs);
 const alchemy=createDG23(createDG22(createDG21(createDG20(createDG19(createDG18(createDG16Bench(envelope))),d.equipment,initial.equipment),d.equipment),d.equipment),d.equipment,d.combos,initial.credits);
 return {alchemy,crafting:createDG24(d.data,initial.crafting),sources:{},journal:[]};
}
export function createDG25(initial,d){
 const seed=copy(initial),s=fresh(seed,d);
 return {schema:DG25_SCHEMA,initial:seed,...s};
}
function sourceAudit(s,d){
 const b=bench(s),ids=available(s),issued=Object.values(s.sources);
 need(new Set(ids).size===ids.length&&issued.filter(x=>x.status==='available').length===ids.length&&ids.every(id=>s.sources[id]?.status==='available'),'Inventário global divergente.');
 for(const x of issued){
  need(['available','settled'].includes(x.status)&&typeof x.id==='string'&&own(s.sources,x.id),'Registro de fonte inválido.');
  need(Object.values(b.ledger).some(l=>l.receipt?.preparationId===x.id),'Fonte sem fabricação registrada.');
 }
 const settled=(id)=>need(s.sources[id]?.status==='settled','Fonte não liquidada globalmente.');
 const groups=[
  [...new Set(lab(s).conditions.map(x=>x.source))],
  equipmentState(s).treatments.map(x=>x.source.id),
  permanence(s).changes.map(x=>x.source.id),
  transform(s).episodes.map(x=>x.source.id),
  s.alchemy.operations.filter(x=>x.outcome==='success').map(x=>x.source.id)
 ];
 const all=groups.flat();need(new Set(all).size===all.length,'Fonte utilizada em dois domínios.');all.forEach(settled);
 viewDG22(transform(s),d.equipment);
}
function conflict(s,cmd){
 if(cmd.target!=='peren')return;
 const p=bench(s).preparations.find(p=>p.id===cmd.preparation);
 const permanent=new Set(permanence(s).changes.filter(x=>x.reversedAt===null).flatMap(x=>x.effects.map(e=>e.id)));
 need(!p?.effects.some(e=>permanent.has(e.id)),'Conflito com alteração permanente.');
}
function run(s,d,raw){
 need(raw&&typeof raw.type==='string'&&typeof raw.txId==='string'&&/^[a-zA-Z0-9_-]{1,8}$/.test(raw.txId),'Identidade global inválida.');
 const next=copy(s),before=available(next),cmd={...copy(raw),txId:'g25-'+raw.txId},c=d.catalogs,cur=c.curadoria_ingredientes,e=d.equipment,b=d.combos,p=d.contracts;
 let out;
 switch(cmd.type){
  case 'brew': {
   // At capacity reject every attempt before resolution, not only valid mixes.
   const stock=bench(next);need(stock.envelope.character.alchemy.preparations.length+stock.preparations.length<MAX_PREPARATIONS,'Capacidade de preparados atingida.');
   out=brewDG16(stock,c,b,cmd);need(out.applied,'Replay interno inesperado.');
   const q=reconcileDG22Brew(transform(next),e,out.next);
   next.alchemy.transformation=q.next;
   out={...out,receipt:{...out.receipt,crossed:q.crossed}};break;
  }
  case 'temporary':
   conflict(next,cmd);out=applyDG18(lab(next),cur,b,p,cmd);delivery(next).lab=out.next;break;
  case 'dispel':
   out=dissipateDG18(lab(next),cmd);delivery(next).lab=out.next;break;
  case 'delivery':
   conflict(next,cmd);out=attemptDG19(delivery(next),cur,b,p,cmd);equipmentState(next).delivery=out.next;break;
  case 'equip':
   out=equipDG20(equipmentState(next),e,cmd);permanence(next).equipment=out.next;break;
  case 'balm':
   out=applyBalmDG20(equipmentState(next),e,cur,b,p,cmd);permanence(next).equipment=out.next;break;
  case 'elixir':
   out=applyElixirDG21(permanence(next),e,cur,b,p,cmd);transform(next).permanence=out.next;break;
  case 'reverseElixir':
   out=reverseElixirDG21(permanence(next),e,cmd);transform(next).permanence=out.next;break;
  case 'expose':
   out=exposeDG22(transform(next),e,cur,b,p,cmd);next.alchemy.transformation=out.next;break;
  case 'reverseTransformation':
   out=reverseDG22(transform(next),e,cmd);next.alchemy.transformation=out.next;break;
  case 'time':
   out=advanceDG22(transform(next),e,c,cmd);next.alchemy.transformation=out.next;break;
  case 'rectify':
   out=rectifyDG23(next.alchemy,e,c,b,cmd);next.alchemy=out.next;break;
  case 'plan':
   out=executePlanDG24(next.crafting,d.data,cmd);next.crafting=out.next;break;
  default:throw Error('Comando global não autorizado.');
 }
 need(out?.applied===true,'Replay interno inesperado.');
 const after=available(next),added=after.filter(id=>!before.includes(id)),removed=before.filter(id=>!after.includes(id));
 need(added.length<=1&&(added.length===0||cmd.type==='brew')&&removed.length<=1&&(removed.length===0||['temporary','delivery','balm','elixir','expose','rectify'].includes(cmd.type)),'Movimentação de fonte inválida.');
 for(const id of added){need(!own(next.sources,id)&&out.receipt.preparationId===id,'Fonte já emitida.');next.sources[id]={id,status:'available',issuedBy:raw.txId,settledBy:null};}
 for(const id of removed){need(next.sources[id]?.status==='available'&&cmd.preparation===id,'Fonte já liquidada.');next.sources[id]={...next.sources[id],status:'settled',settledBy:raw.txId,domain:cmd.type};}
 sourceAudit(next,d);
 const receipt={...copy(out.receipt),issued:added,settled:removed};
 next.journal.push({command:copy(raw),receipt});
 return {next,receipt};
}
export function validateDG25(s,d){
 need(s?.schema===DG25_SCHEMA&&Array.isArray(s.journal)&&s.journal.length<=MAX_JOURNAL,'Snapshot global inválido.');
 let rebuilt=createDG25(s.initial,d);const seen=new Set();
 for(const row of s.journal){
  need(row?.command&&!seen.has(row.command.txId),'Transação global duplicada.');seen.add(row.command.txId);
  const q=run(rebuilt,d,row.command);need(eq(q.receipt,row.receipt),'Recibo divergente.');rebuilt=q.next;
 }
 need(eq(rebuilt,s),'Snapshot diverge do replay integral.');
 return true;
}
export function dispatchDG25(s,d,cmd){
 validateDG25(s,d);
 const old=s.journal.find(x=>x.command.txId===cmd?.txId);
 if(old){need(eq(old.command,cmd),'Colisão global de transação.');return {next:s,applied:false,receipt:copy(old.receipt)};}
 need(s.journal.length<MAX_JOURNAL,'Limite de journal QA atingido.');
 const q=run(s,d,cmd);return {...q,applied:true};
}
export function previewDG25(s,d,cmd){
 try{
  validateDG25(s,d);const c=d.catalogs,e=d.equipment,b=d.combos,p=d.contracts,cur=c.curadoria_ingredientes;
  const q=cmd.type==='elixir'?previewElixirDG21(permanence(s),e,cur,b,p,cmd):cmd.type==='expose'?previewDG22(transform(s),e,cur,b,p,cmd):cmd.type==='rectify'?previewDG23(s.alchemy,e,c,b,cmd):null;
  return q?.ready?{ready:true,confirmation:q.confirmation}:{ready:false,message:'Operação indisponível.'};
 }catch{return {ready:false,message:'Operação indisponível.'};}
}
export function viewDG25(s,d){
 validateDG25(s,d);
 return {schema:DG25_SCHEMA,playable:false,available:available(s).length,settled:Object.values(s.sources).filter(x=>x.status==='settled').length,permanent:visibleDG21(permanence(s),d.equipment),temporary:internalDG18(lab(s),'peren').filter(x=>x.known&&x.status==='ativo').map(x=>({effect:x.effect,remaining:x.remaining})),equipment:viewEquipmentDG20(equipmentState(s),d.equipment),transformation:viewDG22(transform(s),d.equipment),planned:s.crafting.operations.length};
}
export function publicDG25(result){return {applied:result?.applied===true,message:result?.applied===true?'Operação QA registrada.':'Operação QA indisponível.'};}
