import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const [width,height] of [[1280,800],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500});
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    window.__padTest=[{connected:true,mapping:'standard',id:'Xbox C46 QA',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}];
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__padTest});
   });
   await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>!!window.__perenProgress?.save);
   const before=await page.evaluate(()=>({save:window.__perenProgress.save,storage:Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])}));
   const button=page.locator('#showGuide'),modal=page.locator('#guideUI');
   assert.ok(await button.isVisible(),'manual normal oculto');
   await button.click();await modal.waitFor({state:'visible'});
   assert.equal(await page.locator('#hub').evaluate(e=>e.inert),true);
   assert.equal(await page.locator('[data-guide-section]').count(),5);
   for(const [id,pattern] of [['explorar',/WASD/],['combate',/Fugir/],['cidade',/Onde vender meu saque/],['alquimia',/bálsamos/],['seguranca',/save separado/]]){
    await page.locator('[data-guide-section="'+id+'"]').click();
    assert.match(await page.locator('#guideContent').innerText(),pattern);
    const rect=await modal.boundingBox();assert.ok(rect&&rect.x>=-1&&rect.x+rect.width<=width+1,'modal overflow');
   }
   await page.keyboard.press('Escape');assert.equal(await modal.isVisible(),false);
   assert.equal(await page.locator('#hub').evaluate(e=>e.inert),false);
   assert.equal(await page.evaluate(()=>document.activeElement?.id),'showGuide');
   const press=async i=>{await page.evaluate(i=>window.__padTest[0].buttons[i]={pressed:true,value:1},i);await page.waitForTimeout(140);await page.evaluate(i=>window.__padTest[0].buttons[i]={pressed:false,value:0},i);await page.waitForTimeout(140);};
   for(let i=0;i<20&&!(await button.evaluate(e=>e.classList.contains('pad-selected')));i++)await press(13);
   assert.ok(await button.evaluate(e=>e.classList.contains('pad-selected')));
   await press(0);await modal.waitFor({state:'visible'});
   await press(15);assert.equal(await page.locator('[data-guide-section="combate"]').getAttribute('aria-pressed'),'true');
   await press(1);await modal.waitFor({state:'hidden'});
   assert.deepEqual(await page.evaluate(()=>({save:window.__perenProgress.save,storage:Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])})),before);
   assert.deepEqual(errors,[]);
   console.log('C46 guide PASS '+width+'x'+height+': five tabs, focus, Xbox synthetic, read-only save');
  }finally{await context.close()}
 }
}finally{await browser.close()}
