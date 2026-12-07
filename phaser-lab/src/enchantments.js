
/** Experimental sigils use already learned spells and canonical materials. */
import {craftBonus} from './exploration-alchemy.js';
import {materialAffinity} from './materials.js';
export const SIGILS=Object.freeze({
 fire:{name:'Ígneo',spell:'mag-raio-de-fogo'},
 ice:{name:'Glacial',spell:'mag-raio-de-gelo'},
 arcane:{name:'Arcano',spell:'mag-misseis-magicos'}
});
export const CRYSTALS=Object.freeze({minor:'mat-cristal-de-alma-menor',major:'mat-cristal-de-alma-maior'});
export const TIERS=Object.freeze({minor:{charges:12,damage:4,ward:.25,level:10},major:{charges:30,damage:8,ward:.40,level:25}});
export const normalizeSigils=raw=>[...new Set((Array.isArray(raw)?raw:[]).filter(id=>Object.hasOwn(SIGILS,id)))];
export function normalizeInscription(raw,item){
 if(!raw||!['arma','armadura','escudo'].includes(item?.categoria)||!Object.hasOwn(SIGILS,raw.element)||!Object.hasOwn(TIERS,raw.tier))return null;
 return {element:raw.element,tier:raw.tier,charges:Number.isSafeInteger(raw.charges)?Math.min(TIERS[raw.tier].charges,Math.max(0,raw.charges)):0};
}
const skill=s=>Math.min(100,1+Math.floor(Math.sqrt(Math.max(0,s.skills.encantamento)*4))+craftBonus(s.alchemy?.field,'encantamento'));
const compatible=item=>['arma','armadura','escudo'].includes(item?.categoria)&&!item.id.startsWith('dmg-');
export function arcaneOffers(s,c){
 const city=c.cidadesById[s.city];if(!city?.estacoes.includes('encantamento'))return [];
 const known=normalizeSigils(s.sigils),out=[];
 function push(type,id,label,minutes,gold,materials,reason='',extra={}){
  const block=reason||Object.entries(materials).find(([k,n])=>(s.bag[k]||0)<n)?.[0];
  out.push({type,id,label,minutes,gold,materials,allowed:!block&&s.gold>=gold,reason:reason||(block?'Falta '+(c.itensById[block]?.nome||block):s.gold<gold?'Ouro insuficiente.':''),...extra});
 }
 for(const [element,sigil] of Object.entries(SIGILS))if(!known.includes(element)){
  push('studySigil',element,'Estudar sigilo '+sigil.name,90,8,{'mat-tinta-runica':1},!s.learned.includes(sigil.spell)?'Aprenda '+(c.magiasById[sigil.spell]?.nome||sigil.spell)+' primeiro.':skill(s)<5?'Encantamento 5 necessário.':'',{element});
 }
 for(const x of s.gear?.instances||[]){
  const item=c.itensById[x.itemId];if(!compatible(item))continue;
  const e=x.inscription;
  if(e){
   const tier=TIERS[e.tier],name=item.nome+' ('+x.id+')',label=SIGILS[e.element].name;
   push('rechargeGear',x.id,'Recarregar '+name,30,0,{[CRYSTALS[e.tier]]:1},e.charges===tier.charges?'Cargas completas.':'',{element:e.element,tier:e.tier});
   push('disenchantGear',x.id,'Desencantar '+name,45,0,{},'',{element:e.element,tier:e.tier});
  }else for(const element of known)for(const [tier,t] of Object.entries(TIERS)){
   push('enchantGear',x.id,'Inscrever '+SIGILS[element].name+' '+(tier==='minor'?'menor':'maior')+' em '+item.nome+' ('+x.id+')',90,0,{[CRYSTALS[tier]]:1,'mat-po-de-gema':1},skill(s)<t.level?'Encantamento '+t.level+' necessário.':x.condition<100?'Repare o exemplar primeiro.':'',{element,tier});
  }
 }
 return out;
}
export function arcaneQuote(s,c,command){return arcaneOffers(s,c).find(q=>q.type===command.type&&q.id===command.id&&(command.type!=='enchantGear'||q.element===command.element&&q.tier===command.tier))||null;}
export function battleInscription(x){return x?.inscription?{...x.inscription,id:x.id,affinity:materialAffinity(x.itemId,x.inscription.element)}:null;}
export function spendInscription(b,slot,element){
 const e=b.inscriptions?.[slot];if(!e||e.charges<=0||element&&e.element!==element)return null;
 const t=TIERS[e.tier];if(!t)return null;
 b.inscriptions={...b.inscriptions,[slot]:{...e,charges:e.charges-1}};
 return {...e,...t,damage:t.damage+(e.affinity?.damage||0),ward:t.ward+(e.affinity?.ward||0)};
}
export function settleInscription(s,b,slot){
 const x=s.gear?.instances.find(x=>x.id===s.gear.active[slot]),e=x?.inscription,end=b.inscriptions?.[slot];
 if(!e||!end||end.id!==x.id||e.element!==end.element||e.tier!==end.tier||!Number.isSafeInteger(end.charges))return 0;
 const spent=Math.max(0,Math.min(e.charges,e.charges-end.charges,Math.max(1,b.round||1)));
 e.charges-=spent;return spent;
}
export const inscriptionLabel=e=>e?SIGILS[e.element].name+' · '+e.charges+'/'+TIERS[e.tier].charges+' cargas':'Sem inscrição';
