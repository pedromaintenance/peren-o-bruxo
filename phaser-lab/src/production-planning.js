/** DG39: production queue on the existing canonical transaction engine.
 * Forecasts never write saves. Only the next explicit action is committed.
 * No recipe substitution, synthetic lots, automatic travel or remote stock.
 */
import {previewWarehouse,warehouseBalances,storable,MAX_TRANSFER} from './material-logistics.js';
import {clockPosition} from './carcaca-time.js';
export const CRAFTS=Object.freeze(['alquimia','forja','joalheria','curtume','cozinha','escrita','encantamento']);
export const MAX_ORDERS=8;
const need=(v,m)=>{if(!v)throw Error(m)};
const copy=x=>JSON.parse(JSON.stringify(x));
export function bill(recipe){
 const counts=new Map();
 for(const i of recipe.ingredientes)counts.set(i.item,(counts.get(i.item)||0)+i.quantidade);
 return [...counts].map(([item,quantity])=>({item,quantity}));
}
export function auditProduction(c){
 const counts=Object.fromEntries(CRAFTS.map(k=>[k,0])),producers=new Map(),consumers=new Map();
 for(const r of c.receitas){
  counts[r.estacao]++;
  if(!producers.has(r.resultado))producers.set(r.resultado,[]);
  producers.get(r.resultado).push(r);
  for(const i of bill(r)){if(!consumers.has(i.item))consumers.set(i.item,[]);consumers.get(i.item).push(r);}
 }
 const dependencies=[],shared=[],ingotCandidates=[];
 for(const [item,rs] of consumers){
  const crafts=[...new Set(rs.map(r=>r.estacao))].sort();
  if(crafts.length>1)shared.push({item,crafts,recipes:rs.length});
  for(const p of producers.get(item)||[])for(const r of rs)dependencies.push({item,producer:p.id,consumer:r.id,from:p.estacao,to:r.estacao});
 }
 for(const r of c.receitas.filter(r=>r.estacao==='forja'&&r.resultado.startsWith('mat-lingote-'))){
  const raw=bill(r).filter(i=>i.item!=='mat-carvao-de-forja');if(raw.length!==1)continue;
  const possible=(consumers.get(raw[0].item)||[]).filter(x=>x.id!==r.id&&['forja','joalheria'].includes(x.estacao));
  ingotCandidates.push({producer:r.id,raw:raw[0].item,output:r.resultado,consumers:possible.map(x=>x.id).sort(),approved:false});
 }
 return {counts,recipeCount:c.receitas.length,distinctInputs:consumers.size,distinctOutputs:producers.size,shared,dependencies,ingotCandidates};
}
export function normalizeOrders(c,orders){
 need(Array.isArray(orders)&&orders.length>=1&&orders.length<=MAX_ORDERS,'Planeje de 1 a '+MAX_ORDERS+' operações.');
 return orders.map((o,index)=>{
  need(o&&typeof o==='object','Operação de produção inválida.');
  if(o.type==='craft'){
   const r=Object.hasOwn(c.receitasById,o.id)?c.receitasById[o.id]:null;
   need(r&&r.estacao!=='alquimia','Use a bancada dinâmica para planejar Alquimia.');
   return {type:'craft',id:r.id};
  }
  need(['brewPair','brewMix'].includes(o.type)&&index===orders.length-1,'A experiência alquímica deve ser a última operação do plano.');
  const ids=o.ingredients;
  need(Array.isArray(ids)&&ids.length>=2&&ids.length<=4&&new Set(ids).size===ids.length&&ids.every(id=>Object.hasOwn(c.curadoria_ingredientes?.itens||{},id))&&o.type===(ids.length===2?'brewPair':'brewMix'),'Fontes alquímicas inválidas.');
  const focusEffect=o.focusEffect??null;
  need(focusEffect===null||typeof focusEffect==='string','Foco alquímico inválido.');
  return {type:o.type,ingredients:[...ids],focusEffect};
 });
}
export function orderRequirements(c,o){
 return o.type==='craft'?bill(c.receitasById[o.id]):o.ingredients.map(item=>({item,quantity:1}));
}
export function productionForecast(env,c,orders,allowWithdraw,apply){
 const queue=normalizeOrders(c,orders);
 need(typeof allowWithdraw==='boolean','Autorize explicitamente a retirada local.');
 need(env.worlds.clock.dimension==='carcaca'&&env.character.survival.alive&&env.character.hp>0,'Produção indisponível nesta condição.');
 const city=env.character.city,actions=[],requirements={},started=clockPosition(env.worlds.clock);
 let cursor=copy(env),blocked=null,completed=0;
 const advance=(command,entry)=>{
  const tx=apply(cursor,command,c);
  need(tx.applied,'Transação de produção não aplicada.');
  const after=tx.next;
  actions.push({...entry,command,minutes:tx.result.cost.minutes,revision:cursor.revision});
  cursor=after;
 };
 for(const [index,o] of queue.entries()){
  const recipe=o.type==='craft'?c.receitasById[o.id]:null;
  const label=recipe?.nome||'Experiência alquímica (resultado não antecipado)';
  const station=recipe?.estacao||'alquimia';
  try{
   need(c.cidadesById[city]?.estacoes?.includes(station),'Oficina indisponível nesta cidade: '+station+'.');
   for(const {item,quantity} of orderRequirements(c,o)){
    requirements[item]=(requirements[item]||0)+quantity;
    let missing=Math.max(0,quantity-(cursor.character.bag[item]||0));
    if(!missing)continue;
    const stored=warehouseBalances(cursor,c)[city]?.[item]||0;
    need(allowWithdraw&&storable(c.itensById[item])&&stored>=missing,'Falta '+missing+' × '+c.itensById[item].nome+' na mochila'+(stored?' (armazém local: '+stored+')':'')+'.');
    while(missing){
     const amount=Math.min(missing,MAX_TRANSFER),q=previewWarehouse(cursor,c,'withdrawMaterial',item,amount);
     advance({type:q.type,item:q.item,quantity:q.quantity,city:q.city,txId:q.txId,context:'city'},{kind:'withdraw',orderIndex:index,label:'Retirar '+amount+' × '+c.itensById[item].nome,quantity:amount,item});
     missing-=amount;
    }
   }
   // Never forecast the result, discovery, skill gain or hidden effect of an
   // experiment. It is terminal in the queue; only validate stock and context.
   if(!recipe){
    need(cursor.character.survival.alive&&cursor.character.hp>0,'Peren não pode produzir.');
    need(cursor.character.alchemy.preparations.length<400,'Capacidade de preparados atingida.');
    if(o.focusEffect!==null)need(o.ingredients.filter(id=>(cursor.character.alchemy.known[id]||[]).includes(o.focusEffect)).length>=2,'Foco ainda não identificado em duas fontes.');
    actions.push({kind:'brew',orderIndex:index,label,command:o,minutes:50,revision:cursor.revision});
    completed++;
    break;
   }
   advance(o,{kind:'craft',orderIndex:index,label,output:recipe.resultado,quantity:recipe.quantidade});
   completed++;
   if(!cursor.character.survival.alive||cursor.character.hp<=0){blocked={index,reason:'A simulação prevê morte de Peren durante a produção.'};break;}
  }catch(error){blocked={index,reason:String(error?.message||error)};break;}
 }
 // An incomplete order must not silently withdraw inputs or produce a prefix.
 const ready=!blocked&&completed===queue.length;
 const minutes=actions.reduce((n,a)=>n+a.minutes,0);
 const token=JSON.stringify([env.revision,env.preparationTimeline??0,city,queue,allowWithdraw]);
 return {city,revision:env.revision,timeline:env.preparationTimeline??0,orders:queue,allowWithdraw,token,actions,requirements,minutes,ready,blocked,elapsedKnown:clockPosition(cursor.worlds.clock)-started};
}
export function confirmedProductionStep(env,c,request,apply){
 const plan=productionForecast(env,c,request.orders,request.allowWithdraw,apply);
 need(plan.token===request.token,'Plano desatualizado. Recalcule antes de executar.');
 need(plan.ready&&plan.actions.length,'Plano bloqueado: '+(plan.blocked?.reason||'sem ações.'));
 need(request.context==='city','Execute a produção na oficina da cidade atual.');
 return {command:plan.actions[0].command,action:plan.actions[0]};
}
