import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,PHASER_KEY} from '../src/progress.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const initial=stageFromClassic(newClassicState(),c);
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));},{key:PHASER_KEY,save:initial});
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__perenProgress?.save);
 assert.match(await page.locator('#saveBudgetNotice').textContent(),/Backup compacto:.*2 MB/);
 const before=await page.evaluate(()=>window.__perenProgress.save);
 const downloadPromise=page.waitForEvent('download');await page.locator('#exportProgress').click();
 const download=await downloadPromise,path=await download.path(),raw=readFileSync(path,'utf8');
 assert.equal(raw,JSON.stringify(JSON.parse(raw)));assert.deepEqual(JSON.parse(raw),before);
 await page.locator('#importProgress').setInputFiles({name:'peren-qa.json',mimeType:'application/json',buffer:Buffer.from(raw)});
 await page.waitForFunction(rev=>window.__perenProgress.save.revision>rev,before.revision);
 const after=await page.evaluate(()=>window.__perenProgress.save);
 assert.deepEqual(after.character,before.character);assert.deepEqual(after.ledger,before.ledger);
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__perenProgress?.save);
 assert.deepEqual(await page.evaluate(()=>window.__perenProgress.save),after);assert.deepEqual(errors,[]);
 console.log('DG42 browser: compact export, budget notice, import and reload PASS');
}finally{await browser.close();}
