/** Exercise real four-slot UI, storage, result, reopening, and original pair compatibility. */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,PHASER_KEY} from '../src/progress.js';
import {resolveAlchemyMix} from '../src/alchemy.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const trio=['ing-blue-mountain-flower','ing-imp-stool','ing-butterfly-wing'],quartet=['ing-blisterwort','ing-canis-root','ing-daedra-heart','ing-dragon-s-tongue'];
const raw=newClassicState();raw.hp=50;for(const id of [...trio,...quartet])raw.bag[id]=3;
const initial=stageFromClassic(raw,c),url=process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));},{key:PHASER_KEY,save:initial});
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__perenProgress?.save);
 const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),PHASER_KEY);
 await page.locator('#showCraft').click();
 await page.waitForSelector('#alchemySidebar:not([hidden])');
 await page.locator('#alchemyFreeMode').click();
 assert.equal(await page.locator('#alchemyEffectList .alchemy-effect').count(),0);
 for(const [i,ids] of [trio,quartet].entries()){
  const slots=['#alchemyA','#alchemyB','#alchemyC','#alchemyD'];
  for(const [j,id] of ids.entries())await page.locator(slots[j]).selectOption(id);
  await page.locator('#alchemyBrew').click();
  await page.waitForFunction(({key,count})=>JSON.parse(localStorage.getItem(key)).character.alchemy.preparations.length===count,{key:PHASER_KEY,count:i+1});
  const s=await saved(),p=s.character.alchemy.preparations[i],m=resolveAlchemyMix(c.curadoria_ingredientes,ids);
  assert.deepEqual(p.effects,m.effects);assert.deepEqual(p.classification,m.classification);
  for(const id of ids)assert.equal(s.character.bag[id],2);
  for(const slot of slots)assert.equal(await page.locator(slot).inputValue(),'');
 }
 assert.match(await page.locator('#alchemyLastResult').textContent(),/Impuro/);
 assert.match(await page.locator('#alchemyCreated').textContent(),/Potência provisória: \+30 PV/);
 const previous=await saved();
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__perenProgress?.save);
 assert.deepEqual((await saved()).character.alchemy.preparations,previous.character.alchemy.preparations);
 assert.deepEqual(errors,[]);
 console.log('DG27 playable alchemy: 3/4 ingredients, source discovery, impurity, debit, reload PASS');
}finally{await browser.close();}
