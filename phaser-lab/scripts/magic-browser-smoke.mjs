import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,PHASER_KEY,skillLevel} from '../src/progress.js';
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url),'utf8'))])));
const initial=stageFromClassic({...newClassicState(),gold:1000,hp:40,mp:40},c);
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({key,save})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));},{key:PHASER_KEY,save:initial});
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__perenProgress?.save);
 const save=()=>page.evaluate(()=>window.__perenProgress.save);
 await page.locator('#showShop').click();
 await page.locator('#tradeMerchants [data-merchant-id="portomonte-alina-das-conchas"]').click();
 await page.locator('#tradeItems [data-item-id="scroll-curar-ferimentos"]').click();
 await page.locator('#tradeConfirm').click();
 await page.waitForFunction(()=>window.__perenProgress.save.character.bag['scroll-curar-ferimentos']===1);
 await page.locator('#tradeClose').click();
 await page.locator('#openBagHub').click();
 await page.locator('#invTabs [data-category="magic"]').click();
 const spell=page.locator('#invGrid [data-item-id="mag-curar-ferimentos"]'),study=page.locator('#invGrid [data-item-id="study-arcana"]');
 await spell.click();assert.ok(await page.locator('#invItemAction').isDisabled());
 for(let n=0;n<5&&skillLevel((await save()).character.skills.arcanismo)<14;n++){
  await study.click();await page.locator('#invItemAction').click();await page.waitForTimeout(400);
 }
 assert.ok(skillLevel((await save()).character.skills.arcanismo)>=14);
 await spell.click();await page.locator('#invItemAction').click();
 let s=(await save()).character;assert.ok(s.learned.includes('mag-curar-ferimentos'));assert.equal(s.bag['scroll-curar-ferimentos'],undefined);
 await page.waitForTimeout(400);await spell.click();await page.locator('#invItemAction').click();
 s=(await save()).character;assert.equal(s.hp,74);assert.equal(s.mp,33);
 await page.locator('#invClose').click();
 await page.locator('#goForest').click();
 await page.waitForFunction(()=>window.__perenLab?.scene?.isActive('ExplorationScene'));
 await page.evaluate(()=>{const scene=window.__perenLab.scene.getScene('ExplorationScene');scene.openEncounter(scene.beasts[0]);});
 await page.locator('#observeBeast').click();
 await page.waitForFunction(()=>window.__perenLab?.scene?.getScene('BattleScene')?.state?.status==='active');
 assert.ok(await page.locator('[data-battle="spell:mag-curar-ferimentos"]').isVisible());
 assert.ok(await page.locator('[data-battle="spell:mag-bola-de-fogo"]').isHidden());
 await page.locator('[data-battle="spell:mag-armadura-arcana"]').click();
 await page.waitForFunction(()=>{const b=window.__perenLab.scene.getScene('BattleScene');return !b.busy&&b.state.round===2;});
 assert.equal(await page.evaluate(()=>window.__perenLab.scene.getScene('BattleScene').state.timedEffects['arcane-armor']),2);
 await page.locator('[data-battle="flee"]').click();await page.waitForSelector('#battleFinish:not([hidden])');await page.locator('#battleFinish').click();
 assert.ok((await save()).character.skills.arcanismo>s.skills.arcanismo);
 assert.deepEqual(errors,[]);
 console.log('Magic E2E: market book, study, learn, field cast and battle defense PASS');
}finally{await browser.close()}
