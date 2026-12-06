
import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__perenProgress?.save);
 await page.locator('#showUrbanServices').click();
 const accept=page.locator('[data-urban-service^="portomonte:alchemy:"]');await accept.click();
 await page.waitForFunction(()=>window.__perenProgress.save.character.professional.active?.kind==='alchemy');
 const id=await page.evaluate(()=>window.__perenProgress.save.character.professional.active.id);
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__perenProgress?.save);
 await page.locator('#showUrbanServices').click();assert.equal(await page.evaluate(()=>window.__perenProgress.save.character.professional.active.id),id);
 assert.equal(await page.getByRole('button',{name:'Contratar',exact:true}).count()>0,true);
 page.once('dialog',d=>d.accept());
 await page.locator('.market-line').filter({hasText:'Cancelar encomenda'}).locator('button').click();
 await page.waitForFunction(()=>!window.__perenProgress.save.character.professional.active);
 assert.equal(await page.locator('[data-urban-service^="portomonte:alchemy:"]').isEnabled(),false);
 assert.deepEqual(errors,[]);console.log('Professional commission accept, reload, cancellation, weekly lock PASS');
}finally{await browser.close();}
