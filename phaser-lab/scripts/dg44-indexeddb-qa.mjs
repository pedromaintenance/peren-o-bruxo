/** DG44 QA ONLY. Separate IndexedDB, no live integration, no localStorage access.
 * The v2 bridge remains the authority for commands and explicit restore.
 */
import {createProgressBridge,validatePhaserBackup,PHASER_KEY} from '../src/progress.js';
import {storagePayload} from '../src/save-budget.js';
export const QA_DB='peren.dg44.persistence.QA_ONLY.v1';
const stores=['head','source','audit','receipts','preparations'];
const need=(v,m)=>{if(!v)throw Error(m)};
const copy=x=>JSON.parse(JSON.stringify(x));
const digest=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');
function memoryBridge(raw,c){
 let value=raw;
 return createProgressBridge({getItem:k=>k===PHASER_KEY?value:null,setItem:(k,v)=>{need(k===PHASER_KEY,'Chave inesperada.');value=v;}},c);
}
function open(name){
 need(typeof name==='string'&&name.startsWith(QA_DB+':'),'Somente banco DG44 de QA.');
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open(name,1);
  r.onupgradeneeded=()=>{
   const db=r.result;
   db.createObjectStore('head');db.createObjectStore('source');
   db.createObjectStore('audit',{keyPath:'seq'});
   const receipts=db.createObjectStore('receipts',{keyPath:'key'});
   receipts.createIndex('type','type');
   const prep=db.createObjectStore('preparations',{keyPath:'id'});
   prep.createIndex('status','status');
  };
  r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Banco QA bloqueado.'));
  r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>db.close();resolve(db);};
 });
}
function transact(db,mode,work){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(stores,mode);let result,failure;
  const fail=e=>{failure=e;try{tx.abort();}catch{}};
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(failure||tx.error||Error('Transação QA abortada.'));
  tx.onerror=()=>{ /* default abort; never swallow request errors */ };
  try{work(tx,v=>{result=v},fail);}catch(e){fail(e);}
 });
}
function receiptRows(env){return Object.entries(env.ledger).map(([key,value])=>({key,type:value.type??'unknown',value})).sort((a,b)=>a.key.localeCompare(b.key));}
function preparationRows(env){return Object.entries(env.preparationRegistry?.records||{}).map(([id,value])=>({id,status:value.status,value})).sort((a,b)=>a.id.localeCompare(b.id));}
function project(tx,env){
 const receipts=tx.objectStore('receipts'),prep=tx.objectStore('preparations');
 receipts.clear();prep.clear();
 for(const row of receiptRows(env))receipts.add(row);
 for(const row of preparationRows(env))prep.add(row);
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function openQaPersistence(name,c){
 const db=await open(name);
 const read=()=>transact(db,'readonly',(tx,done)=>{const r=tx.objectStore('head').get('active');r.onsuccess=()=>done(r.result??null);});
 async function migrate(raw){
  const env=validatePhaserBackup(raw,c),normalized=storagePayload(env),hash=await digest(raw);
  const head={seq:0,revision:env.revision,raw:normalized};
  return transact(db,'readwrite',(tx,done,fail)=>{
   const h=tx.objectStore('head'),r=h.get('active');
   r.onsuccess=()=>{try{
    need(!r.result,'Migração QA já realizada; não sobrescrever.');
    tx.objectStore('source').add({raw,hash},'original');
    h.add(head,'active');project(tx,env);
    tx.objectStore('audit').add({seq:0,kind:'migration',revision:env.revision,sourceHash:hash});
    done(copy(head));
   }catch(e){fail(e);}};
  });
 }
 async function commit(expected,kind,operation,{abortForQA=false}={}){
  need(expected&&typeof expected.raw==='string'&&Number.isSafeInteger(expected.seq),'Snapshot esperado obrigatório.');
  const b=memoryBridge(expected.raw,c),out=operation(b),raw=b.exportCompact(),env=b.read();
  const changed=raw!==expected.raw;
  const next={seq:expected.seq+1,revision:env.revision,raw};
  return transact(db,'readwrite',(tx,done,fail)=>{
   const h=tx.objectStore('head'),r=h.get('active');
   r.onsuccess=()=>{try{
    const current=r.result;
    need(current&&current.seq===expected.seq&&current.revision===expected.revision&&current.raw===expected.raw,'Conflito de revisão QA; releia o snapshot.');
    if(!changed){done({applied:false,head:copy(current),result:copy(out)});return;}
    need(Number.isSafeInteger(next.seq)&&next.revision>current.revision,'Revisão não monotônica.');
    h.put(next,'active');project(tx,env);
    tx.objectStore('audit').add({seq:next.seq,kind,revision:next.revision,previousRevision:current.revision,receiptCount:Object.keys(env.ledger).length});
    if(abortForQA)throw Error('Aborto injetado QA.');
    done({applied:true,head:copy(next),result:copy(out)});
   }catch(e){fail(e);}};
  });
 }
 async function original(){
  const o=await transact(db,'readonly',(tx,done)=>{const r=tx.objectStore('source').get('original');r.onsuccess=()=>done(r.result??null);});
  need(o&&await digest(o.raw)===o.hash,'Origem QA ausente ou divergente.');return o.raw;
 }
 async function inspect(){
  const a=await transact(db,'readonly',(tx,done)=>{
   const reqs=[tx.objectStore('head').get('active'),tx.objectStore('receipts').getAll(),tx.objectStore('preparations').getAll(),tx.objectStore('audit').getAll()];
   reqs.at(-1).onsuccess=()=>done(reqs.map(r=>r.result));
  });
  const [head,receipts,preparations,audit]=a;need(head,'Migração QA requerida.');
  const env=validatePhaserBackup(head.raw,c);
  need(head.revision===env.revision&&same(receipts.sort((a,b)=>a.key.localeCompare(b.key)),receiptRows(env))&&same(preparations.sort((a,b)=>a.id.localeCompare(b.id)),preparationRows(env)),'Projeção de índices divergente.');
  need(audit.length===head.seq+1&&audit.every((x,i)=>x.seq===i&&(i===0?x.kind==='migration':x.previousRevision===audit[i-1].revision&&x.revision>x.previousRevision))&&audit.at(-1).revision===head.revision,'Histórico QA divergente.');
  return {head,receipts,preparations,audit};
 }
 const query=(store,index,value)=>transact(db,'readonly',(tx,done)=>{const r=tx.objectStore(store).index(index).getAll(value);r.onsuccess=()=>done(r.result);});
 return {read,migrate,original,inspect,receiptsByType:type=>query('receipts','type',type),preparationsByStatus:status=>query('preparations','status',status),
  execute:(expected,command,options)=>commit(expected,'command',b=>b.execute(command),options),
  restore:(expected,raw,options)=>commit(expected,'restore',b=>b.restore(raw),options),
  close:()=>db.close()};
}
