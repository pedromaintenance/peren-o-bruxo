import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const base=process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/';
try{
 for(const calibrated of [false,true]){
  const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
  try{
   const page=await context.newPage(),url=new URL(base);if(calibrated)url.searchParams.set('difficulty','calibrated');
   await page.goto(url.href,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__perenProgress?.save);
   const initial=await page.evaluate(()=>({key:window.__perenProgress.key,classic:window.__perenProgress.classicKey,backup:JSON.stringify(window.__perenProgress.save)}));
   const other=calibrated?initial.key.replace(/-calibrated-playtest$/,''):initial.key+'-calibrated-playtest';
   await page.locator('#showJournal').click();await page.locator('#journalUI').waitFor({state:'visible'});
   await page.locator('#journalClose').click();
   assert.equal(await page.evaluate(()=>JSON.stringify(window.__perenProgress.save)),initial.backup);
   await page.evaluate(({key,classic,other})=>{localStorage.setItem(key,'invalid-json-C47');localStorage.setItem(classic,'classic sentinel');localStorage.setItem(other,'other mode sentinel');},{...initial,other});
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#m1hfRecovery').waitFor({state:'visible'});
   assert.equal(await page.locator('#m1hfRecoveryReset').isEnabled(),false);
   const dl=page.waitForEvent('download');await page.locator('#m1hfRecoveryDownload').click();await dl;
   assert.equal(await page.locator('#m1hfRecoveryReset').isEnabled(),true);
   page.once('dialog',d=>d.accept());
   await page.locator('#m1hfRecoveryImport').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(initial.backup)});
   await page.waitForFunction(()=>!!window.__perenProgress?.save&&document.getElementById('m1hfRecovery')===null);
   const after=await page.evaluate(({key,classic,other})=>({save:JSON.parse(localStorage.getItem(key)),classic:localStorage.getItem(classic),other:localStorage.getItem(other)}),{...initial,other});
   assert.equal(after.classic,'classic sentinel');assert.equal(after.other,'other mode sentinel');
   assert.equal(after.save.revision,JSON.parse(initial.backup).revision+1);assert.equal(after.save.character.gold,JSON.parse(initial.backup).character.gold);
   console.log('C47 corrupted save restored in '+(calibrated?'calibrated':'original')+' mode; other keys untouched');
  }finally{await context.close()}
 }
}finally{await browser.close()}
