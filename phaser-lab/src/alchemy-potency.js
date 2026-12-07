/** DG29: versioned, provisional marginal potency for the existing restorations.
 * Port of DG17's integer-eighth model, not a final balance or duration contract.
 */
export const POTENCY_MODEL='marginal-preview-v1';
export const RESTORATION_BASE=Object.freeze({restaurar_saude:24,restaurar_magia:12});
export const POTENCY_PROVENANCES=Object.freeze(['dg29-pair-v1','dg29-mix-v1','dg37-rectified-v1']);
const need=(x,m)=>{if(!x)throw Error(m)};
export function marginalPowerEighths(origins){
 need(Array.isArray(origins)&&origins.length>=2&&origins.length<=4,'Fontes de potência inválidas.');
 need(origins.every(o=>o&&typeof o.ingrediente==='string'&&o.ingrediente&&Number.isInteger(o.intensidade)&&o.intensidade>=1&&o.intensidade<=3)&&new Set(origins.map(o=>o.ingrediente)).size===origins.length,'Intensidade ou identidade de fonte inválida.');
 const [a,b,...extra]=origins.map(o=>o.intensidade).sort((a,b)=>b-a);
 return 2*(a+b)+extra.reduce((sum,n)=>sum+n,0);
}
export function buildPotency(effects){
 need(Array.isArray(effects),'Propriedades de potência inválidas.');
 return {model:POTENCY_MODEL,restorations:effects.filter(e=>Object.hasOwn(RESTORATION_BASE,e.id)).map(e=>{
  const powerEighths=marginalPowerEighths(e.origens);
  return {id:e.id,powerEighths,amount:Math.floor((RESTORATION_BASE[e.id]*powerEighths+4)/8)};
 }).sort((a,b)=>a.id.localeCompare(b.id))};
}
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
export function validatePotency(prep){
 const versioned=POTENCY_PROVENANCES.includes(prep.provenance);
 if(!versioned){need(!Object.hasOwn(prep,'potency'),'Potência inesperada em preparado legado.');return null;}
 const expected=buildPotency(prep.effects);
 need(JSON.stringify(stable(expected))===JSON.stringify(stable(prep.potency)),'Potência de preparado divergente.');
 return expected;
}
export function restorationAmount(prep,id){
 need(Object.hasOwn(RESTORATION_BASE,id),'Restauração desconhecida.');
 const profile=validatePotency(prep);
 return profile?profile.restorations.find(e=>e.id===id).amount:RESTORATION_BASE[id];
}
/** For identified, already-brewed preparations, no preview of hidden effects. */
export function potencyLabel(prep){
 try{
  if(prep.family!=='pocao'||prep.classification?.kind==='impuro'||!prep.effects?.length||prep.effects.some(e=>!Object.hasOwn(RESTORATION_BASE,e.id)))return '';
  const profile=validatePotency(prep);
  if(!profile)return '';
  return 'Potência provisória: '+profile.restorations.map(e=>'+'+e.amount+(e.id==='restaurar_saude'?' PV':' PM')).join(' · ');
 }catch{return '';}
}
