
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
 const artisan=await browser.newPage({viewport:{width:390,height:844}}),artisanErrors=[];
 artisan.on('pageerror',e=>artisanErrors.push(e.message));
 await artisan.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await artisan.waitForFunction(()=>!!window.__perenProgress?.save);
 await artisan.locator('#showUrbanServices').click();
 const cook=artisan.locator('[data-urban-service^="portomonte:cook:"]').first();
 assert.equal(await cook.isEnabled(),false);
 await artisan.locator('[data-urban-service="train-cozinha"]').click();
 await artisan.waitForFunction(()=>window.__perenProgress.save.character.skills.cozinha>=28);
 assert.equal(await cook.isEnabled(),true);
 await cook.click();
 await artisan.waitForFunction(()=>window.__perenProgress.save.character.professional.active?.kind==='cook');
 await artisan.reload({waitUntil:'domcontentloaded'});
 await artisan.waitForFunction(()=>!!window.__perenProgress?.save);
 await artisan.locator('#showUrbanServices').click();
 assert.equal(await artisan.evaluate(()=>window.__perenProgress.save.character.professional.active.batchUnits),0);
 assert.deepEqual(artisanErrors,[]);console.log('Artisan apprenticeship, acceptance and reload PASS');
}finally{await browser.close();}
