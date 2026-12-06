/** DG-09: contratos de objetos mágicos. Modelo isolado, sem poderes reais. */
const cp=x=>JSON.parse(JSON.stringify(x));
const need=(b,m)=>{if(!b)throw Error(m)};
const own=(o,k)=>Object.hasOwn(o,k);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const int=x=>Number.isSafeInteger(x)&&x>=0;
export function inspectLegacyRecipe(row,city,level,bag){
 const no=code=>({ready:false,code});
 if(!row?.receita)return no('sem_receita');
 if(!city?.estacoes?.includes('encantamento'))return no('sem_oficina');
 if(!int(level)||level<row.receita.nivel||level>100)return no('pericia_insuficiente');
 if(!row.receita.ingredientes.every(i=>int(i.quantidade)&&i.quantidade>0&&int(bag[i.item])&&bag[i.item]>=i.quantidade))return no('insumos_insuficientes');
 return {ready:true,code:'somente_simulacao_legada'};
}
export function inspectCatalogUse(row,operation){
 return {ready:false,code:!row?'id_desconhecido':operation==='craft'&&row.artefato_candidato?'artefato_requer_proveniencia':operation==='craft'&&!row.receita?'sem_receita':'contrato_individual_nao_homologado'};
}
export function newState(actor='peren'){need(key(actor),'Ator inválido');return {actor,instances:[],uniqueHistory:[],knowledge:[],slots:{},ledger:{},clock:0,observations:[]}}
function validate(s){
 need(s&&key(s.actor)&&int(s.clock)&&s.ledger&&s.slots,'Estado inválido');
 for(const a of [s.instances,s.uniqueHistory,s.knowledge,s.observations])need(Array.isArray(a),'Registro inválido');
 need(s.instances.every(x=>key(x.id)&&key(x.kind)&&int(x.charges)&&typeof x.curseLocked==='boolean'&&(x.boundTo===null||x.boundTo===s.actor))&&new Set(s.instances.map(x=>x.id)).size===s.instances.length,'Instâncias inválidas');
 need(s.uniqueHistory.every(key)&&new Set(s.uniqueHistory).size===s.uniqueHistory.length,'Histórico inválido');
 need(s.knowledge.every(key)&&new Set(s.knowledge).size===s.knowledge.length&&s.knowledge.every(id=>s.instances.some(x=>x.id===id)),'Conhecimento inválido');
 need(new Set(Object.values(s.slots)).size===Object.values(s.slots).length&&Object.entries(s.slots).every(([k,id])=>key(k)&&s.instances.some(x=>x.id===id)),'Slots inválidos');
}
export function transaction(s,cmd,env){
 validate(s);need(env?.schema==='peren.dg09.QA_ONLY','Ambiente de QA necessário');
 need(key(cmd?.txId)&&key(cmd.id)&&['acquire','identify','bind','equip','activate','unequip','unbind','discard','advance'].includes(cmd.type),'Comando inválido');
 const signature=JSON.stringify([cmd.type,cmd.id,cmd.kind??null,cmd.source??null,cmd.context??null,cmd.elapsed??null]);
 const lk='tx:'+cmd.txId;
 if(own(s.ledger,lk)){const old=s.ledger[lk];need(old.signature===signature,'Colisão de transação');return {next:s,applied:false,receipt:cp(old.receipt)}}
 const next=cp(s);let receipt={type:cmd.type,id:cmd.id};
 if(cmd.type==='advance'){
  need(int(cmd.elapsed)&&int(next.clock+cmd.elapsed),'Tempo inválido');next.clock+=cmd.elapsed;
 }else if(cmd.type==='acquire'){
  const t=env.fixtures.find(t=>t.id===cmd.kind);
  need(t?.provenance==='qa-dg09-fixture'&&key(t.id)&&int(t.charges)&&Array.isArray(t.sources)&&t.sources.includes(cmd.source),'Origem não autorizada');
  need(!next.instances.some(x=>x.id===cmd.id),'Instância duplicada');
  need(!t.unique||!next.uniqueHistory.includes(t.id),'Singularidade preservada');
  if(t.unique)next.uniqueHistory.push(t.id);
  next.instances.push({id:cmd.id,kind:t.id,charges:t.charges,boundTo:null,curseLocked:false});
 }else{
  const instance=next.instances.find(x=>x.id===cmd.id);need(instance,'Objeto indisponível');
  const t=env.fixtures.find(t=>t.id===instance.kind);need(t?.provenance==='qa-dg09-fixture','Sem contrato');
  const slot=Object.keys(next.slots).find(k=>next.slots[k]===instance.id);
  const identified=next.knowledge.includes(instance.id);
  if(cmd.type==='identify'){
   need(!identified&&env.identificationAllowed===true,'Identificação indisponível');next.knowledge.push(instance.id);
  }else if(cmd.type==='bind'){
   need(identified&&t.requiresBond===true&&instance.boundTo===null&&env.bondAllowed===true,'Vínculo indisponível');
   need(next.instances.filter(x=>x.boundTo===s.actor).length<env.bondLimit,'Limite de vínculo');
   need(!t.sentient||env.sentientConsent?.[instance.id]===true,'Consentimento da entidade não confirmado');
   instance.boundTo=s.actor;
  }else if(cmd.type==='equip'){
   need(identified&&key(t.slot)&&!own(next.slots,t.slot)&&!slot,'Slot indisponível');
   next.slots[t.slot]=instance.id;
   if(t.cursed)instance.curseLocked=true;
  }else if(cmd.type==='activate'){
   need(identified&&key(t.effect)&&Array.isArray(t.contexts)&&t.contexts.includes(cmd.context),'Ativação sem contrato');
   need(!t.requiresBond||instance.boundTo===s.actor,'Vínculo requerido');
   need(!t.requiresEquip||slot===t.slot,'Equipamento requerido');
   need(!t.sentient||env.sentientConsent?.[instance.id]===true,'Consentimento da entidade não confirmado');
   need(instance.charges>0,'Sem cargas');
   instance.charges--;
   // Observação abstrata; não atribui ataque, defesa, dano, cura ou transformação.
   next.observations.push({instance:instance.id,effect:t.effect,clock:next.clock});
   receipt.effect=t.effect;
  }else if(cmd.type==='unequip'){
   need(slot&&!instance.curseLocked,'Remoção bloqueada');delete next.slots[slot];
  }else if(cmd.type==='unbind'){
   need(instance.boundTo===s.actor&&!instance.curseLocked,'Desvinculação bloqueada');instance.boundTo=null;
  }else if(cmd.type==='discard'){
   need(!slot&&instance.boundTo===null&&!instance.curseLocked,'Objeto vinculado');
   next.instances=next.instances.filter(x=>x.id!==instance.id);next.knowledge=next.knowledge.filter(x=>x!==instance.id);
  }
 }
 validate(next);next.ledger[lk]={signature,receipt:cp(receipt)};
 return {next,applied:true,receipt};
}
export function viewInstance(s,id,env){
 validate(s);const i=s.instances.find(x=>x.id===id);if(!i)return null;
 if(!s.knowledge.includes(id))return {id,identified:false};
 const t=env.fixtures.find(x=>x.id===i.kind);
 return {id,identified:true,kind:i.kind,charges:i.charges,bound:i.boundTo===s.actor,effect:t.effect,curseLocked:i.curseLocked};
}
