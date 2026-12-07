import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,PHASER_KEY} from '../src/progress.js';
import {previewWarehouse,warehouseBalances} from '../src/material-logistics.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const ore='mat-ferro-bruto',raw=newClassicState();raw.city='thargrid';raw.skills.forja=2500;raw.skills.joalheria=2500;raw.bag[ore]=4;raw.bag['mat-po-de-gema']=2;
const start=stageFromClassic(raw,c),q=previewWarehouse(start,c,'depositMaterial',ore,3);
const initial=applyTransaction(start,{type:q.type,item:q.item,quantity:q.quantity,city:q.city,txId:q.txId,context:'city'},c).next;
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));},{key:PHASER_KEY,save:initial});
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__perenProgress?.save);
 const saved=()=>page.evaluate(()=>window.__perenProgress.save);
 await page.locator('#showCraft').click();await page.waitForSelector('#craftUI:not([hidden])');
 await page.locator('[data-station="forja"]').click();
 await page.locator('#craftSearch').fill('Lingote de Ferrugem');
 await page.locator('[data-recipe-id="rec-lingote-de-ferrugem"]').click();await page.locator('#productionAdd').click();
 await page.locator('[data-station="joalheria"]').click();await page.locator('#craftSearch').fill('Anel de Ferrugem');
 await page.locator('[data-recipe-id="rec-anel-de-ferrugem"]').click();await page.locator('#productionAdd').click();
 assert.equal(await page.locator('#productionOrders li').count(),2);assert.match(await page.locator('#productionStatus').textContent(),/Bloqueado/);
 assert.equal(await page.locator('#productionExecute').isEnabled(),false);
 await page.locator('#productionWithdraw').check();assert.match(await page.locator('#productionStatus').textContent(),/244 min previstos/);
 assert.equal(await page.locator('#productionActions li').count(),4);assert.deepEqual(await saved(),initial);
 for(let i=1;i<=4;i++){
  await page.locator('#productionExecute').click();
  await page.waitForFunction(rev=>window.__perenProgress.save.revision===rev,initial.revision+i);
  if(i<4)await page.waitForTimeout(500);
 }
 const after=await saved();assert.equal(after.character.bag['mat-lingote-de-ferrugem'],2);
 assert.equal(after.character.bag['eq-anel-de-ferrugem'],1);assert.equal(warehouseBalances(after,c).thargrid[ore],1);
 assert.equal(await page.locator('#productionOrders li').count(),0);assert.equal(after.character.crafted,initial.character.crafted+2);
 await page.locator('#craftClose').click();await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__perenProgress?.save);
 assert.deepEqual(await saved(),after);
 await page.close();
 // Seventh trade: dynamic alchemy, no preview of undiscovered effects.
 const alchemyPage=await browser.newPage({viewport:{width:390,height:844}});
 alchemyPage.on('pageerror',e=>errors.push(String(e)));
 const second=stageFromClassic(newClassicState(),c);
 await alchemyPage.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));},{key:PHASER_KEY,save:second});
 await alchemyPage.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await alchemyPage.waitForFunction(()=>!!window.__perenProgress?.save);
 await alchemyPage.locator('#showCraft').click();await alchemyPage.waitForSelector('#alchemySidebar:not([hidden])');
 await alchemyPage.locator('#alchemyFreeMode').click();await alchemyPage.locator('#alchemyA').selectOption('ing-blue-mountain-flower');await alchemyPage.locator('#alchemyB').selectOption('ing-butterfly-wing');
 await alchemyPage.locator('#productionAdd').click();assert.match(await alchemyPage.locator('#productionActions').textContent(),/resultado não antecipado/);
 assert.doesNotMatch(await alchemyPage.locator('#productionActions').textContent(),/Restaurar Saúde/);
 await alchemyPage.locator('#productionExecute').click();
 await alchemyPage.waitForFunction(()=>window.__perenProgress.save.character.alchemy.preparations.length===1);
 assert.equal(await alchemyPage.locator('#productionOrders li').count(),0);assert.deepEqual(errors,[]);
 console.log('DG39 browser: forge/jewelry, warehouse withdrawal, step confirmation, reload and dynamic alchemy PASS');
}finally{await browser.close();}
