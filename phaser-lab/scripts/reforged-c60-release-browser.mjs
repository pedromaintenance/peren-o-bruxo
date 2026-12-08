import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync,mkdirSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup} from '../src/progress.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)))]));
const c=buildCatalogs(data),save=validatePhaserBackup(JSON.stringify(stageFromClassic(newClassicState(),c)),c);
const base='http://127.0.0.1:4173/reforged/',key='peren_phaser_save_reforged_v1',classic='peren_carcaca_save_v1',old='peren_phaser_save_m1hf_worlds_prealpha_v2';
mkdirSync('qa/reforged',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,serviceWorkers:'allow'});
 try{
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base);
  await p.waitForFunction(()=>window.__perenLab?.registry.get('ready')&&!!window.__perenProgress?.save);
  await p.evaluate(({key,classic,old,save})=>{localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(classic,'classic sentinel');localStorage.setItem(old,'prealpha sentinel');}, {key,classic,old,save});
  await p.reload();
  await p.waitForFunction(()=>window.__perenLab?.registry.get('ready')&&!!window.__perenProgress?.save);
  const before=await p.evaluate(()=>window.__perenProgress.save);
  await p.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:60000});
  // Scope-specific offline reload, assets and actual urban scene.
  await ctx.setOffline(true);await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__perenLab?.registry.get('ready')&&!!window.__perenProgress?.save,{},{timeout:60000});
  await p.locator('#openPortomonte').click();
  await p.waitForFunction(()=>window.__perenLab.scene.isActive('PortomonteScene'));
  assert.deepEqual(await p.evaluate(()=>window.__perenProgress.save),before);
  await p.screenshot({path:'qa/reforged/c60-offline-city.png'});
  await p.locator('#townMenu').click();await ctx.setOffline(false);
  // Same-revision write from outside the active bridge must not be overwritten.
  await p.locator('#openPortomonte').click();
  await p.waitForFunction(()=>window.__perenLab.scene.isActive('PortomonteScene'));
  const external=await p.evaluate(key=>{const s=JSON.parse(localStorage.getItem(key));s.character.gold++;const raw=JSON.stringify(s);localStorage.setItem(key,raw);return raw;},key);
  await p.locator('#townWait').click();
  await p.waitForFunction(()=>document.getElementById('townHint').textContent.includes('outra aba'));
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),external);
  // Corrupt only the active save; explicit download/restore via real UI.
  await p.evaluate(key=>localStorage.setItem(key,'invalid C60 save'),key);
  await p.reload();
  await p.locator('#m1hfRecovery').waitFor({state:'visible'});
  assert.match(await p.locator('#m1hfRecoveryTitle').textContent(),/Reforged/);
  assert.ok(await p.locator('#m1hfRecoveryImport').isDisabled());
  const downloadPromise=p.waitForEvent('download');await p.locator('#m1hfRecoveryDownload').click();
  const download=await downloadPromise;
  assert.match(download.suggestedFilename(),/Reforged/i);
  const stream=await download.createReadStream();let downloaded='';for await(const chunk of stream)downloaded+=chunk.toString();
  assert.equal(downloaded,'invalid C60 save');
  p.once('dialog',d=>d.dismiss());
  await p.locator('#m1hfRecoveryImport').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save))});
  await p.waitForFunction(()=>document.getElementById('m1hfRecoveryStatus').textContent.includes('Cancelado'));
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),'invalid C60 save');
  p.once('dialog',d=>d.accept());
  await p.locator('#m1hfRecoveryImport').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save))});
  await p.waitForFunction(()=>window.__perenLab?.registry.get('ready')&&!!window.__perenProgress?.save);
  const restored=await p.evaluate(()=>window.__perenProgress.save);
  assert.equal(restored.character.gold,save.character.gold);assert.equal(restored.revision,save.revision+1);
  assert.equal(await p.evaluate(classic=>localStorage.getItem(classic),classic),'classic sentinel');
  assert.equal(await p.evaluate(old=>localStorage.getItem(old),old),'prealpha sentinel');
  assert.deepEqual(errors,[]);
  console.log('C60 PASS — offline city, external replacement, download, cancellation, recovery, other saves isolated');
 }finally{await ctx.close();}
}finally{await browser.close();}
