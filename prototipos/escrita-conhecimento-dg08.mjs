/** DG-08 — laboratório de conhecimento. Sem import pelo runtime. */
const copy=x=>JSON.parse(JSON.stringify(x));
const need=(b,m)=>{if(!b)throw Error(m)};
const own=(o,k)=>Object.hasOwn(o,k);
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const int=x=>Number.isSafeInteger(x)&&x>=0;
const level=x=>int(x)&&x>=1&&x<=100;
const add=(s,id,q)=>{const n=(s.bag[id]||0)+q;need(int(n),'Estoque insuficiente ou excedido');if(n)s.bag[id]=n;else delete s.bag[id]};
export function newState({bag={},city='ironwood',writing=1,arcana=1,learned=[],notes=[],documents=[],languages=[],alive=true}={}){
 return copy({bag,city,writing,arcana,learned,notes,documents,languages,alive,elapsed:0,ledger:{}});
}
function validate(s){
 need(s&&key(s.city)&&level(s.writing)&&level(s.arcana)&&typeof s.alive==='boolean'&&int(s.elapsed)&&s.ledger,'Estado inválido');
 for(const [id,n] of Object.entries(s.bag))need(key(id)&&int(n)&&n>0,'Estoque inválido');
 for(const a of [s.learned,s.notes,s.documents,s.languages])need(Array.isArray(a),'Registro inválido');
 for(const a of [s.learned,s.notes,s.languages])need(a.every(key)&&new Set(a).size===a.length,'Identidade inválida');
 need(s.documents.every(d=>key(d.id)&&key(d.source)&&key(d.language)&&typeof d.content==='string'&&d.provenance==='qa-dg08')&&new Set(s.documents.map(d=>d.id)).size===s.documents.length,'Documento inválido');
}
export function makeIndex(matrix){return new Map(matrix.books.map(b=>[b.id,b]))}
export function inspectWriting(s,book,city,{mode='legacy',sourceKnown=false}={}){
 const no=code=>({ready:false,code});
 if(!s.alive)return no('ator_indisponivel');
 if(!book?.receita)return no('sem_receita');
 if(city?.id!==s.city||!city.estacoes.includes('escrita'))return no('sem_oficina');
 if(s.writing<book.receita.nivel_escrita)return no('escrita_insuficiente');
 if(!book.receita.ingredientes.every(i=>(s.bag[i.item]||0)>=i.quantidade))return no('insumos_insuficientes');
 if(mode!=='legacy'&&mode!=='copy')return no('operacao_nao_definida');
 if(mode==='copy'&&sourceKnown!==true)return no('fonte_desconhecida');
 return {ready:true,code:'candidato_qa'};
}
export function inspectLearning(s,book){
 const no=code=>({ready:false,code});
 if(!s.alive)return no('ator_indisponivel');
 if(!book?.executor_fonte_paralela)return no('sem_executor_confirmado_na_fonte');
 if(s.learned.includes(book.magia))return no('ja_conhecida');
 if(!(s.bag[book.id]>0))return no('sem_grimorio');
 if(s.arcana<book.arcanismo)return no('arcanismo_insuficiente');
 return {ready:true,code:'candidato_qa'};
}
export function inspectCasting(s,book){
 return {ready:false,code:s.learned.includes(book?.magia)?'conjuracao_fora_do_experimento':'magia_nao_conhecida'};
}
export function transact(state,command,env){
 validate(state);need(env?.schema==='peren.dg08.QA_ONLY','Política QA necessária');
 need(key(command?.txId)&&['craft','learn','read','copyDocument'].includes(command.type)&&key(command.id),'Comando inválido');
 const fingerprint=JSON.stringify([command.type,command.id,command.mode??null]);
 const ledgerKey='tx:'+command.txId;
 if(own(state.ledger,ledgerKey)){const old=state.ledger[ledgerKey];need(old.fingerprint===fingerprint,'Colisão de transação');return {next:state,applied:false,receipt:copy(old.receipt)}}
 need(state.alive,'Ator indisponível');
 const next=copy(state);let receipt={type:command.type,id:command.id};
 const book=env.books.get(command.id),city=env.cities.find(c=>c.id===state.city);
 if(command.type==='craft'){
  const mode=command.mode??'legacy';
  const inspected=inspectWriting(state,book,city,{mode,sourceKnown:state.learned.includes(book?.magia)});
  need(inspected.ready,inspected.code);
  for(const i of book.receita.ingredientes)add(next,i.item,-i.quantidade);
  add(next,book.id,book.receita.quantidade);next.elapsed+=90;receipt.quantity=book.receita.quantidade;
 }else if(command.type==='learn'){
  const inspected=inspectLearning(state,book);need(inspected.ready,inspected.code);
  add(next,book.id,-1);next.learned.push(book.magia);next.elapsed+=60;receipt.spell=book.magia;
 }else{
  // Documentos de teste são fontes autorizadas; não derivar texto ou segredos de nome do item.
  const doc=env.documents?.find(d=>d.id===command.id);
  const instance=state.documents.find(d=>d.id===command.id);
  need(doc&&doc.provenance==='qa-dg08'&&(state.bag[doc.itemId]>0||instance?.source===doc.id),'Fonte indisponível');
  need(state.languages.includes(doc.language),'Idioma não conhecido');
  if(command.type==='read'){
   need(!state.notes.includes(doc.id),'Documento já estudado');
   next.notes.push(doc.id);next.elapsed+=15;receipt.note=doc.id;
  }else{
   need(state.notes.includes(doc.id),'Estude a fonte primeiro');
   need(city?.estacoes.includes('escrita'),'Sem oficina');
   need(state.bag['phb-caneta-tinteiro']>0,'Sem instrumento');
   add(next,'ger-pergaminho-vazio',-1);add(next,'phb-tinta-frasco-de-30ml',-1);
   const id='doc-'+command.txId;need(key(id)&&!next.documents.some(d=>d.id===id),'Colisão de documento');
   next.documents.push({id,source:doc.id,language:doc.language,content:doc.content,provenance:'qa-dg08'});
   next.elapsed+=30;receipt.document=id;
  }
 }
 need(int(next.elapsed),'Tempo excedido');
 next.ledger[ledgerKey]={fingerprint,receipt:copy(receipt)};validate(next);
 return {next,applied:true,receipt};
}
export function visibleDocument(s,doc){
 validate(s);
 if(!doc||doc.provenance!=='qa-dg08'||!s.languages.includes(doc.language))return null;
 if(s.documents.some(d=>d.id===doc.id&&d.source===doc.source&&d.content===doc.content))return {id:doc.id,content:doc.content,source:doc.source};
 if(s.notes.includes(doc.id)&&s.bag[doc.itemId]>0)return {id:doc.id,content:doc.content,source:doc.id};
 return null;
}
