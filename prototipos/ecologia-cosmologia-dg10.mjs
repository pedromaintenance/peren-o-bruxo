/** DG-10: laboratório de proveniência e extração, sem integração ao jogo. */
const clone=x=>JSON.parse(JSON.stringify(x));
const need=(b,m)=>{if(!b)throw Error(m)};
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const integer=x=>Number.isSafeInteger(x)&&x>=0;
const own=(o,k)=>Object.hasOwn(o,k);
export function inspectResource(row,region){
 if(!row||!region)return {fieldEvidence:false,ready:false,code:'registro_desconhecido'};
 if(row.exclusividade&&row.exclusividade!==region.city)return {fieldEvidence:row.regioes_fonte_paralela.includes(region.id),ready:false,code:'fora_da_zona_exclusiva'};
 return {fieldEvidence:row.regioes_fonte_paralela.includes(region.id),ready:false,code:'proveniencia_e_metodo_pendentes'};
}
export function inspectMonster(row){
 return {ready:false,code:row?'tipo_habitat_e_loot_pendentes':'registro_desconhecido'};
}
export function newState({region='qa-coast',bag={},tools=[],nodes=[],clock=0}={}){
 const s=clone({region,bag,tools,nodes,clock,ledger:{},records:[]});validate(s);return s;
}
function validate(s){
 need(s&&key(s.region)&&integer(s.clock)&&s.ledger&&Array.isArray(s.records),'Estado inválido');
 need(s.bag&&typeof s.bag==='object'&&!Array.isArray(s.bag),'Estoque inválido');
 for(const [id,n] of Object.entries(s.bag))need(key(id)&&integer(n)&&n>0,'Quantidade inválida');
 need(Array.isArray(s.tools)&&s.tools.every(key)&&new Set(s.tools).size===s.tools.length,'Ferramentas inválidas');
 need(Array.isArray(s.nodes)&&new Set(s.nodes.map(x=>x.id)).size===s.nodes.length,'Nós duplicados');
 for(const n of s.nodes)need(key(n.id)&&key(n.resource)&&key(n.region)&&integer(n.remaining)&&n.provenance==='qa-dg10-fixture','Nó inválido');
}
export function collect(s,cmd,env){
 validate(s);need(env?.schema==='peren.dg10.QA_ONLY','Política de QA requerida');
 need(key(cmd?.txId)&&key(cmd.nodeId)&&integer(cmd.quantity)&&cmd.quantity>0,'Comando inválido');
 const sig=JSON.stringify([cmd.nodeId,cmd.quantity]);const lk='collect:'+cmd.txId;
 if(own(s.ledger,lk)){const old=s.ledger[lk];need(old.sig===sig,'Colisão de transação');return {next:s,applied:false,receipt:clone(old.receipt)}}
 const node=s.nodes.find(n=>n.id===cmd.nodeId);
 need(node&&node.region===s.region,'Nó fora da região');
 const rule=env.rules.find(x=>x.resource===node.resource&&x.region===node.region);
 need(rule?.provenance==='qa-dg10-fixture'&&rule.approvedForQA===true&&key(rule.method)&&integer(rule.minutes)&&rule.minutes>0,'Origem ou método sem contrato');
 need(!rule.tool||s.tools.includes(rule.tool),'Ferramenta requerida');
 need(rule.access===true,'Acesso não autorizado');
 // Vestígio, presente e coleta não são sinônimos de matar criatura.
 if(rule.sourceKind==='sapient')need(rule.method==='gift'&&rule.consent===true,'Agência da fonte não resolvida');
 need(rule.sourceKind!=='unknown','Natureza da fonte pendente');
 need(node.remaining>=cmd.quantity,'Recurso esgotado');
 const next=clone(s),n=next.nodes.find(x=>x.id===node.id);
 n.remaining-=cmd.quantity;
 const total=(next.bag[node.resource]||0)+cmd.quantity;need(integer(total),'Estoque excedido');
 next.bag[node.resource]=total;next.clock+=rule.minutes;need(integer(next.clock),'Tempo excedido');
 const receipt={resource:node.resource,quantity:cmd.quantity,region:s.region,method:rule.method};
 next.records.push(receipt);next.ledger[lk]={sig,receipt:clone(receipt)};validate(next);
 return {next,applied:true,receipt};
}
export function advance(s,minutes){
 validate(s);need(integer(minutes)&&integer(s.clock+minutes),'Tempo inválido');const n=clone(s);n.clock+=minutes;return n;
}
export function inspectSoulMaterial(id){
 return {ready:false,code:['mat-cristal-de-alma-menor','mat-cristal-de-alma-maior'].includes(id)?'natureza_e_proveniencia_pendentes':'fora_do_contrato'};
}
export function visibleLore(record,knownIds){
 // Cenário confiável: informação de mestre não é conhecimento adquirido por padrão.
 if(!record||record.visibility!=='character'||!knownIds.includes(record.id))return null;
 return {id:record.id,text:record.text};
}
