/** DG-06: bancada experimental 2–4 tipos; sem import no jogo. */
import {examineMixture} from '../prototipos/estudo-fontes-adicionais.mjs';
import {inspectPreparationContract} from '../ferramentas/gate-semantico-alquimia.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const need=(b,m)=>{if(!b)throw Error(m)};
const own=(o,k)=>Object.hasOwn(o,k);
const safeKey=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
export const QA_POLICY=Object.freeze({schema:'peren.dg06.qa.v1',maxPreparations:400,minutesPerAttempt:50,consumeFailed:true});
export function createBench(bag={},known={},preparations=[]){
 return {bag:clone(bag),known:clone(known),preparations:clone(preparations),failed:0,elapsed:0,ledger:{}};
}
function validate(state,cur){
 need(state&&state.bag&&state.known&&Array.isArray(state.preparations)&&state.ledger,'Estado inválido');
 for(const [id,q] of Object.entries(state.bag))need(safeKey(id)&&Number.isSafeInteger(q)&&q>0,'Estoque inválido');
 for(const [id,arr] of Object.entries(state.known))need(own(cur.itens,id)&&Array.isArray(arr)&&new Set(arr).size===arr.length&&arr.every(e=>cur.itens[id].atributos.some(a=>a.id===e)),'Conhecimento inválido');
 need(new Set(state.preparations.map(p=>p.id)).size===state.preparations.length&&state.preparations.every(p=>safeKey(p.id)),'Instâncias inválidas');
 need(Number.isSafeInteger(state.elapsed)&&state.elapsed>=0&&Number.isSafeInteger(state.failed)&&state.failed>=0,'Contadores inválidos');
}
const supported=(state,id,e)=>state.known[id]?.includes(e)===true;
export function previewBench(state,cur,combos,ids){
 validate(state,cur);const mix=examineMixture(cur,combos,ids);
 need(mix.ingredientIds.every(id=>state.bag[id]>0),'Ingredientes insuficientes');
 const knownEffectIds=mix.effects.filter(e=>e.origins.filter(o=>supported(state,o.ingredientId,e.id)).length>=2).map(e=>e.id);
 // Não revela existência, intensidade, classificação, número de efeitos ocultos nem validade real.
 return {ingredientIds:mix.ingredientIds,knownEffectIds,canAttempt:true};
}
function classify(mix,combos){
 const c=mix.classification;
 if(c.impure)return {kind:'impuro',name:'Impuro',family:null};
 if(c.approvedSynergyIds.length===1){const row=combos.sinergias.find(x=>x.id===c.approvedSynergyIds[0]);return {kind:'sinergia',name:row.nome,family:row.visual?.familia_base??null}}
 if(c.approvedSynergyIds.length>1)return {kind:'sinergias_multiplas',name:null,family:null};
 return {kind:'comum',name:null,family:null};
}
export function brew(state,cur,combos,command,policy=QA_POLICY){
 validate(state,cur);need(policy===QA_POLICY,'Política experimental requerida');
 need(safeKey(command?.txId),'Transação inválida');
 need(Array.isArray(command.ingredientIds)&&command.ingredientIds.every(safeKey),'Ingredientes inválidos');
 const ids=[...command.ingredientIds].sort(),fingerprint=JSON.stringify(ids);
 const key='brew:'+command.txId;
 if(own(state.ledger,key)){const old=state.ledger[key];need(old.fingerprint===fingerprint,'Colisão de transação');return {next:state,applied:false,receipt:clone(old.receipt)}}
 previewBench(state,cur,combos,ids);
 const mix=examineMixture(cur,combos,ids);
 const id='preparo-dg06-'+command.txId;
 need(id.length<=80&&!state.preparations.some(p=>p.id===id),'Colisão de instância');
 if(mix.effects.length)need(state.preparations.length<policy.maxPreparations,'Limite de instâncias; não descartar antigas');
 const s=clone(state);
 for(const ing of ids){s.bag[ing]--;if(!s.bag[ing])delete s.bag[ing]}
 s.elapsed+=policy.minutesPerAttempt;need(Number.isSafeInteger(s.elapsed),'Tempo excedido');
 let receipt={valid:false,consumed:ids.length,elapsed:policy.minutesPerAttempt};
 if(mix.effects.length){
  // Somente a fonte que realmente contém o efeito aprende; regra de dois tipos preservada.
  for(const e of mix.effects)for(const o of e.origins)s.known[o.ingredientId]=[...new Set([...(s.known[o.ingredientId]||[]),e.id])].sort();
  const classification=classify(mix,combos);
  const prep={id,provenance:'qa-dg06-v1',ingredients:mix.ingredientIds,effects:mix.effects,classification,family:classification.family,knownEffectIds:mix.effects.map(e=>e.id),potency:null,duration:null};
  s.preparations.push(prep);
  receipt={valid:true,consumed:ids.length,elapsed:policy.minutesPerAttempt,preparationId:id,knownEffectIds:prep.knownEffectIds,classification};
 }else{s.failed++;need(Number.isSafeInteger(s.failed),'Contador excedido')}
 s.ledger[key]={fingerprint,receipt:clone(receipt)};validate(s,cur);
 return {next:s,applied:true,receipt};
}
export function inspectDG06Use(prep,contracts,context){
 if(prep?.provenance!=='qa-dg06-v1')return {ready:false,code:'fora_do_experimento'};
 if(prep.classification.kind==='impuro')return {ready:false,code:'purificacao_sem_contrato'};
 // Nem os efeitos restauradores autorizam consumir uma instância DG-06: falta integração.
 const diagnosis=inspectPreparationContract(contracts,prep,context);
 return {ready:false,code:'instancia_experimental_sem_executor',semanticCandidate:diagnosis.ready};
}
export function inspectPurification(prep){
 return {ready:false,code:prep?.classification?.kind==='impuro'?'regra_de_purificacao_pendente':'nao_impuro'};
}
