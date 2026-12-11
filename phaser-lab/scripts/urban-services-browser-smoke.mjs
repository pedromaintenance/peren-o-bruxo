
import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
 const context=await browser.newContext({viewport,hasTouch:viewport.width===390}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__perenProgress?.save);
 await page.locator('#showUrbanServices').click();assert.match(await page.locator('#hubTitle').textContent(),/Serviços urbanos/);
 const before=await page.evaluate(()=>window.__perenProgress.save);
 await page.locator('[data-urban-service="train-alquimia"]').click();
 await page.waitForFunction(rev=>window.__perenProgress.save.revision>rev,before.revision);
 const after=await page.evaluate(()=>window.__perenProgress.save);
 assert.equal(after.character.skills.alquimia,before.character.skills.alquimia+16);assert.ok(after.character.gold<before.character.gold);assert.equal(await page.locator('[data-urban-service="train-cozinha"]').isEnabled(),false);
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__perenProgress?.save);
 await page.locator('#showUrbanServices').click();assert.equal(await page.locator('[data-urban-service="train-alquimia"]').isEnabled(),false);assert.deepEqual(errors,[]);
 await context.close();console.log('Urban services desktop/mobile PASS '+viewport.width);
}}finally{await browser.close();}
