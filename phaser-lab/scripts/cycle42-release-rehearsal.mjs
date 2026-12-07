import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {mkdtempSync,rmSync,mkdirSync,cpSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';
const root=resolve(import.meta.dirname,'../..'),dist=join(root,'phaser-lab/dist');
const main='220a042577d5a5f0130f9a2857dc44e3db8d5477',previous='abd24bd8aa4e9a57865a73370b9b57a5e4875543',candidate=process.env.PEREN_CANDIDATE_SHA;
assert.match(candidate||'',/^[0-9a-f]{40}$/);
const git=(cwd,...args)=>execFileSync('git',['-C',cwd,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
// Historical compatibility fixture: main now may include the approved C43 deployment.
// Continue proving upgrade/rollback against the pinned pre-publication baseline.
assert.ok([main,'543c72d04267b0b770c6324d3bad7cff17577571'].includes(git(root,'rev-parse','FETCH_HEAD')));
assert.equal(git(root,'diff','--name-only',candidate,'HEAD'),'');
const tmp=mkdtempSync(join(tmpdir(),'peren-c42-')),site=join(tmp,'site'),url='http://127.0.0.1:4174/prealfa/',prefix='peren-phaser-rc1-'+encodeURIComponent('/prealfa/')+'-';
let server,browser,worktree=false;
const autoRollback=process.env.PEREN_AUTOMATIC_ROLLBACK==='1';
const report={main,previous,candidate,steps:{},automaticRollback:autoRollback};
const fileCount=dir=>readdirSync(dir,{withFileTypes:true}).reduce((n,x)=>n+(x.isDirectory()?fileCount(join(dir,x.name)):Number(x.isFile())),0);
const version=async()=>{const r=await fetch(url+'VERSION.txt',{cache:'no-store'});assert.ok(r.ok);return (await r.text()).trim();};
try{
 git(root,'worktree','add','--detach',site,main);worktree=true;
 assert.equal(readFileSync(join(site,'prealfa/VERSION.txt'),'utf8').trim(),'source_commit='+previous);
 const baselineTree=git(site,'rev-parse','HEAD^{tree}');
 const oldIndex=git(site,'rev-parse','HEAD:prealfa/index.html');
 server=spawn('python3',['-m','http.server','4174','--bind','127.0.0.1','--directory',site],{stdio:'ignore'});
 let started=false;
 for(let i=0;i<50;i++){try{if(await version()==='source_commit='+previous){started=true;break;}}catch{}await delay(200);}
 assert.ok(started,'isolated site not ready');
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__perenProgress?.save);
 const old=await page.evaluate(async()=>{
  const p=window.__perenProgress,save=p.save,key=p.key,classicKey=p.classicKey;
  localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(classicKey,'C42 synthetic classic sentinel');
  await caches.open('peren-classic-c42-sentinel');await caches.open('peren-phaser-rc1-%2Fother%2F-sentinel');
  return {key,classicKey,save,bytes:localStorage.getItem(key)};
 });
 report.steps.previousPublicBuild=true;
 // Only the disposable worktree is edited. No remote write, no deployment.
 rmSync(join(site,'prealfa'),{recursive:true,force:true});mkdirSync(join(site,'prealfa'));
 cpSync(dist,join(site,'prealfa'),{recursive:true});
 writeFileSync(join(site,'prealfa/VERSION.txt'),'source_commit='+candidate+'\n');
 git(site,'add','-f','-A','--','prealfa');
 const changed=git(site,'diff','--cached','--name-only').split('\n').filter(Boolean);
 assert.ok(changed.length>0&&changed.every(x=>x.startsWith('prealfa/')));
 git(site,'-c','user.name=Peren QA','-c','user.email=qa@example.invalid','commit','-m','C42 local deployment rehearsal');
 const deploy=git(site,'rev-parse','HEAD');
 assert.ok(git(site,'diff','--name-only',main,deploy).split('\n').filter(Boolean).every(x=>x.startsWith('prealfa/'))); 
 report.steps.isolatedPublish=true;report.changedFiles=changed.length;report.packageFiles=fileCount(join(site,'prealfa'));report.stagedCommit=deploy;
 assert.equal(await version(),'source_commit='+candidate);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+'?release=c42',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__perenProgress?.difficulty==='original');
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),old.key),old.bytes);
 assert.equal(await page.evaluate(()=>window.__perenProgress.save.character.gold),old.save.character.gold);
 await page.waitForFunction(async()=>{await navigator.serviceWorker.ready;return !!navigator.serviceWorker.controller;},null,{timeout:90000});
 const scope=await page.evaluate(async()=>(await navigator.serviceWorker.ready).scope);assert.equal(scope,url);
 assert.ok((await page.evaluate(()=>caches.keys())).some(k=>k.startsWith(prefix)));
 const brew=async()=>{
  const before=await page.evaluate(()=>window.__perenProgress.save.revision);
  await page.locator('#showCraft').click();await page.waitForSelector('#alchemyWorkbench:not([hidden])');
  await page.locator('#alchemyFreeMode').click();await page.locator('#alchemyA').selectOption('ing-blue-mountain-flower');
  await page.locator('#alchemyB').selectOption('ing-butterfly-wing');await page.locator('#alchemyBrew').click();
  await page.waitForFunction(n=>window.__perenProgress.save.revision>n,before);
 };
 await brew();await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__perenProgress?.difficulty==='original');
 await page.locator('#difficultyPlaytest').click();await page.waitForFunction(()=>window.__perenProgress?.difficulty==='calibrated');
 await brew();const pilotKey=await page.evaluate(()=>window.__perenProgress.key);
 assert.notEqual(pilotKey,old.key);
 const keys=[old.key,pilotKey,old.classicKey];
 const saves=await page.evaluate(ks=>Object.fromEntries(ks.map(k=>[k,localStorage.getItem(k)])),keys);
 assert.ok(saves[old.key]&&saves[pilotKey]);assert.equal(saves[old.classicKey],'C42 synthetic classic sentinel');
 await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__perenProgress?.difficulty==='calibrated');
 assert.deepEqual(await page.evaluate(ks=>Object.fromEntries(ks.map(k=>[k,localStorage.getItem(k)])),keys),saves);
 await context.setOffline(false);report.steps.subpathOfflineAndOldSaveUpgrade=true;
 // Revert only the local deployment commit, then remove this exact registration/cache.
 git(site,'-c','user.name=Peren QA','-c','user.email=qa@example.invalid','revert','--no-edit',deploy);
 assert.equal(git(site,'rev-parse','HEAD^{tree}'),baselineTree);
 assert.equal(git(site,'rev-parse','HEAD:prealfa/index.html'),oldIndex);
 assert.equal(await version(),'source_commit='+previous);
 report.steps.rollbackTreeExact=true;
 if(autoRollback){
  // Restore the old tracked tree first; add only the recovery worker at the prior URL.
  cpSync(join(root,'phaser-lab/release/rollback-demo-sw.js'),join(site,'prealfa/demo-sw.js'));
  const response=await fetch(url+'demo-sw.js',{cache:'no-store'});assert.ok(response.ok);
  assert.match(await response.text(),/registration.unregister/);
  await page.evaluate(async scope=>{
   const r=(await navigator.serviceWorker.getRegistrations()).find(r=>r.scope===scope);
   if(!r)throw Error('candidate worker registration missing');
   // Explicit browser update check for deterministic QA; no manual deletion.
   await r.update();
  },url);
  await page.waitForFunction(async({scope,prefix})=>!(await navigator.serviceWorker.getRegistrations()).some(r=>r.scope===scope)&&!(await caches.keys()).some(k=>k.startsWith(prefix)),{scope:url,prefix},{timeout:90000});
  report.steps.recoveryWorkerActivated=true;
  await page.goto(url+'VERSION.txt?rollback=c43',{waitUntil:'domcontentloaded'});
  assert.match(await page.locator('body').innerText(),new RegExp(previous));
 }else{
 await page.goto(url+'VERSION.txt',{waitUntil:'domcontentloaded'});
 await page.evaluate(async({scope,prefix})=>{
  for(const r of await navigator.serviceWorker.getRegistrations())if(r.scope===scope)await r.unregister();
  for(const k of await caches.keys())if(k.startsWith(prefix))await caches.delete(k);
 },{scope:url,prefix});
 }
 assert.deepEqual(await page.evaluate(ks=>Object.fromEntries(ks.map(k=>[k,localStorage.getItem(k)])),keys),saves);
 const retained=await page.evaluate(()=>caches.keys());
 assert.ok(retained.includes('peren-classic-c42-sentinel')&&retained.includes('peren-phaser-rc1-%2Fother%2F-sentinel'));
 assert.ok(!retained.some(k=>k.startsWith(prefix)));
 report.steps.rollbackSaveAndForeignCachePreservation=true;
 // Old build tested separately, with the pre-upgrade backup; no assertion that old
 // code can safely continue playing on a newer save.
 const restored=await browser.newContext({viewport:{width:390,height:844}});
 await restored.addInitScript(({key,bytes})=>{if(!localStorage.getItem(key))localStorage.setItem(key,bytes);},old);
 const previousPage=await restored.newPage();await previousPage.goto(url,{waitUntil:'domcontentloaded'});
 await previousPage.waitForFunction(()=>!!window.__perenProgress?.save);
 assert.equal(await previousPage.evaluate(()=>window.__perenProgress.save.character.gold),old.save.character.gold);
 assert.equal(await previousPage.evaluate(k=>localStorage.getItem(k),old.key),old.bytes);
 assert.deepEqual(errors,[]);report.steps.previousBuildWithBackup=true;
 report.steps.noRemotePublication=true;report.rollbackTree=baselineTree;report.backwardSaveCompatibility='not asserted: restore pre-upgrade backup explicitly if necessary';
 console.log(JSON.stringify(report));
}finally{
 if(browser)await browser.close();if(server)server.kill();
 if(worktree)git(root,'worktree','remove','--force',site);
 rmSync(tmp,{recursive:true,force:true});
 mkdirSync(join(root,'phaser-lab/qa'),{recursive:true});writeFileSync(join(root,autoRollback?'phaser-lab/qa/cycle43-release-rehearsal.json':'phaser-lab/qa/cycle42-release-rehearsal.json'),JSON.stringify(report,null,2));
}
