// Estado puramente experimental; não escreve save nem altera estatísticas do jogo.
import {slots} from './identidade-equipamentos-dg04.mjs';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const validCount=n=>Number.isSafeInteger(n)&&n>=0;
export function emptyEquipment(bag={}){return {schema:'dg04-qa-v1',bag:{...bag},equip:Object.fromEntries(slots.map(s=>[s,null])),ammo:{}}}
export function validateState(s,catalog){
 const byId=new Map(catalog.records.map(x=>[x.id,x]));
 if(s?.schema!=='dg04-qa-v1'||!s.bag||!s.equip||!s.ammo)throw Error('Schema inválido');
 if(Object.keys(s.equip).length!==slots.length||slots.some(k=>!own(s.equip,k)))throw Error('Slots inválidos');
 for(const [id,n] of Object.entries(s.bag))if(!byId.has(id)||!validCount(n))throw Error('Estoque inválido');
 for(const [id,n] of Object.entries(s.ammo))if(!byId.get(id)?.unidades_por_pacote||!validCount(n))throw Error('Munição inválida');
 for(const slot of slots){const id=s.equip[slot];if(id!==null&&!byId.get(id)?.slots_propostos.includes(slot))throw Error('Ocupação inválida');}
 if(byId.get(s.equip.weapon)?.maos===2&&s.equip.offhand)throw Error('Conflito entre mãos');
 return byId;
}
export function equipmentCommand(state,command,catalog){
 const byId=validateState(state,catalog),next=structuredClone(state),fail=msg=>({ok:false,state,reason:msg});
 const inc=(id,n)=>{const q=(next.bag[id]||0)+n;if(!validCount(q))throw Error('Saldo inválido');if(q)next.bag[id]=q;else delete next.bag[id]};
 if(command?.context!=='exploration')return fail('contexto');
 const {type,id,slot}=command,item=byId.get(id);
 if(type==='equip'){
  if(!item?.slots_propostos.includes(slot)||!(next.bag[id]>0))return fail('slot_ou_estoque');
  if(slot==='weapon'&&item.maos===2&&next.equip.offhand||slot==='offhand'&&byId.get(next.equip.weapon)?.maos===2)return fail('maos_ocupadas');
  if(next.equip[slot]===id)return fail('ja_equipado');
  const old=next.equip[slot];inc(id,-1);if(old)inc(old,1);next.equip[slot]=id;
 }else if(type==='unequip'){
  if(!slots.includes(slot)||!next.equip[slot])return fail('slot_vazio');
  inc(next.equip[slot],1);next.equip[slot]=null;
 }else if(type==='openAmmo'){
  if(!item?.unidades_por_pacote||!(next.bag[id]>0))return fail('pacote_ausente');
  inc(id,-1);next.ammo[id]=(next.ammo[id]||0)+item.unidades_por_pacote;
 }else return fail('comando_desconhecido');
 validateState(next,catalog);return {ok:true,state:next};
}
// Não dispara nem consome; apenas contrato de intenção, não autoriza combate.
export function attackIntent(state,catalog){
 const index=validateState(state,catalog),w=index.get(state.equip.weapon);
 if(!w)return {ready:false,reason:'sem_arma'};
 if(w.papel_proposto==='controle')return {ready:false,role:'controle',directDamage:0,reason:'resistencia_duracao_pendentes'};
 if(w.municao&&!(state.ammo[w.municao.id]>=w.municao.unidades_por_disparo))return {ready:false,role:w.papel_proposto,reason:'municao_insuficiente'};
 return {ready:false,role:w.papel_proposto,ammoRequirement:w.municao||null,reason:'executor_combate_nao_integrado'};
}
export function arcaneAbilities(state,catalog){const ix=validateState(state,catalog);return slots.flatMap(s=>ix.get(state.equip[s])?.encantamento.efeitos_aprovados||[])}
