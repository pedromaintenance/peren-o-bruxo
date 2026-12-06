
import {chromium} from 'playwright';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,PHASER_KEY,CLASSIC_KEY} from '../src/progress.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const ingredients=['ing-felsaad-tern-feathers','ing-garlic','ing-hanging-moss','ing-bear-claws'];
const s=newClassicState();for(const id of ingredients)s.bag[id]=5;const save=stageFromClassic(s,c);
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
 const context=await browser.newContext({viewport,hasTouch:viewport.width===390});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({key,classic,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));if(!localStorage.getItem(classic))localStorage.setItem(classic,'C10_CLASSIC_UNTOUCHED');},{key:PHASER_KEY,classic:CLASSIC_KEY,save});
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__perenProgress?.save);
 await page.locator('#showCraft').click();await page.waitForSelector('#alchemySidebar:not([hidden])');await page.locator('#alchemyFreeMode').click();
 for(const n of [3,4]){
  await page.locator('#alchemyA').selectOption(ingredients[0]);await page.locator('#alchemyB').selectOption(ingredients[1]);await page.locator('#alchemyExtra3').selectOption(ingredients[2]);
  await page.locator('#alchemyExtra4').selectOption(ingredients[2]);assert.equal(await page.locator('#alchemyBrew').isEnabled(),false);
  await page.locator('#alchemyExtra4').selectOption(n===4?ingredients[3]:'');
  const rev=await page.evaluate(()=>window.__perenProgress.save.revision);
  await page.locator('#alchemyBrew').click();await page.waitForFunction(r=>window.__perenProgress.save.revision>r,rev);
 }
 const before=await page.evaluate(()=>window.__perenProgress.save);
 assert.equal(before.character.bag[ingredients[0]],3);assert.equal(before.character.bag[ingredients[2]],3);assert.equal(before.character.bag[ingredients[3]],4);
 if(process.env.PEREN_RC1_OFFLINE==='1'){await page.waitForFunction(async()=>{if(!navigator.serviceWorker)return false;await navigator.serviceWorker.ready;return !!navigator.serviceWorker.controller;},null,{timeout:90000});assert.ok((await page.evaluate(()=>caches.keys())).some(k=>k.startsWith('peren-phaser-rc1-')));await context.setOffline(true);}
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__perenProgress?.save);
 const after=await page.evaluate(classic=>({save:window.__perenProgress.save,classic:localStorage.getItem(classic)}),CLASSIC_KEY);
 assert.equal(after.save.revision,before.revision);assert.deepEqual(after.save.character.alchemy,before.character.alchemy);assert.equal(after.classic,'C10_CLASSIC_UNTOUCHED');assert.deepEqual(errors,[]);
 await context.setOffline(false);await context.close();console.log('Cycle10 multi ingredient and reload PASS '+viewport.width);
}}finally{await browser.close();}
