/** DG17 — comparative QA laboratory; never imported by the live runtime.
 * Intensities are ordinal source metadata. Treat arithmetic as hypotheses,
 * not canon, not a final power cap, and never as a permission to use a flask.
 */
import {resolveDG16} from './alchemy-bench-dg16.js';
import {PREALPHA_RESTORATION} from './prepared-use.js';

export const DG17_SCHEMA='peren.dg17.QA_ONLY.v1';
export const MODELS=Object.freeze(['nucleo','aditivo','marginal','duracao']);
const need=(x,m)=>{if(!x)throw Error(m)};
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const approvedContexts=new Set(['instantaneo_qa','temporario_qa','indefinido']);

// Rational multipliers in eighths: II+II (core=4) is the comparison baseline 1x.
export function sourceProfile(origins){
 need(Array.isArray(origins)&&origins.length>=2&&origins.length<=4,'São necessárias 2–4 fontes distintas.');
 need(origins.every(o=>o&&key(o.ingrediente)&&Number.isSafeInteger(o.intensidade)&&o.intensidade>=1&&o.intensidade<=3),'Origem inválida.');
 need(new Set(origins.map(o=>o.ingrediente)).size===origins.length,'Fonte duplicada.');
 const ranked=origins.map(o=>({ingrediente:o.ingrediente,intensidade:o.intensidade})).sort((a,b)=>b.intensidade-a.intensidade||a.ingrediente.localeCompare(b.ingrediente));
 const core=ranked[0].intensidade+ranked[1].intensidade,extra=ranked.slice(2).reduce((s,o)=>s+o.intensidade,0);
 return {ranked,core,extra,total:core+extra,sourceCount:ranked.length};
}
export function compareModels(origins,scenario='indefinido'){
 need(approvedContexts.has(scenario),'Cenário QA desconhecido.');
 const p=sourceProfile(origins),C=p.core,E=p.extra;
 // Core ignores extra strength; additive counts every source; marginal
 // gives half contribution to surplus; duration diverts surplus to time.
 const power={nucleo:2*C,aditivo:2*(C+E),marginal:2*C+E,duracao:2*C};
 const models=Object.fromEntries(MODELS.map(id=>[id,{
  powerEighths:power[id],
  durationEighths:scenario==='temporario_qa'?(id==='duracao'?8+2*E:8):null,
  // If no temporal contract, split model cannot claim that surplus has an application.
  surplusUse: id==='duracao'&&scenario!=='temporario_qa'?'pendente':id==='duracao'?'tempo_qa':id==='nucleo'?'ignorado_no_modelo':'potencia_qa'
 }]));
 return {schema:DG17_SCHEMA,profile:p,scenario,models,approved:false};
}
export function estimateRestorationQA(effectId,origins,model){
 need(Object.hasOwn(PREALPHA_RESTORATION,effectId),'Sem executor de restauração de referência.');
 need(MODELS.includes(model),'Modelo desconhecido.');
 const q=compareModels(origins,'instantaneo_qa').models[model];
 const base=PREALPHA_RESTORATION[effectId].amount;
 // Integer output for PV/PM only, nearest half up. No actor or resource mutation.
 return {schema:DG17_SCHEMA,effectId,model,referenceAmount:base,amountQA:Math.floor((base*q.powerEighths+4)/8),durationMinutes:null,approved:false};
}
export function estimateTemporaryQA(origins,model,referenceMinutes){
 need(MODELS.includes(model),'Modelo desconhecido.');
 need(Number.isSafeInteger(referenceMinutes)&&referenceMinutes>0&&referenceMinutes<=Math.floor(Number.MAX_SAFE_INTEGER/20),'Referência temporal QA inválida.');
 const q=compareModels(origins,'temporario_qa').models[model];
 return {schema:DG17_SCHEMA,model,referenceMinutes,durationMinutesQA:Math.floor((referenceMinutes*q.durationEighths+4)/8),powerEighths:q.powerEighths,approved:false};
}

/** Compare a real DG16 mixture, re-resolving from canonical sources.
 * DG03 contract groups remain labels; no inference of duration, target,
 * resistance or unit. No cross-group ranking or final dominant name.
 * This is internal diagnostic data and must not be exposed to the player.
 */
export function diagnoseDG17(curadoria,combos,contracts,ingredients){
 need(contracts?.schema==='peren.dg03.contratos_semanticos.v1'&&Array.isArray(contracts.efeitos),'Contratos DG03 ausentes.');
 const rows=new Map(contracts.efeitos.map(e=>[e.id,e]));
 need(rows.size===contracts.efeitos.length,'Contratos duplicados.');
 const mix=resolveDG16(curadoria,combos,ingredients);
 const effects=mix.effects.map(e=>{
  const row=rows.get(e.id);need(row,'Efeito sem contrato DG03: '+e.id);
  const knownRestoration=Object.hasOwn(PREALPHA_RESTORATION,e.id);
  return {id:e.id,group:row.grupo,contractState:row.estado,
   comparison:compareModels(e.origens,knownRestoration?'instantaneo_qa':'indefinido'),
   restorationEstimatesQA:knownRestoration?Object.fromEntries(MODELS.map(m=>[m,estimateRestorationQA(e.id,e.origens,m).amountQA])):null,
   finalPower:null,finalDuration:null,unit:null,approved:false};
 });
 return {schema:DG17_SCHEMA,ingredients:mix.ingredientIds,classification:mix.classification,effects,
  finalDominantEffect:null,dominanceStatus:mix.classification.kind==='comum'&&effects.length>1?'comparacao_heterogenea_pendente':'nao_necessaria_ou_indefinida',
  quality:null,approved:false,executable:false};
}
