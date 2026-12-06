/** DG-12: read-only index and integration gate. No gameplay executor. */
const need=(v,m)=>{if(!v)throw Error(m)};
export function indexMetadata(matrix){
 need(matrix?.schema==='peren.dg12.metadados.v1','Schema inválido');
 const map=new Map(matrix.records.map(r=>[r.id,r]));need(map.size===matrix.records.length,'ID duplicado');return map;
}
export function dependencyGraph(recipes){
 const producers=new Map(),consumers=new Map(),edges=new Map();
 for(const r of recipes){
  need(!edges.has(r.id),'Receita duplicada');edges.set(r.id,new Set());
  if(!producers.has(r.resultado))producers.set(r.resultado,[]);
  producers.get(r.resultado).push(r.id);
  for(const i of r.ingredientes){
   if(!consumers.has(i.item))consumers.set(i.item,new Set());consumers.get(i.item).add(r.id);
  }
 }
 for(const [id,from] of producers)for(const a of from)for(const b of consumers.get(id)||[])edges.get(a).add(b);
 // Kahn: remaining vertices may be cyclic OR downstream of a cycle.
 const indegree=new Map([...edges.keys()].map(k=>[k,0]));
 for(const targets of edges.values())for(const t of targets)indegree.set(t,indegree.get(t)+1);
 const queue=[...indegree].filter(([,d])=>d===0).map(([k])=>k),order=[];
 for(let i=0;i<queue.length;i++){const id=queue[i];order.push(id);for(const t of edges.get(id)){const d=indegree.get(t)-1;indegree.set(t,d);if(d===0)queue.push(t)}}
 return {links:[...edges.values()].reduce((n,s)=>n+s.size,0),order,unresolved:[...indegree].filter(([,d])=>d>0).map(([k])=>k),hasCycle:order.length!==edges.size};
}
export function inspectInteraction(matrix,effectIds){
 need(Array.isArray(effectIds)&&new Set(effectIds).size===effectIds.length,'Efeitos inválidos');
 const valid=new Set(matrix.effects.map(e=>e.id));need(effectIds.every(id=>valid.has(id)),'Efeito desconhecido');
 const active=new Set(effectIds),matches=matrix.interactions.filter(x=>x.efeitos.every(e=>active.has(e)));
 const incompatible=matches.filter(x=>x.tipo==='incompatibilidade'&&x.estado==='exemplo_canonico_aprovado');
 const approved=matches.filter(x=>x.tipo==='sinergia'&&x.estado==='nome_e_sinergia_aprovados');
 return {effects:[...effectIds],classification:!effectIds.length?'sem_efeitos':incompatible.length?'impuro':approved.length===1?'sinergia':approved.length>1?'dominancia_pendente':'comum',approved:approved.map(x=>x.id),incompatible:incompatible.map(x=>x.id),candidates:matches.filter(x=>x.tipo==='candidato').map(x=>x.id),bonus:null,ready:false};
}
export function inspectHandoff(manifest,id){
 const x=manifest.components.find(x=>x.id===id);
 if(!x)return {ready:false,code:'componente_desconhecido'};
 return {ready:false,code:x.state==='candidate_data_patch'?'requer_portar_fonte_e_revalidar':'sem_integracao_homologada',pending:[...x.pending]};
}
export function inspectTransfer(value,destination){
 if(!value||typeof value!=='object')return {ready:false,code:'registro_invalido'};
 // Separate schemas never silently coerce fixture, QA instance or catalog metadata.
 return {ready:false,code:'adaptador_nao_homologado',source:value.provenance??value.schema??null,destination};
}
