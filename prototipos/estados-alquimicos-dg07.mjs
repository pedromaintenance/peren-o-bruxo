/** DG-07: laboratório isolado. Cenários explícitos, nunca regras do jogo. */
const copy=x=>JSON.parse(JSON.stringify(x));
const need=(b,m)=>{if(!b)throw Error(m)};
const own=(o,k)=>Object.hasOwn(o,k);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const positive=x=>integer(x)&&x>0;
const approved=new Set(['aprovado','nome_e_sinergia_aprovados','exemplo_canonico_aprovado']);
export const QA_ROUTES=Object.freeze({pocao:'self',veneno:'other',tonico:'self',elixir:'self',balsamo:'item'});
export function newState({actors=[],items=[],preparations=[]}={}){
 return {clock:0,actors:copy(actors),items:copy(items),preparations:copy(preparations),conditions:[],ledger:{}};
}
function validate(s){
 need(s&&integer(s.clock)&&s.ledger&&typeof s.ledger==='object','Estado inválido');
 for(const list of [s.actors,s.items,s.preparations,s.conditions]){
  need(Array.isArray(list)&&list.every(x=>key(x.id))&&new Set(list.map(x=>x.id)).size===list.length,'Identidades inválidas');
 }
 for(const p of s.preparations)need(Array.isArray(p.effects)&&p.effects.length>0&&p.effects.every(key)&&new Set(p.effects).size===p.effects.length&&Array.isArray(p.known)&&p.known.every(e=>p.effects.includes(e)),'Preparado inválido');
 for(const c of s.conditions)need(key(c.effect)&&key(c.target)&&['actor','item'].includes(c.targetType)&&integer(c.start)&&c.start<=s.clock&&(c.end===null||positive(c.end)&&c.end>c.start)&&Number.isFinite(c.magnitude)&&['temporary','permanent','progressive'].includes(c.mode),'Condição inválida');
}
function ruleFor(policy,family,effect){return policy.rules?.find(x=>x.family===family&&x.effect===effect)}
export function apply(s,cmd,policy){
 validate(s);need(policy?.schema==='peren.dg07.QA_ONLY','Política de QA requerida');
 need(key(cmd?.txId)&&key(cmd.preparation)&&key(cmd.target)&&key(cmd.actor),'Comando inválido');
 const fingerprint=JSON.stringify([cmd.preparation,cmd.target,cmd.actor,cmd.route]);
 const ledgerKey='apply:'+cmd.txId;
 if(own(s.ledger,ledgerKey)){const old=s.ledger[ledgerKey];need(old.fingerprint===fingerprint,'Colisão de transação');return {next:s,applied:false,receipt:copy(old.receipt)}}
 const p=s.preparations.find(x=>x.id===cmd.preparation);
 need(p?.provenance==='qa-dg07-fixture'&&!p.impure,'Preparado fora de QA ou Impuro');
 need(own(QA_ROUTES,p.family)&&QA_ROUTES[p.family]===cmd.route,'Via incompatível');
 const actor=s.actors.find(x=>x.id===cmd.actor);
 need(actor?.alive===true,'Ator indisponível');
 const targetType=cmd.route==='item'?'item':'actor';
 const target=(targetType==='item'?s.items:s.actors).find(x=>x.id===cmd.target);
 need(target&&(targetType==='item'?target.owner===actor.id:target.alive===true),'Alvo inválido');
 need(cmd.route!=='self'||actor.id===target.id,'Autoadministração requerida');
 need(cmd.route!=='other'||actor.id!==target.id,'Outro alvo requerido');
 const pending=[];
 for(const [i,e] of p.effects.entries()){
  const rule=ruleFor(policy,p.family,e);
  need(rule&&rule.targetType===targetType&&Number.isFinite(rule.magnitude)&&rule.magnitude>=0&&['temporary','permanent','progressive'].includes(rule.mode),'Contrato incompleto');
  need(rule.mode==='permanent'?p.family==='elixir'&&rule.explicitPermanence===true:rule.mode==='progressive'?e==='vampirismo'&&rule.explicitProgression===true&&positive(rule.duration):p.family!=='elixir'&&positive(rule.duration),'Temporalidade incompatível');
  if(rule.mode==='progressive')need(Array.isArray(rule.thresholds)&&rule.thresholds.length>0&&rule.thresholds.every((t,j)=>positive(t)&&t<=rule.duration&&(j===0||t>rule.thresholds[j-1])),'Progressão inválida');
  if(targetType==='item')need(Array.isArray(rule.itemKinds)&&rule.itemKinds.includes(target.kind)&&(!target.enchanted||rule.allowEnchanted===true),'Compatibilidade do item não resolvida');
  if(cmd.route==='other')need(policy.resistance?.[target.id]?.[e]==='pass','Resistência não resolvida ou alvo resistiu');
  if(p.family==='elixir')need(policy.confirmPermanent===true,'Confirmação de permanência requerida');
  // Política de QA única: não acumular nem renovar automaticamente.
  need(!s.conditions.some(c=>c.targetType===targetType&&c.target===target.id&&c.effect===e&&(c.end===null||c.end>s.clock||c.mode==='progressive')),'Empilhamento bloqueado');
  const id='cond-'+cmd.txId+'-'+i;need(key(id)&&!s.conditions.some(c=>c.id===id),'Colisão de condição');
  const end=rule.mode==='permanent'?null:s.clock+rule.duration;need(end===null||positive(end),'Relógio excedido');
  pending.push({id,effect:e,targetType,target:target.id,source:p.id,mode:rule.mode,start:s.clock,end,magnitude:rule.magnitude,known:p.known.includes(e),thresholds:rule.mode==='progressive'?[...rule.thresholds]:[]});
 }
 const next=copy(s);next.preparations=next.preparations.filter(x=>x.id!==p.id);next.conditions.push(...pending);
 const receipt={consumed:1,visibleEffects:pending.filter(c=>c.known).map(c=>c.effect)};
 next.ledger[ledgerKey]={fingerprint,receipt:copy(receipt)};validate(next);return {next,applied:true,receipt};
}
export function advance(s,elapsed){
 validate(s);need(integer(elapsed)&&integer(s.clock+elapsed),'Avanço inválido');
 const next=copy(s);next.clock+=elapsed;return next;
}
export function internalConditions(s,targetType,target){
 validate(s);return s.conditions.filter(c=>c.targetType===targetType&&c.target===target&&(c.end===null||s.clock<c.end||c.mode==='progressive')).map(c=>({...copy(c),active:c.end===null||s.clock<c.end,stage:c.mode==='progressive'?c.thresholds.filter(t=>s.clock-c.start>=t).length:null}));
}
export function visibleConditions(s,targetType,target){
 return internalConditions(s,targetType,target).filter(c=>c.known).map(c=>({effect:c.effect,remaining:c.end===null?null:Math.max(0,c.end-s.clock),stage:c.stage}));
}
// Retificação: somente diagnóstico, sem consumir, revelar ocultos ou alterar preparo.
export function inspectRectification(prep,scenario){
 const no=code=>({ready:false,code});
 if(!prep?.impure)return no('nao_impuro');
 if(![65,75,85].includes(scenario?.threshold)||!integer(scenario.skill)||scenario.skill>100)return no('politica_qa_indefinida');
 if(scenario.skill<scenario.threshold||scenario.learned!==true||scenario.instrument!==true)return no('requisitos_insuficientes');
 if(!Array.isArray(prep.known)||!Array.isArray(prep.effects)||!prep.effects.every(e=>prep.known.includes(e)))return no('diagnostico_incompleto');
 if(!prep.effects.every(e=>Number.isFinite(scenario.scores?.[e])))return no('dominancia_indefinida');
 const max=Math.max(...prep.effects.map(e=>scenario.scores[e])),dominant=prep.effects.filter(e=>scenario.scores[e]===max);
 if(dominant.length!==1)return no('empate_pendente');
 return {ready:false,code:'custos_riscos_e_residuos_pendentes',candidateSecondary:prep.effects.filter(e=>e!==dominant[0])};
}
export function classifyRemaining(ids,combos){
 const active=new Set(ids);
 if(combos.incompatibilidades.some(x=>approved.has(x.estado)&&x.efeitos.every(e=>active.has(e))))return 'impuro';
 if(combos.sinergias.some(x=>approved.has(x.estado)&&x.efeitos_necessarios.every(e=>active.has(e))))return 'sinergia';
 return 'comum';
}
