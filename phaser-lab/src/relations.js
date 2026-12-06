
import {clockPosition} from './carcaca-time.js';
import {ingredientValue,preparationBase} from './alchemy-economy.js';
import {ALCHEMY_NODES} from './alchemy-sources.js';
import {REGIONS} from './regions.js';
import {rngFor} from './world.js';
const cap=n=>Number.isSafeInteger(n)?Math.max(0,Math.min(100,n)):0;
export const relationDay=clock=>Math.floor(clockPosition(clock)/1440);
export const trustLabel=n=>n>=60?'Referência comercial':n>=30?'De confiança':n>=10?'Conhecido':'Desconhecido';
export function normalizeRelations(raw,c){
 const cities={},merchants={},completed={};
 for(const city of c.cidades){
  if(cap(raw?.cities?.[city.id]))cities[city.id]=cap(raw.cities[city.id]);
  for(const m of city.mercadores){
   if(cap(raw?.merchants?.[m.id]))merchants[m.id]=cap(raw.merchants[m.id]);
   const day=raw?.completed?.[m.id];if(Number.isSafeInteger(day)&&day>=0)completed[m.id]=day;
  }
 }
 return {cities,merchants,completed};
}
export function relationInfo(s,city,merchant){
 const local=cap(s.relations?.cities?.[city?.id]),personal=cap(s.relations?.merchants?.[merchant?.id]);
 return {local,personal,label:trustLabel(personal),rareExtra:personal>=60?2:personal>=30?1:0};
}
export function stockBonus(s,merchant,item){
 if(item?.categoria!=='ingrediente'||!['raro','epico'].includes(item.raridade))return 0;
 const trust=cap(s?.relations?.merchants?.[merchant?.id]);return trust>=60?2:trust>=30?1:0;
}
const profileItems={forja:'mat-carvao-de-forja',mineracao:'mat-pederneira',oculto:'mat-agua-purificada',provisoes:'ger-racoes-de-viagem',alquimia:'ing-blue-mountain-flower'};
export function dailyOrder(env,c,merchantId){
 const s=env.character,city=c.cidadesById[s.city],merchant=city?.mercadores.find(m=>m.id===merchantId);
 if(!merchant)return null;
 const day=relationDay(env.worlds?.clock),rel=relationInfo(s,city,merchant),rng=rngFor('order-v1:'+merchant.id+':'+day);
 const completed=s.relations?.completed?.[merchant.id]===day,id='order-v1:'+merchant.id+':'+day;
 const urgent=city.id==='boca-abismo'&&env.worlds?.historicalFlags?.abismo_invadido_por_demonios===true;
 if(merchant.perfil==='alquimia'&&rel.personal>=10&&rng()<.5){
  const family=['pocao','veneno','tonico'][Math.floor(rng()*3)];
  return {id,merchantId,day,kind:'preparation',family,completed,city:city.id,trust:3,urgent};
 }
 const regional=REGIONS.filter(r=>r.city===city.id).flatMap(r=>[...r.resources.map(x=>x.id),...(ALCHEMY_NODES[r.id]||[]).map(x=>x[0])]);
 const local=[...new Set(regional)].filter(id=>c.itensById[id]?.raridade==='comum');
 const itemId=merchant.perfil==='alquimia'&&local.length?local[Math.floor(rng()*local.length)]:profileItems[merchant.perfil];
 const item=c.itensById[itemId];if(!item)return null;
 const quantity=rel.personal>=30?4:2;
 return {id,merchantId,day,kind:'item',itemId,quantity,completed,city:city.id,trust:2,urgent,base:Math.max(1,Math.round(ingredientValue(item)*quantity*(urgent?1.15:1.05)))};
}
export function matchingPreparations(s,order){
 if(order?.kind!=='preparation')return [];
 return (s.alchemy?.preparations||[]).filter(p=>p.family===order.family&&p.classification!=='impure'&&p.effects?.length&&p.ingredients?.length>=2);
}
export function orderReward(order,prep,c){
 return order.kind==='item'?order.base:Math.max(1,Math.round(preparationBase(prep,c)*(order.urgent?1.15:1.05)));
}
export function finishOrder(s,order,c){
 const relations=normalizeRelations(s.relations,c);
 relations.cities[order.city]=cap((relations.cities[order.city]||0)+order.trust);
 relations.merchants[order.merchantId]=cap((relations.merchants[order.merchantId]||0)+order.trust);
 relations.completed[order.merchantId]=order.day;
 s.relations=relations;
 return relationInfo(s,c.cidadesById[order.city],{id:order.merchantId});
}
