import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.__padTest=[{connected:true,mapping:'standard',id:'Xbox C30 QA',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__padTest});
 });
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__perenProgress?.save);
 await page.locator('#showCraft').click();
 await page.waitForSelector('#alchemyWorkbench:not([hidden])');
 const press=async index=>{
  await page.evaluate(i=>{window.__padTest[0].buttons[i]={pressed:true,value:1}},index);
  await page.waitForTimeout(120);
  await page.evaluate(i=>{window.__padTest[0].buttons[i]={pressed:false,value:0}},index);
  await page.waitForTimeout(120);
 };
 await page.locator('#alchemyFreeMode').focus();await press(0);
 await page.locator('#alchemyA').focus();
 const before=await page.locator('#alchemyA').inputValue();await press(15);
 assert.notEqual(await page.locator('#alchemyA').inputValue(),before);
 await page.locator('#alchemyB').focus();await press(15);
 assert.ok(await page.locator('#alchemyB').inputValue());
 assert.ok(await page.locator('#alchemyBrew').isEnabled());
 const revision=await page.evaluate(()=>window.__perenProgress.save.revision);
 await page.locator('#alchemyBrew').focus();await press(0);
 await page.waitForFunction(n=>window.__perenProgress.save.revision===n+1,revision);
 await press(1);assert.equal(await page.locator('#craftUI').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('C30 actual Phaser Xbox: select two ingredients, brew once, close PASS (synthetic Gamepad API)');
}finally{await browser.close()}
