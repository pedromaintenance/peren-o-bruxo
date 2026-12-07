/** DG28 — inventory identity, local save validation and settlement.
 * Not a cryptographic seal or server-side anti-cheat. Explicit restore is rollback.
 */
import {validateHostileReceipts} from './hostile-preparations.js';
import {validateRectified,RECTIFIED_PROVENANCE} from './alchemy-rectification.js';
import {validatePotency} from './alchemy-potency.js';
import {resolveAlchemyPair,validateAdvancedPreparation} from './alchemy.js';
export const PREPARATION_REGISTRY_SCHEMA=1;
const need=(x,m)=>{if(!x)throw Error(m)};
const clone=x=>JSON.parse(JSON.stringify(x));
const own=(o,k)=>Object.hasOwn(o,k);
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
const stable=x=>Array.isArray(x)?x.map(stable):record(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
export const samePreparation=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
export const validPreparationId=id=>typeof id==='string'&&/^preparo-[a-zA-Z0-9_-]{1,70}$/.test(id);
const positive=n=>Number.isSafeInteger(n)&&n>0;
function serial(id){
 const match=/^preparo-(\d+)$/.exec(id);
 if(!match)return 0;
 const n=Number(match[1]);need(positive(n)&&n<Number.MAX_SAFE_INTEGER,'Serial de preparado inválido.');return n;
}
export function validatePreparationList(list,c){
 need(Array.isArray(list)&&list.length<=400,'Inventário de preparados inválido ou acima da capacidade.');
 const seen=new Set();
 for(const p of list){
  need(record(p)&&validPreparationId(p.id)&&!seen.has(p.id),'Identidade de preparado inválida ou duplicada.');
  seen.add(p.id);serial(p.id);
  need(Array.isArray(p.ingredients)&&p.ingredients.length>=2&&p.ingredients.length<=4&&p.ingredients.every(i=>typeof i==='string')&&new Set(p.ingredients).size===p.ingredients.length&&Array.isArray(p.effects)&&p.effects.length>0&&p.effects.every(e=>record(e)&&typeof e.id==='string')&&new Set(p.effects.map(e=>e.id)).size===p.effects.length,'Composição de preparado inválida.');
  need(['pocao','veneno','tonico','elixir','balsamo','indefinido'].includes(p.family),'Família de preparado inválida.');
  if(p.provenance===RECTIFIED_PROVENANCE)validateRectified(p,c);
  else if(['dg27-preview-v1','dg29-mix-v1'].includes(p.provenance)||p.ingredients.length>2)validateAdvancedPreparation(p,c.curadoria_ingredientes);
  else if(['dg28-pair-v1','dg29-pair-v1'].includes(p.provenance)||p.effects.some(e=>e.origens!==undefined)){
   need(p.provenance===undefined||['dg28-pair-v1','dg29-pair-v1'].includes(p.provenance),'Proveniência de preparado inválida.');
   const m=resolveAlchemyPair(c.curadoria_ingredientes,p.ingredients);
   need(m.valid&&samePreparation(m.ingredientIds,p.ingredients)&&samePreparation(m.effects,p.effects)&&m.effects.some(e=>e.familia===p.family),'Composição de preparado de duas fontes divergente.');
  }else need(p.provenance===undefined,'Proveniência de preparado inválida.');
  validatePotency(p);
 }
 return list;
}
function oldSpent(ledger){
 const ids=[];
 for(const k of Object.keys(ledger)){
  if(k.startsWith('prepared-use:')){const id=k.slice(13);need(validPreparationId(id),'Identidade liquidada inválida.');ids.push(id);}
 }
 return ids;
}
export function initializeRegistry(list,ledger){
 const records={};let high=0;
 for(const p of list){records[p.id]={status:'available',source:clone(p),settlement:null};high=Math.max(high,serial(p.id));}
 for(const id of oldSpent(ledger)){
  need(!own(records,id),'Frasco disponível já consta como utilizado.');
  records[id]={status:'settled',source:null,settlement:{domain:'legacy-use',reference:'prepared-use:'+id}};
  high=Math.max(high,serial(id));
 }
 return {schema:PREPARATION_REGISTRY_SCHEMA,nextSerial:high+1,records};
}
export function validateRegistry(registry,list,ledger,c){
 need(record(registry)&&registry.schema===PREPARATION_REGISTRY_SCHEMA&&positive(registry.nextSerial)&&record(registry.records),'Registro de preparados inválido.');
 const available=new Map(list.map(p=>[p.id,p]));
 let high=0;
 for(const [id,row] of Object.entries(registry.records)){
  need(validPreparationId(id)&&record(row),'Registro de identidade inválido.');high=Math.max(high,serial(id));
  if(row.source!==null){validatePreparationList([row.source],c);need(row.source.id===id,'Origem do preparado divergente.');}
  if(row.status==='available'){
   need(row.source!==null&&row.settlement===null&&available.has(id)&&samePreparation(row.source,available.get(id)),'Saldo ou composição do preparado divergente.');
   available.delete(id);
  }else{
   need(row.status==='settled'&&!available.has(id)&&record(row.settlement)&&['legacy-use','exploration','battle','sale','equipment','evolution','rectification'].includes(row.settlement.domain)&&typeof row.settlement.reference==='string'&&row.settlement.reference.length>0,'Liquidação de preparado divergente.');
   if(row.settlement.domain==='legacy-use')need(row.source===null&&own(ledger,'prepared-use:'+id),'Recibo legado ausente.');
   else{
    need(row.source!==null,'Origem liquidada ausente.');
    const receipt=ledger[row.settlement.reference];
    if(row.settlement.domain==='exploration')need(row.settlement.reference==='prepared-use:'+id&&receipt?.type==='usePreparation'&&receipt.id===id,'Recibo de uso divergente.');
    if(row.settlement.domain==='rectification')need(row.settlement.reference==='prepared-use:'+id&&receipt?.type==='rectifyPreparation'&&receipt.id===id&&receipt.rectification,'Recibo de Retificação divergente.');
    if(row.settlement.domain==='evolution')need(row.settlement.reference==='prepared-use:'+id&&['applyElixir','embraceVampirism'].includes(receipt?.type)&&receipt.id===id&&receipt.evolution,'Recibo de alteração alquímica divergente.');
    if(row.settlement.domain==='equipment')need(row.settlement.reference==='prepared-use:'+id&&receipt?.type==='applyBalm'&&receipt.id===id&&receipt.balm,'Recibo de bálsamo divergente.');
    if(row.settlement.domain==='sale')need(row.settlement.reference==='prepared-sale:'+id&&receipt?.type==='sellPreparation'&&receipt.item===id,'Recibo de venda divergente.');
    if(row.settlement.domain==='battle')need(row.settlement.reference.startsWith('battle:')&&['victory','escape'].includes(receipt?.type)&&Array.isArray(receipt.preparedSpent)&&receipt.preparedSpent.includes(id),'Recibo de combate divergente.');
   }
  }
 }
 need(!available.size&&registry.nextSerial>high,'Registro de preparados incompleto ou serial regressivo.');
 for(const id of oldSpent(ledger))need(registry.records[id]?.status==='settled','Recibo de uso sem liquidação.');
 for(const [k,r] of Object.entries(ledger)){
  if(k.startsWith('prepared-sale:'))need(registry.records[k.slice(14)]?.settlement?.reference===k,'Recibo de venda sem liquidação.');
  if(k.startsWith('battle:')&&r?.preparedSpent!==undefined){
   need(Array.isArray(r.preparedSpent)&&new Set(r.preparedSpent).size===r.preparedSpent.length,'Recibo de combate inválido.');
   for(const id of r.preparedSpent)need(registry.records[id]?.settlement?.reference===k,'Recibo de combate sem liquidação.');
   const hostile=validateHostileReceipts(r.preparedSpent.map(id=>registry.records[id].source),r.preparedSpent,{key:k.slice(7),enemyId:r.hostileEnemyId,round:r.hostileFinalRound,hostileReceipts:r.hostileReceipts});
   if(hostile.length)need(Object.hasOwn(c.monstrosById,r.hostileEnemyId)&&Number.isSafeInteger(r.hostileFinalRound)&&r.hostileFinalRound>0&&(r.type!=='victory'||r.monster===r.hostileEnemyId),'Alvo de recibo hostil divergente.');
  }
 }
 return registry;
}
export function mintPreparationId(registry,revision){
 const n=Math.max(registry.nextSerial,revision+1);
 need(positive(n)&&n<Number.MAX_SAFE_INTEGER,'Limite de identidades de preparado.');
 const id='preparo-'+n;need(!own(registry.records,id),'Identidade já emitida.');
 registry.nextSerial=n+1;return id;
}
export function registerPreparation(registry,p){
 need(!own(registry.records,p.id),'Identidade já emitida.');
 registry.records[p.id]={status:'available',source:clone(p),settlement:null};
}
export function settlePreparation(registry,id,domain,reference){
 const row=registry.records[id];need(row?.status==='available','Preparado já liquidado ou desconhecido.');
 row.status='settled';row.settlement={domain,reference};
}
