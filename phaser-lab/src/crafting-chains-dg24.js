/** DG24 — production planning, not a gameplay executor.
 * Exact catalog IDs, physical lot allocation, explicit city/project/skill.
 * No player stock, market, travel, clock, XP, or unlock mutation.
 */
export const DG24_SCHEMA='peren.dg24.QA_ONLY.v1';
export const CRAFTS=Object.freeze(['alquimia','forja','joalheria','curtume','cozinha','escrita','encantamento']);
const need=(v,m)=>{if(!v)throw Error(m)};
const own=(o,k)=>Object.hasOwn(o,k);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const positive=x=>Number.isSafeInteger(x)&&x>0;
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const copy=x=>JSON.parse(JSON.stringify(x));
const sort=x=>[...x].sort();
function index(rows){
 need(Array.isArray(rows)&&rows.every(r=>key(r.id)),'Catálogo inválido.');
 const m=new Map(rows.map(r=>[r.id,r]));need(m.size===rows.length,'ID duplicado.');return m;
}
function indexes(data){
 const items=index(data.itens),recipes=index(data.receitas),cities=index(data.cidades);
 for(const r of recipes.values()){
  need(CRAFTS.includes(r.estacao)&&CRAFTS.includes(r.pericia)&&integer(r.nivel)&&items.has(r.resultado)&&positive(r.quantidade)&&Array.isArray(r.ingredientes)&&r.ingredientes.length>0,'Receita inválida.');
  need(r.ingredientes.every(i=>items.has(i.item)&&positive(i.quantidade)),'Insumo inválido.');
 }
 return {items,recipes,cities};
}
function bill(r){
 const m=new Map();for(const i of r.ingredientes){const n=(m.get(i.item)||0)+i.quantidade;need(positive(n),'Quantidade excedida.');m.set(i.item,n);}return m;
}
export function auditDG24(data){
 const {recipes}=indexes(data),counts=Object.fromEntries(CRAFTS.map(k=>[k,0])),producers=new Map(),inputs=new Map();
 for(const r of recipes.values()){
  counts[r.estacao]++;
  if(!producers.has(r.resultado))producers.set(r.resultado,[]);
  producers.get(r.resultado).push(r.id);
  for(const item of bill(r).keys()){
   if(!inputs.has(item))inputs.set(item,new Map());
   const m=inputs.get(item);if(!m.has(r.estacao))m.set(r.estacao,[]);
   m.get(r.estacao).push(r.id);
  }
 }
 const dependencies=[],shared=[];
 for(const [item,m] of inputs){
  const consumers=[...m.values()].flat();
  if(m.size>1)shared.push({item,crafts:Object.fromEntries([...m].map(([k,v])=>[k,v.length]))});
  for(const producer of producers.get(item)||[])for(const consumer of consumers)dependencies.push({item,producer,consumer,from:recipes.get(producer).estacao,to:recipes.get(consumer).estacao});
 }
 // Evidence of potential transformations only: no substitution, ratio or recipe edit.
 const ingotCandidates=[];
 for(const r of recipes.values())if(r.estacao==='forja'&&r.resultado.startsWith('mat-lingote-')){
  const raw=[...bill(r).keys()].filter(x=>x!=='mat-carvao-de-forja');
  if(raw.length!==1)continue;
  const consumers=[...(inputs.get(raw[0])?.values()||[])].flat().filter(id=>id!==r.id&&['forja','joalheria'].includes(recipes.get(id).estacao));
  ingotCandidates.push({producer:r.id,raw:raw[0],output:r.resultado,consumers:sort(consumers),substitution:null,ratio:null,approved:false});
 }
 return {counts,recipeCount:recipes.size,distinctOutputs:producers.size,distinctInputs:inputs.size,shared,dependencies,ingotCandidates};
}
function validate(s,data){
 const ix=indexes(data);
 need(s?.schema===DG24_SCHEMA&&Array.isArray(s.lots)&&Array.isArray(s.initialLots)&&Array.isArray(s.operations)&&Array.isArray(s.projects)&&s.levels&&typeof s.ledger==='object','Estado DG24 inválido.');
 need(s.projects.every(id=>ix.recipes.has(id))&&new Set(s.projects).size===s.projects.length&&CRAFTS.every(k=>integer(s.levels[k])),'Projetos ou níveis inválidos.');
 const check=lots=>need(new Set(lots.map(l=>l.id)).size===lots.length&&lots.every(l=>key(l.id)&&ix.items.has(l.item)&&ix.cities.has(l.city)&&integer(l.remaining)&&positive(l.quantity)&&l.remaining<=l.quantity&&l.executable===false),'Lote inválido.');
 check(s.lots);check(s.initialLots);
 const restored=copy(s.initialLots);
 need(restored.every(l=>l.origin==='fixture'&&l.remaining===l.quantity),'Estoque inicial inválido.');
 // Replay all debits from initial stock and exact recipe requirements.
 const ids=new Set();
 for(const op of s.operations){
  const r=ix.recipes.get(op.recipe);
  need(key(op.id)&&!ids.has(op.id)&&r&&r.estacao!=='alquimia'&&s.projects.includes(r.id)&&s.levels[r.pericia]>=r.nivel&&ix.cities.get(op.city)?.estacoes.includes(r.estacao)&&positive(op.batches)&&Array.isArray(op.inputs),'Histórico inválido.');
  ids.add(op.id);
  const requirements=bill(r),actual=new Map();
  for(const d of op.inputs){
   const l=restored.find(x=>x.id===d.lot);
   need(l&&l.city===op.city&&l.item===d.item&&positive(d.quantity)&&l.remaining>=d.quantity,'Débito inválido.');
   l.remaining-=d.quantity;actual.set(d.item,(actual.get(d.item)||0)+d.quantity);
  }
  need(actual.size===requirements.size&&[...requirements].every(([item,q])=>actual.get(item)===q*op.batches),'Consumo divergente.');
  const qty=r.quantidade*op.batches;
  need(positive(qty)&&op.output==='out-'+op.id&&!restored.some(l=>l.id===op.output),'Saída inválida.');
  restored.push({id:op.output,item:r.resultado,city:op.city,quantity:qty,remaining:qty,origin:op.id,executable:false});
 }
 need(JSON.stringify(restored)===JSON.stringify(s.lots),'Saldo ou rastreabilidade divergente.');
 return ix;
}
export function createDG24(data,{stock,projects,levels}){
 need(Array.isArray(stock),'Estoque QA explícito requerido.');
 const lots=stock.map(l=>({id:l.id,item:l.item,city:l.city,quantity:l.quantity,remaining:l.quantity,origin:'fixture',executable:false}));
 const s={schema:DG24_SCHEMA,initialLots:copy(lots),lots,projects:[...projects],levels:{...levels},operations:[],ledger:{}};
 validate(s,data);return s;
}
function step(s,ix,cmd){
 need(key(cmd?.id)&&cmd.id.length<=100&&positive(cmd.batches)&&cmd.batches<=100,'Comando de projeto inválido.');
 const r=ix.recipes.get(cmd.recipe);
 need(r&&r.estacao!=='alquimia','Alquimia legada permanece em auditoria; usar bancada DG16 separada.');
 need(s.projects.includes(r.id),'Projeto não conhecido no cenário.');
 need(s.levels[r.pericia]>=r.nivel,'Proficiência insuficiente.');
 need(ix.cities.get(cmd.city)?.estacoes.includes(r.estacao),'Oficina indisponível.');
 const output='out-'+cmd.id;
 need(!s.lots.some(l=>l.id===output)&&!s.operations.some(x=>x.id===cmd.id),'Colisão de identidade.');
 const debits=[];
 for(const [item,q] of bill(r)){
  let remaining=q*cmd.batches;need(positive(remaining),'Quantidade excedida.');
  for(const l of s.lots.filter(l=>l.item===item&&l.city===cmd.city&&l.remaining>0).sort((a,b)=>a.id.localeCompare(b.id))){
   const qty=Math.min(remaining,l.remaining);if(qty){l.remaining-=qty;debits.push({lot:l.id,item,quantity:qty});remaining-=qty;}if(!remaining)break;
  }
  need(!remaining,'Estoque local insuficiente: '+item);
 }
 const quantity=r.quantidade*cmd.batches;need(positive(quantity),'Quantidade excedida.');
 const op={id:cmd.id,recipe:r.id,city:cmd.city,batches:cmd.batches,inputs:debits,output};
 s.operations.push(op);s.lots.push({id:output,item:r.resultado,city:cmd.city,quantity,remaining:quantity,origin:op.id,executable:false});
 return op;
}
export function executePlanDG24(s,data,cmd){
 const ix=validate(s,data);
 need(key(cmd?.txId)&&Array.isArray(cmd.steps)&&cmd.steps.length>=1&&cmd.steps.length<=100,'Plano inválido.');
 const k='plan:'+cmd.txId,f=JSON.stringify(cmd.steps.map(x=>[x.id,x.recipe,x.city,x.batches]));
 if(own(s.ledger,k)){need(s.ledger[k].fingerprint===f,'Colisão de transação.');return {next:s,applied:false,receipt:copy(s.ledger[k].receipt)};}
 const next=copy(s),operations=cmd.steps.map(x=>step(next,ix,x));
 const receipt={operations:copy(operations),executable:false};
 next.ledger[k]={fingerprint:f,receipt:copy(receipt)};validate(next,data);return {next,applied:true,receipt};
}
export function previewPlanDG24(s,data,cmd){
 try{const q=executePlanDG24(s,data,cmd);return {ready:true,operations:q.receipt.operations};}
 catch(e){return {ready:false,reason:e.message};}
}
