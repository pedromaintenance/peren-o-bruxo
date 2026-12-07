/** DG35: limited individual torso identity, with the original bag count model.
 * An eligible equipped torso is materialized on first treatment. Tracked
 * units retain identity in the bag; untouched stock stays fungible.
 */
import {clockPosition} from './carcaca-time.js';
import {marginalPowerEighths,validatePotency,POTENCY_PROVENANCES} from './alchemy-potency.js';
export const BALM_MODEL='balm-preview-v1',BALM_DURATION=60;
export const TORSO_MODELS=Object.freeze(['ferrugem','prata','ouro-runico','mitral','adamante','osso-ancestral','escama-draconica'].map(x=>'eq-peitoral-de-'+x));
const rules=Object.freeze({aumentar_defesa:{stat:'defense',base:6,label:'Defesa'},resistencia_fogo:{stat:'fire',base:40,label:'Resistência a Fogo'}});
const need=(x,m)=>{if(!x)throw Error(m)},eligible=id=>TORSO_MODELS.includes(id),now=e=>clockPosition(e.worlds.clock);
const projected=Symbol('armor treatment projection');
export function balmPlan(p){
 if(!p||p.family!=='pocao'||!POTENCY_PROVENANCES.includes(p.provenance)||p.classification?.kind==='impuro'||!p.effects?.length||!p.effects.every(e=>Object.hasOwn(rules,e.id)))return null;
 try{validatePotency(p);return p.effects.map(e=>({id:e.id,stat:rules[e.id].stat,amount:Math.floor((rules[e.id].base*marginalPowerEighths(e.origens)+4)/8)}));}catch{return null;}
}
function mint(reg,model,location){
 const serial=reg.nextSerial;need(Number.isSafeInteger(serial)&&serial>0&&serial<Number.MAX_SAFE_INTEGER,'Limite de identidades de armadura.');
 const id='armor-'+serial;need(!reg.units[id],'Identidade de armadura repetida.');
 reg.nextSerial++;reg.units[id]={model,location};return id;
}
export function initializeArmor(env,start=1){
 const r={schema:1,nextSerial:start,units:{}};
 if(eligible(env.character.equip.armor))mint(r,env.character.equip.armor,'equipped');
 return r;
}
const equipped=r=>Object.keys(r.units).find(id=>r.units[id].location==='equipped')||null;
const bagUnits=(r,model)=>Object.keys(r.units).filter(id=>r.units[id].location==='bag'&&r.units[id].model===model).sort((a,b)=>Number(a.slice(6))-Number(b.slice(6)));
export function balmSchedules(env){
 const rows=[],reg=env.armorRegistry;
 for(const [key,r] of Object.entries(env.ledger)){
  if(!Object.hasOwn(r||{},'balm'))continue;
  const b=r.balm,src=env.preparationRegistry?.records?.[r.id];
  need(key==='prepared-use:'+r.id&&r.type==='applyBalm'&&r.quantityConsumed===1&&src?.status==='settled'&&src.settlement?.domain==='equipment'&&src.settlement.reference===key,'Origem de bálsamo divergente.');
  need(b&&Object.keys(b).length===5&&b.model===BALM_MODEL&&reg?.units[b.target]?.model===b.targetModel&&Number.isSafeInteger(b.start)&&b.start>=0&&b.start<=now(env)&&b.end===b.start+BALM_DURATION,'Alvo ou cronologia de bálsamo divergente.');
  const plan=balmPlan(src.source);need(plan,'Fonte de bálsamo inválida.');
  for(const e of plan)rows.push({...e,target:b.target,source:r.id,start:b.start,end:b.end});
 }
 for(const [id,r] of Object.entries(env.preparationRegistry?.records||{}))if(r.settlement?.domain==='equipment')need(rows.some(x=>x.source===id),'Recibo de bálsamo ausente.');
 const intervals=new Map();
 for(const r of rows){const list=intervals.get(r.target)||[];if(!list.some(x=>x.source===r.source))list.push(r);intervals.set(r.target,list);}
 for(const list of intervals.values()){list.sort((a,b)=>a.start-b.start);for(let i=1;i<list.length;i++)need(list[i-1].end<=list[i].start,'Tratamentos sobrepostos.');}
 return rows;
}
export function validateArmor(env,c){
 const r=env.armorRegistry,rows=balmSchedules(env);if(r===undefined)return;
 need(r&&r.schema===1&&Number.isSafeInteger(r.nextSerial)&&r.nextSerial>0&&r.units&&typeof r.units==='object'&&!Array.isArray(r.units),'Registro de armadura inválido.');
 const eq=[];let high=0;
 for(const [id,u] of Object.entries(r.units)){
  const n=/^armor-([1-9]\d*)$/.exec(id);need(n&&Number.isSafeInteger(+n[1])&&u&&eligible(u.model)&&c.itensById[u.model]?.categoria==='armadura'&&['bag','equipped','retired'].includes(u.location),'Identidade de armadura inválida.');
  high=Math.max(high,+n[1]);if(u.location==='equipped')eq.push(id);
  if(u.location==='retired')need(!rows.some(x=>x.target===id&&x.end>now(env)),'Armadura tratada retirada durante efeito ativo.');
 }
 need(r.nextSerial>high&&eq.length===(eligible(env.character.equip.armor)?1:0)&&(!eq.length||r.units[eq[0]].model===env.character.equip.armor),'Armadura equipada divergente.');
 for(const model of TORSO_MODELS)need(bagUnits(r,model).length<=(env.character.bag[model]||0),'Saldo de armaduras divergente.');
}
export function balmTarget(env){
 const r=env.armorRegistry??initializeArmor(env),id=equipped(r);
 return id?{id,model:r.units[id].model}:null;
}
export function beginBalm(env,p,target,c){
 need(env.worlds.clock.dimension==='carcaca'&&env.character.survival.alive&&env.character.hp>0,'Tratamento indisponível nesta dimensão ou condição.');
 need(balmPlan(p),'Preparo sem aplicação de bálsamo disponível.');
 const current=balmTarget(env);need(current&&target===current.id&&c.itensById[current.model]?.categoria==='armadura','Peitoral equipado ou identidade incompatível.');
 need(!balmSchedules(env).some(r=>r.target===target&&r.end>now(env)),'Peitoral já possui tratamento ativo.');
 if(!env.armorRegistry)env.armorRegistry=initializeArmor(env);
 const start=now(env)+2;
 return {model:BALM_MODEL,target,targetModel:current.model,start,end:start+BALM_DURATION};
}
export function moveArmor(env,newModel,requestedId){
 const r=env.armorRegistry;if(!r)return;
 const old=equipped(r);if(old)r.units[old].location='bag';
 if(!eligible(newModel)){need(requestedId===undefined,'Identidade de armadura incompatível.');return;}
 const candidates=bagUnits(r,newModel);
 if(requestedId!==undefined)need(candidates.includes(requestedId),'Instância de armadura indisponível.');
 const id=requestedId??candidates[0];
 if(id)r.units[id].location='equipped';else mint(r,newModel,'equipped');
}
export function reconcileArmorStock(env){
 const r=env.armorRegistry;if(!r)return;
 const rows=balmSchedules(env),active=id=>rows.some(x=>x.target===id&&x.end>now(env));
 for(const model of TORSO_MODELS){
  const bag=bagUnits(r,model),excess=bag.length-(env.character.bag[model]||0);
  if(excess<=0)continue;
  const free=bag.filter(id=>!active(id));need(free.length>=excess,'Não é possível retirar armadura com tratamento ativo da mochila.');
  for(const id of free.slice(0,excess))r.units[id].location='retired';
 }
}
export function armorView(env){
 const r=env.armorRegistry,rows=balmSchedules(env).filter(x=>x.end>now(env));
 return r?Object.entries(r.units).filter(([,u])=>u.location!=='retired').map(([id,u])=>({id,...u,treatments:rows.filter(x=>x.target===id).map(x=>({...x,label:rules[x.id].label,remaining:x.end-now(env)}))})):[];
}
export function projectArmor(char,env){
 const view=armorView(env),map={};
 for(const model of TORSO_MODELS){
  const row=view.find(x=>x.model===model&&x.location==='equipped')||view.filter(x=>x.model===model&&x.location==='bag').sort((a,b)=>Number(a.id.slice(6))-Number(b.id.slice(6)))[0];
  if(row?.treatments.length)map[model]=row.treatments;
 }
 delete char[projected];if(Object.keys(map).length)char[projected]=map;return char;
}
export function armorBonus(char,stat){
 if(!char.survival?.alive||char.hp<=0)return 0;
 return char[projected]?.[char.equip.armor]?.find(x=>x.stat===stat)?.amount||0;
}
export function clearArmorProjection(char){delete char[projected];}
