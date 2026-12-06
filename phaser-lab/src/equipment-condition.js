
/** Experimental individual equipment ledger, compatible with bag/equip projections. */
import {normalizeInscription} from './enchantments.js';
import {normalizeRelicFields} from './relics.js';
import {materialProfile,materialWear} from './materials.js';
import {craftBonus} from './exploration-alchemy.js';
export const slotFor=item=>({arma:'weapon',armadura:'armor',escudo:'armor',reliquia:'relic',acessorio:'relic'})[item?.categoria]||null;
const clamp=(n,min,max,fallback)=>Number.isSafeInteger(n)?Math.max(min,Math.min(max,n)):fallback;
const fresh=(id,itemId,quality=0)=>({id,itemId,condition:100,quality,upgrade:0,...normalizeRelicFields({itemId})});
const LIMIT=10000;
export function normalizeGear(raw,bag,equip,c){
 const rows=[],used=new Set();let serial=clamp(raw?.serial,0,Number.MAX_SAFE_INTEGER-10000,0);
 for(const x of Array.isArray(raw?.instances)?raw.instances:[]){
  if(!/^gear-[0-9]+$/.test(x?.id)||used.has(x.id)||!slotFor(c.itensById[x.itemId])||!Number.isSafeInteger(Number(x.id.slice(5))))throw Error('Registro individual inválido.');
  used.add(x.id);serial=Math.max(serial,Number(x.id.slice(5)));rows.push({...fresh(x.id,x.itemId),...normalizeRelicFields(x),condition:clamp(x.condition,0,100,100),quality:clamp(x.quality,0,2,0),upgrade:clamp(x.upgrade,0,3,0),...(Number.isSafeInteger(x.wearRemainder)&&x.wearRemainder>0&&x.wearRemainder<100&&x.condition>0?{wearRemainder:x.wearRemainder}:{}),...(normalizeInscription(x.inscription,c.itensById[x.itemId])?{inscription:normalizeInscription(x.inscription,c.itensById[x.itemId])}:{})});
 }
 const active={weapon:null,armor:null,relic:null};
 function create(itemId){if(rows.length>=LIMIT)throw Error('Limite técnico de equipamentos individuais.');const x=fresh('gear-'+(++serial),itemId);rows.push(x);return x;}
 for(const slot of Object.keys(active)){
  const item=equip[slot];if(!item)continue;
  const old=rows.find(x=>x.id===raw?.active?.[slot]&&x.itemId===item&&!Object.values(active).includes(x.id));
  active[slot]=(old||rows.find(x=>x.itemId===item&&!Object.values(active).includes(x.id))||create(item)).id;
 }
 const required={...bag};for(const item of Object.values(equip))if(item)required[item]=(required[item]||0)+1;
 const kept=rows.filter(x=>Object.values(active).includes(x.id));
 for(const [itemId,n] of Object.entries(required)){
  if(!slotFor(c.itensById[itemId]))continue;
  const have=rows.filter(x=>x.itemId===itemId&&!Object.values(active).includes(x.id));
  const target=n-kept.filter(x=>x.itemId===itemId).length;
  if(have.length>target)throw Error('Quantidade de equipamentos diverge do registro individual.');
  kept.push(...have);for(let i=have.length;i<target;i++)kept.push(create(itemId));
 }
 if(rows.some(x=>!kept.includes(x)))throw Error('Registro individual contém equipamento sem posse.');
 return {serial,instances:kept,active};
}
export const activeGear=(s,slot)=>s.gear?.instances.find(x=>x.id===s.gear?.active?.[slot])||null;
export function bagGear(s,itemId){return (s.gear?.instances||[]).filter(x=>x.itemId===itemId&&!Object.values(s.gear.active).includes(x.id)).sort((a,b)=>b.condition-a.condition||b.quality-a.quality||b.upgrade-a.upgrade||a.id.localeCompare(b.id));}
export function gainGear(s,itemId,n,quality=0){if(s.gear.instances.length+n>LIMIT)throw Error('Limite técnico de equipamentos individuais.');for(let i=0;i<n;i++)s.gear.instances.push(fresh('gear-'+(++s.gear.serial),itemId,quality));}
export function removeGear(s,itemId,n){const ids=new Set(bagGear(s,itemId).reverse().slice(0,n).map(x=>x.id));if(ids.size!==n)throw Error('Equipamento individual indisponível.');s.gear.instances=s.gear.instances.filter(x=>!ids.has(x.id));}
export const conditionFactor=n=>.25+.75*Math.max(0,Math.min(100,n))/100;
export function gearContribution(item,instance,stat){
 const base=item?.[stat]||0;if(!instance)return base;
 return Math.round((base+instance.quality+instance.upgrade*2)*conditionFactor(instance.condition));
}
export function wearGear(s,b){
 const result={};for(const [slot,k] of [['weapon','weaponWear'],['armor','armorWear']]){
  const item=activeGear(s,slot);if(!item||b.gearIds?.[slot]!==item.id)continue;
  const n=Number.isSafeInteger(b[k])?Math.max(0,Math.min(b[k],Math.max(1,b.round||1)*3)):0;
  const before=item.condition;materialWear(item,n);result[slot]=before-item.condition;
 }return result;
}
export function gearServiceQuote(s,c,id,type){
 const x=s.gear?.instances.find(x=>x.id===id),item=c.itensById[x?.itemId],city=c.cidadesById[s.city];if(!x||!item||!['weapon','armor'].includes(slotFor(item)))return null;
 const p=materialProfile(item.id),upgrade=type==='upgradeGear',station=city.estacoes.includes(p.station),skill=Math.min(100,1+Math.floor(Math.sqrt(Math.max(0,s.skills[p.station])*4))+craftBonus(s.alchemy?.field,p.station));
 const gold=upgrade?Math.ceil(item.valor*.35)*(x.upgrade+1):Math.max(1,Math.ceil(item.valor*(100-x.condition)/200));
 const material=upgrade?p.material:null,quantity=upgrade?x.upgrade+1:0;
 const reason=!station?'Requer estação de '+p.station+'.':upgrade?(x.upgrade>=3?'Aprimoramento máximo.':skill<10+10*x.upgrade?'Proficiência insuficiente.':x.condition<100||x.wearRemainder?'Repare antes de aprimorar.':(s.bag[material]||0)<quantity?'Falta '+(c.itensById[material]?.nome||material)+'.':''):x.condition===100&&!x.wearRemainder?'Condição máxima.':'';
 return {id,type,skill:p.station,station:p.station,label:upgrade?'Aprimorar':'Reparar',gold,minutes:upgrade?90:30+Math.ceil((100-x.condition)/5),material,quantity,allowed:!reason&&s.gold>=gold,reason:reason||(s.gold<gold?'Ouro insuficiente.':'')};
}
