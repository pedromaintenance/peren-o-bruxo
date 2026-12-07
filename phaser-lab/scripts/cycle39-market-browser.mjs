import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,PHASER_KEY} from '../src/progress.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
let e=stageFromClassic(newClassicState(),c);
e=applyTransaction(e,{type:'selectRegion',regionId:'thargrid',seed:'thargrid-c39-smoke'},c).next;
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',err=>errors.push(err.message));
 await page.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,save);},{key:PHASER_KEY,save:JSON.stringify(e)});
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__perenProgress?.save);
 await page.locator('#showShop').click();await page.locator('[data-trade-mode="sell"]').click();
 const panel=page.locator('#tradeBuyerDirectory');await panel.locator('summary').click();
 assert.match(await panel.innerText(),/Portomonte/i);
 assert.match(await panel.innerText(),/Compradores em:/);
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),PHASER_KEY),JSON.stringify(e));
 assert.deepEqual(errors,[]);
 console.log('C39 market directory browser: remote buyers and read-only save PASS');
}finally{await browser.close()}
