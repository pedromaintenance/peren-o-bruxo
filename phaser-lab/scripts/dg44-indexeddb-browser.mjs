/** Native Chromium IndexedDB: independent QA origin, no game storage modified. */
import {chromium} from 'playwright';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const lab=resolve(dirname(fileURLToPath(import.meta.url)),'..'),root=resolve(lab,'..'),origin='http://127.0.0.1:41844';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const context=await browser.newContext();
 await context.route(origin+'/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>DG44 QA only</title>'});
  if(!/^\/(?:src\/[a-zA-Z0-9_-]+\.js|scripts\/dg44-indexeddb-qa\.mjs|data\/[a-zA-Z0-9_-]+\.json)$/.test(path))return route.fulfill({status:404});
  return route.fulfill({contentType:path.endsWith('.json')?'application/json':'text/javascript',body:readFileSync(resolve(path.startsWith('/data/')?root:lab,'.'+path))});
 });
 const page=await context.newPage(),other=await context.newPage();
 await Promise.all([page.goto(origin),other.goto(origin)]);
 const initial=await page.evaluate(async()=>{
  const {buildCatalogs,newClassicState,stageFromClassic,PHASER_KEY,CLASSIC_KEY}=await import('/src/progress.js');
  const {openQaPersistence,QA_DB}=await import('/scripts/dg44-indexeddb-qa.mjs');
  const names=['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'];
  const c=buildCatalogs(Object.fromEntries(await Promise.all(names.map(async n=>[n,await (await fetch('/data/'+n+'.json')).json()]))));
  const raw=newClassicState();raw.bag['ing-emperor-parasol-moss']=4;raw.bag['ing-luna-moth-wing']=4;
  const seed=JSON.stringify(stageFromClassic(raw,c),null,2);
  localStorage.setItem(PHASER_KEY,seed);localStorage.setItem(CLASSIC_KEY,'classic-canary');
  window.qa={db:await openQaPersistence(QA_DB+':browser',c),seed,PHASER_KEY,CLASSIC_KEY,c,openQaPersistence,QA_DB};
  const head=await qa.db.migrate(seed);return {head,original:await qa.db.original(),seed};
 });
 assert.equal(initial.original,initial.seed);assert.deepEqual(JSON.parse(initial.head.raw),JSON.parse(initial.seed));
 const duplicate=await page.evaluate(async()=>{try{await qa.db.migrate(qa.seed);return false}catch(e){return /já realizada/.test(e.message)}});
 assert.equal(duplicate,true);
 await other.evaluate(async()=>{
  const {buildCatalogs}=await import('/src/progress.js'),{openQaPersistence,QA_DB}=await import('/scripts/dg44-indexeddb-qa.mjs');
  const names=['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'];
  const c=buildCatalogs(Object.fromEntries(await Promise.all(names.map(async n=>[n,await (await fetch('/data/'+n+'.json')).json()]))));
  window.db=await openQaPersistence(QA_DB+':browser',c);
 });
 // Two tabs read same head, race concurrent write transactions; exactly one succeeds.
 const race=await Promise.all([page.evaluate(async h=>{try{return await qa.db.execute(h,{type:'passTime',minutes:1})}catch(e){return {error:e.message}}},initial.head),other.evaluate(async h=>{try{return await db.execute(h,{type:'passTime',minutes:2})}catch(e){return {error:e.message}}},initial.head)]);
 assert.equal(race.filter(x=>x.applied).length,1);assert.match(race.find(x=>x.error).error,/Conflito/);
 const result=await page.evaluate(async()=>{
  const b=qa.db,before=await b.inspect(),pair=['ing-emperor-parasol-moss','ing-luna-moth-wing'];
  const brew=await b.execute(before.head,{type:'brewPair',ingredients:pair}),p=brew.result.result.preparation;
  const command={type:'usePreparation',id:p.id,context:'exploration'};
  const use=await b.execute(brew.head,command),after=await b.inspect(),original=await b.original();
  const replay=await b.execute(use.head,command);
  const equalAfterReplay=JSON.stringify(await b.inspect())===JSON.stringify(after);
  let aborted=false;try{await b.execute(use.head,{type:'passTime',minutes:1},{abortForQA:true})}catch(e){aborted=/Aborto injetado/.test(e.message)}
  const equalAfterAbort=JSON.stringify(await b.inspect())===JSON.stringify(after);
  const queried=await b.preparationsByStatus('settled'),receipts=await b.receiptsByType('usePreparation');
  b.close();qa.db=await qa.openQaPersistence(qa.QA_DB+':browser',qa.c);
  const reopened=await qa.db.inspect();
  const restore=await qa.db.restore(reopened.head,qa.seed),restored=await qa.db.inspect();
  const sourceUnchanged=await qa.db.original()===original;
  const localUnchanged=localStorage.getItem(qa.PHASER_KEY)===qa.seed&&localStorage.getItem(qa.CLASSIC_KEY)==='classic-canary';
  return {after,replay,equalAfterReplay,aborted,equalAfterAbort,queried,receipts,reopened,restore,restored,sourceUnchanged,localUnchanged};
 });
 assert.equal(result.after.preparations.length,1);
 assert.equal(result.queried.length,1);assert.equal(result.receipts.length,1);
 assert.equal(result.replay.applied,false);assert.equal(result.equalAfterReplay,true);
 assert.equal(result.aborted,true);assert.equal(result.equalAfterAbort,true);
 assert.deepEqual(result.reopened,result.after);
 assert.equal(result.restored.preparations.length,0);assert.equal(result.restored.receipts.length,0);
 assert.ok(result.restored.head.revision>result.after.head.revision);assert.equal(result.restored.audit.length,result.after.audit.length+1);
 assert.equal(result.sourceUnchanged,true);assert.equal(result.localUnchanged,true);
 const report={schema:'peren.dg44.indexeddb.QA_ONLY.v1',nativeChromium:true,tests:['explicit migration','duplicate migration rejected','two-tab CAS','canonical brew and use','indexed receipt and preparation','idempotent replay','abort rollback','reopen','explicit restore','source and localStorage unchanged'],raceWinners:1,commitsBeforeRestore:result.after.audit.length,commitsAfterRestore:result.restored.audit.length,liveMigration:false};
 writeFileSync(process.argv[2]||'/tmp/dg44-indexeddb.json',JSON.stringify(report,null,2)+'\n');
 console.log('DG44_INDEXEDDB '+JSON.stringify(report));
 await context.close();
}finally{await browser.close();}
