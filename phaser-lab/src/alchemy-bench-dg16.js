/** DG16: bancada candidata sobre snapshot Phaser, NÃO ligada ao runtime.
 * Frascos QA ficam fora do envelope de save e não podem ser usados ou vendidos.
 * O relógio e a fisiologia pertencem exclusivamente ao executor Phaser existente.
 */
import {curatedItems,effectFamily,resolveAlchemyPair} from './alchemy.js';
import {applyTransaction,actionMinutes,PHASER_SCHEMA} from './progress.js';
import {clockPosition} from './carcaca-time.js';

export const DG16_SCHEMA='peren.dg16.QA_ONLY.v1';
export const MAX_PREPARATIONS=400;
const approved=new Set(['aprovado','nome_e_sinergia_aprovados','exemplo_canonico_aprovado']);
const own=(o,k)=>Object.hasOwn(o,k);
const rec=x=>x&&typeof x==='object'&&!Array.isArray(x);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,70}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const clone=x=>JSON.parse(JSON.stringify(x));
const need=(x,m)=>{if(!x)throw Error(m)};
const count=x=>Number.isSafeInteger(x)&&x>=0;
export function resolveDG16(curadoria,combos,ingredients){
 need(Array.isArray(ingredients)&&ingredients.length>=2&&ingredients.length<=4&&ingredients.every(key)&&new Set(ingredients).size===ingredients.length,'Escolha 2–4 tipos distintos.');
 need(combos?.schema==='peren.alquimia.interacoes.v1'&&Array.isArray(combos.sinergias)&&Array.isArray(combos.incompatibilidades),'Catálogo de interações não fornecido.');
 const ids=[...ingredients].sort(),items=curatedItems(curadoria),map=new Map();
 for(const id of ids){
  need(own(items,id)&&Array.isArray(items[id].atributos),'Ingrediente desconhecido.');
  const observed=new Set();
  for(const a of items[id].atributos){
   need(rec(a)&&key(a.id)&&Number.isSafeInteger(a.intensidade)&&a.intensidade>=1&&a.intensidade<=3&&!observed.has(a.id),'Curadoria inválida.');
   observed.add(a.id);
   if(!map.has(a.id))map.set(a.id,[]);
   map.get(a.id).push({id,nome:a.nome,intensidade:a.intensidade});
  }
 }
 const effects=ids.length===2?resolveAlchemyPair(curadoria,ids).effects:
  [...map].filter(([,src])=>src.length>=2).map(([id,src])=>({
   id,nome:src.find(s=>s.nome)?.nome||id,familia:effectFamily(id),
   origens:src.map(s=>({ingrediente:s.id,intensidade:s.intensidade})).sort((a,b)=>a.ingrediente.localeCompare(b.ingrediente))
  })).sort((a,b)=>a.id.localeCompare(b.id));
 const active=new Set(effects.map(e=>e.id));
 const matches=(rows,field)=>rows.filter(r=>approved.has(r.estado)&&Array.isArray(r[field])&&r[field].length>0&&r[field].every(e=>active.has(e))).sort((a,b)=>a.id.localeCompare(b.id));
 const incompat=matches(combos.incompatibilidades,'efeitos'),syn=matches(combos.sinergias,'efeitos_necessarios');
 const classification={kind:incompat.length?'impuro':syn.length===1?'sinergia':syn.length>1?'sinergias_multiplas':'comum',
  name:incompat.length?'Impuro':syn.length===1?syn[0].nome:null,
  incompatibilityIds:incompat.map(r=>r.id),synergyIds:syn.map(r=>r.id)};
 return {valid:effects.length>0,ingredientIds:ids,effects,classification};
}
function validateBench(s){
 need(s?.schema===DG16_SCHEMA&&s.envelope?.schema===PHASER_SCHEMA&&rec(s.ledger)&&Array.isArray(s.preparations),'Snapshot DG16 inválido.');
 const e=s.envelope,ch=e.character;
 need(count(e.revision)&&rec(e.ledger)&&rec(ch?.bag)&&rec(ch?.alchemy?.known)&&Array.isArray(ch?.alchemy?.preparations)&&rec(e.worlds?.clock),'Envelope inválido.');
 const all=[...ch.alchemy.preparations,...s.preparations];
 need(all.every(p=>rec(p)&&typeof p.id==='string'&&p.id.length>0)&&new Set(all.map(p=>p.id)).size===all.length,'Identidade duplicada.');
 need(all.length<=MAX_PREPARATIONS,'Inventário acima do limite; preserve o original e revise manualmente.');
 need(s.preparations.every(p=>p.provenance==='qa-dg16-v1'&&p.family===null),'Instância QA inválida.');
 return ch;
}
export function createDG16Bench(envelope){
 const s={schema:DG16_SCHEMA,envelope:clone(envelope),preparations:[],ledger:{}};
 validateBench(s);return s;
}
function checkStation(s,c){
 const ch=validateBench(s);
 need(ch.survival?.alive===true&&ch.hp>0,'Peren não pode agir.');
 need(c.cidadesById[ch.city]?.estacoes?.includes('alquimia'),'A mistura exige uma bancada alquímica.');
 return ch;
}
function checkStock(ch,m,c){
 for(const id of m.ingredientIds)need(own(c.itensById,id)&&Number.isSafeInteger(ch.bag[id])&&ch.bag[id]>=1,'Ingredientes insuficientes.');
}
export function previewDG16(s,c,combos,ingredients){
 const ch=checkStation(s,c),m=resolveDG16(c.curadoria_ingredientes,combos,ingredients);
 checkStock(ch,m,c);
 // Never leak validity, hidden count, origins, intensity or classification.
 return {ingredientIds:m.ingredientIds,knownEffectIds:m.effects.filter(e=>e.origens.filter(o=>ch.alchemy.known[o.ingrediente]?.includes(e.id)).length>=2).map(e=>e.id),canAttempt:true};
}
export function brewDG16(s,c,combos,command){
 const ch=validateBench(s);
 need(key(command?.txId)&&command.txId.length<=55,'Identidade de transação inválida.');
 need(Array.isArray(command.ingredients)&&command.ingredients.length>=2&&command.ingredients.length<=4&&command.ingredients.every(key)&&new Set(command.ingredients).size===command.ingredients.length,'Ingredientes inválidos.');
 const fingerprint=JSON.stringify([...command.ingredients].sort()),ledgerKey='brew:'+command.txId;
 if(own(s.ledger,ledgerKey)){
  const old=s.ledger[ledgerKey];need(old.fingerprint===fingerprint,'Colisão de transação.');
  return {next:s,applied:false,receipt:clone(old.receipt)};
 }
 checkStation(s,c);
 const m=resolveDG16(c.curadoria_ingredientes,combos,command.ingredients);
 checkStock(ch,m,c);
 const id='preparo-dg16-'+command.txId;
 need(![...ch.alchemy.preparations,...s.preparations].some(p=>p.id===id)&&!own(s.envelope.ledger,'prepared-use:'+id),'Colisão de identidade.');
 // DG06 rule: no new valid batch if full; failed attempts still consume ingredients.
 if(m.valid)need(ch.alchemy.preparations.length+s.preparations.length<MAX_PREPARATIONS,'Limite de preparados atingido. Nenhum item foi descartado.');
 const next=clone(s),char=next.envelope.character;
 for(const ing of m.ingredientIds){char.bag[ing]--;if(!char.bag[ing])delete char.bag[ing]}
 char.skills.alquimia+=m.valid?7:1; // existing pair behavior, QA-only for 3–4
 let receipt={valid:m.valid,consumed:m.ingredientIds.length};
 if(m.valid){
  for(const e of m.effects)for(const o of e.origens)char.alchemy.known[o.ingrediente]=[...new Set([...(char.alchemy.known[o.ingrediente]||[]),e.id])].sort();
  next.preparations.push({id,provenance:'qa-dg16-v1',family:null,ingredients:m.ingredientIds,effects:m.effects,classification:m.classification,potency:null,duration:null});
  char.crafted++;
  receipt={...receipt,preparationId:id,knownEffectIds:m.effects.map(e=>e.id),classification:m.classification};
 }else char.alchemy.failed++;
 // Use real clock/physiology/historical transitions; 50 min is existing pair
 // and DG06 QA policy. 3–4 timing not homologated, no separate elapsed counter.
 const before=clockPosition(next.envelope.worlds.clock);
 const moved=applyTransaction(next.envelope,{type:'passTime',minutes:actionMinutes('brewPair')},c);
 next.envelope=moved.next;
 receipt={...receipt,minutes:clockPosition(next.envelope.worlds.clock)-before,dailyActions:0};
 next.ledger[ledgerKey]={fingerprint,receipt:clone(receipt)};
 validateBench(next);
 return {next,applied:true,receipt};
}
