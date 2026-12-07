import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {buildForest} from '../src/world.js';
import {mkdirSync} from 'node:fs';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
mkdirSync('qa/reforged',{recursive:true});
const base=process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/reforged/';
try{
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:800},hasTouch:width===390});
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const old='peren_phaser_save_m1hf_worlds_prealpha_v2';
   await page.addInitScript(key=>{if(!localStorage.getItem(key))localStorage.setItem(key,'C43 sentinel');},old);
   await page.goto(base,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>!!window.__perenProgress?.save&&!!window.__perenLab?.registry.get('ready'));
   assert.equal(await page.evaluate(()=>window.__perenProgress.key),'peren_phaser_save_reforged_v1');
   assert.equal(await page.evaluate(()=>window.__perenLab.registry.get('reforgedMurin')),true);
   await page.screenshot({path:'qa/reforged/cidade-'+width+'.png'});
   await page.locator('#showCraft').click();await page.waitForSelector('#alchemyWorkbench:not([hidden])');
   await page.locator('#alchemyFreeMode').click();
   await page.locator('#alchemyA').selectOption('ing-blue-mountain-flower');
   await page.locator('#alchemyB').selectOption('ing-butterfly-wing');
   const rev=await page.evaluate(()=>window.__perenProgress.save.revision);
   await page.locator('#alchemyBrew').click();await page.waitForFunction(r=>window.__perenProgress.save.revision>r,rev);
   await page.locator('#craftClose').click();
   await page.locator('#goForest').click();await page.waitForFunction(()=>window.__perenLab.scene.isActive('ExplorationScene'));
   const map=await page.evaluate(()=>{const s=window.__perenLab.scene.getScene('ExplorationScene');return {seed:s.world.seed,ground:s.world.ground,blocked:[...s.world.blocked],trees:s.children.list.filter(x=>x.texture?.key?.startsWith('reforged-tree')).length,expected:s.world.obstacles.filter(o=>o.kind==='tree').length,land:s.textures.exists('reforged-landscape')}});
   assert.deepEqual(map.ground,buildForest(map.seed).ground);assert.equal(map.trees,map.expected);assert.ok(map.land&&map.trees>0);
   await page.screenshot({path:'qa/reforged/murin-'+width+'.png'});
   if(await page.locator('#encounterModal').isVisible())await page.locator('#retreatBeast').click();
   await page.evaluate(()=>{const s=window.__perenLab.scene.getScene('ExplorationScene');if(!s.activeEncounter)s.openEncounter(s.beasts[0]);});
   await page.waitForSelector('#encounterModal:not([hidden])');await page.locator('#retreatBeast').click();
   const node=await page.evaluate(()=>{const s=window.__perenLab.scene.getScene('ExplorationScene');const n=s.world.nodes.find(n=>!s.collected.has(n.id));s.player.body.reset((n.x+.5)*32,(n.y+.5)*32);return {id:n.id,item:n.itemId,count:n.count,before:window.__perenProgress.save.character.bag[n.itemId]||0};});
   await page.waitForFunction(id=>window.__perenLab.registry.get('harvestCue')?.nodeId===id,node.id);
   await page.locator('#gatherBtn').click();
   await page.waitForFunction(id=>window.__perenLab.scene.getScene('ExplorationScene').collected.has(id),node.id);
   assert.equal(await page.evaluate(item=>window.__perenProgress.save.character.bag[item],node.item),node.before+node.count);
   await page.evaluate(()=>{const s=window.__perenLab.scene.getScene('ExplorationScene');if(!s.activeEncounter)s.openEncounter(s.beasts[0]);});
   await page.locator('#observeBeast').click();
   await page.waitForFunction(()=>!!window.__perenLab.scene.getScene('BattleScene')?.state);
   await page.screenshot({path:'qa/reforged/combate-'+width+'.png'});
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),old),'C43 sentinel');
   assert.deepEqual(errors,[]);
   console.log('C50 Reforged PASS '+width+': canonical ground, real trees, brew, harvest, battle, isolated save');
  }finally{await context.close()}
 }
}finally{await browser.close()}
