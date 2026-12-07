import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.__padTest=[{connected:true,mapping:'standard',id:'Xbox C38 QA',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__padTest});
 });
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__perenProgress?.save);
 await page.waitForFunction(async()=>{if(!navigator.serviceWorker)return false;await navigator.serviceWorker.ready;return !!navigator.serviceWorker.controller;},null,{timeout:90000});
 const original=await page.evaluate(()=>({key:window.__perenProgress.key,save:window.__perenProgress.save}));
 await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),original);
 const press=async i=>{await page.evaluate(i=>{window.__padTest[0].buttons[i]={pressed:true,value:1}},i);await page.waitForTimeout(120);await page.evaluate(i=>{window.__padTest[0].buttons[i]={pressed:false,value:0}},i);await page.waitForTimeout(120);};
 for(let i=0;i<20&&!(await page.locator('#difficultyPlaytest').evaluate(n=>n.classList.contains('pad-selected')));i++)await press(13);
 assert.ok(await page.locator('#difficultyPlaytest').evaluate(n=>n.classList.contains('pad-selected')));
 await press(0);
 await page.waitForFunction(()=>window.__perenProgress?.difficulty==='calibrated');
 const pilot=await page.evaluate(()=>({key:window.__perenProgress.key,save:window.__perenProgress.save}));
 assert.notEqual(pilot.key,original.key);
 await page.locator('#showCraft').click();await page.waitForSelector('#alchemyWorkbench:not([hidden])');
 await page.locator('#alchemyFreeMode').click();
 await page.locator('#alchemyA').selectOption('ing-blue-mountain-flower');await page.locator('#alchemyB').selectOption('ing-butterfly-wing');await page.locator('#alchemyBrew').click();
 await page.waitForFunction(n=>window.__perenProgress.save.revision>n,pilot.save.revision);
 const rev=await page.evaluate(()=>window.__perenProgress.save.revision);
 await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__perenProgress?.difficulty==='calibrated');
 assert.equal(await page.evaluate(()=>window.__perenProgress.save.revision),rev);
 await page.locator('#difficultyPlaytest').click();await page.waitForFunction(()=>window.__perenProgress?.difficulty==='original');
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),original.key),JSON.stringify(original.save));
 assert.deepEqual(errors,[]);
 await context.setOffline(false);await context.close();
 console.log('C38 Xbox difficulty selection and calibrated offline reload/return PASS');
}finally{await browser.close()}
