
/** Cycle 13: experimental economy adapters; catalog values remain unchanged. */
import {ALCHEMY_NODES,ALCHEMY_STOCK,ALCHEMY_LOOT} from './alchemy-sources.js';
import {REGIONS} from './regions.js';
import {REGION_FAUNA} from './bestiary.js';
import {mixIntensity} from './alchemy.js';
const factor={comum:1,incomum:1.25,raro:1.65,epico:2.2};
const rarityDemand={comum:24,incomum:16,raro:8,epico:4};
const regional=new Map();
function local(city,id){if(!regional.has(city))regional.set(city,new Set());regional.get(city).add(id);}
for(const region of REGIONS){
 for(const x of region.resources)local(region.city,x.id);
 for(const [id] of ALCHEMY_NODES[region.id]||[])local(region.city,id);
 for(const m of REGION_FAUNA[region.id]||[])for(const id of ALCHEMY_LOOT[m]||[])local(region.city,id);
}
// Trade stock alone is not proof of local biological origin.
export const isLocalIngredient=(item,city)=>item?.categoria==='ingrediente'&&regional.get(city?.id)?.has(item.id)===true;
export const ingredientValue=item=>item?.categoria==='ingrediente'?Math.max(1,Math.round(item.valor*(factor[item.raridade]||1))):item.valor;
export const ingredientDemand=item=>item?.categoria==='ingrediente'?(rarityDemand[item.raridade]||24):30;
export const preparationDemandFactor=sold=>Math.max(.65,1-Math.max(0,Math.min(8,sold||0))*.05);
export function preparationBase(prep,c){
 const ingredients=prep.ingredients||[],effects=prep.effects||[];
 if(ingredients.length<2||ingredients.length>4||new Set(ingredients).size!==ingredients.length||!effects.length||!ingredients.every(id=>c.itensById[id]))throw Error('Preparado sem composição válida.');
 const materials=ingredients.reduce((n,id)=>n+ingredientValue(c.itensById[id]),0);
 // M2, not every contributor: an extra ingredient cannot inflate potency beyond the actual effect.
 const intensity=effects.reduce((n,e)=>n+mixIntensity(e),0);
 const refined=prep.refined===true&&['balsamo','elixir'].includes(prep.family);
 const water=refined?c.itensById['mat-agua-purificada']?.valor||0:0;
 // Finished, non-impure preparations include a modest labor premium.
 const labor=prep.classification==='impure'?0:12;
 const base=materials*.82+6+intensity*2+effects.length*3+water+ (refined?8:0)+labor;
 return Math.max(1,Math.round(base*(prep.classification==='impure'?.5:1)));
}
const METHODS=new Set(['collect','drop','merchant']);
export function normalizeDiscoveries(raw,c){
 const out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const [id,rows] of Object.entries(raw)){
  if(c.itensById[id]?.categoria!=='ingrediente'||!Array.isArray(rows))continue;
  const clean=[];
  for(const row of rows){
   if(!METHODS.has(row?.method)||typeof row.place!=='string'||!(row.method==='merchant'?c.cidadesById[row.place]:REGIONS.some(r=>r.id===row.place)))continue;
   const detail=row.method==='drop'&&c.monstrosById[row.detail]?row.detail:row.method==='merchant'&&c.cidadesById[row.place].mercadores.some(m=>m.id===row.detail)?row.detail:null;
   if(!clean.some(x=>x.method===row.method&&x.place===row.place&&x.detail===detail))clean.push({method:row.method,place:row.place,detail});
   if(clean.length>=64)break;
  }if(clean.length)out[id]=clean;
 }return out;
}
export function rememberSource(character,c,id,method,place,detail=null){
 if(c.itensById[id]?.categoria!=='ingrediente')return;
 const prev=character.alchemy.sources||{};
 character.alchemy.sources=normalizeDiscoveries({...prev,[id]:[...(prev[id]||[]),{method,place,detail}]},c);
}
export function discoveryLines(s,c){
 return Object.entries(s.alchemy?.sources||{}).map(([id,rows])=>({id,name:c.itensById[id]?.nome||id,locations:rows.map(x=>{
  const place=x.method==='merchant'?c.cidadesById[x.place]?.nome:REGIONS.find(r=>r.id===x.place)?.name;
  const detail=x.method==='drop'?c.monstrosById[x.detail]?.nome:x.method==='merchant'?c.cidadesById[x.place]?.mercadores.find(m=>m.id===x.detail)?.nome:null;
  return ({collect:'Coleta',drop:'Despojo',merchant:'Compra'}[x.method])+': '+(place||x.place)+(detail?' — '+detail:'');
 })})).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
}
