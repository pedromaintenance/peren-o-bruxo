import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync,mkdirSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup} from '../src/progress.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)))]));
const c=buildCatalogs(data),save=validatePhaserBackup(JSON.stringify(stageFromClassic(newClassicState(),c)),c);
mkdirSync('qa/reforged',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const [width,height] of [[1366,768],[390,844],[320,640],[844,390]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1050});
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(save=>{
    localStorage.setItem('peren_phaser_save_reforged_v1',JSON.stringify(save));
    localStorage.setItem('peren_phaser_save_m1hf_worlds_prealpha_v2','C43 sentinel');
   },save);
   await page.goto('http://127.0.0.1:4173/reforged/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__perenLab?.registry.get('ready')&&!!window.__perenProgress?.save);
   const initial=await page.evaluate(()=>window.__perenProgress.save);
   const open=async()=>{
    await page.locator('#openPortomonte').click();
    await page.waitForFunction(()=>window.__perenLab.scene.isActive('PortomonteScene')&&!!window.__perenLab.scene.getScene('PortomonteScene').player);
    assert.equal(await page.evaluate(()=>window.__perenLab.scene.isPaused('ExplorationScene')),true);
   };
   await open();
   // Alina is on the west street. Approach by real keyboard movement.
   await page.keyboard.down('a');
   try{await page.waitForFunction(()=>document.getElementById('townInteract').textContent.includes('Conversar · Alina das Conchas'),{},{timeout:90000});}
   finally{await page.keyboard.up('a');}
   await page.locator('#townInteract').click();
   await page.locator('#townDialogue').waitFor({state:'visible'});
   assert.equal(await page.locator('#townDialogueName').textContent(),'Alina das Conchas');
   const pos=await page.evaluate(()=>window.__perenLab.scene.getScene('PortomonteScene').tile());
   await page.keyboard.down('d');await page.waitForTimeout(350);await page.keyboard.up('d');
   assert.deepEqual(await page.evaluate(()=>window.__perenLab.scene.getScene('PortomonteScene').tile()),pos);
   await page.locator('#townDialogueTopics button').first().click();
   assert.match(await page.locator('#townDialogueText').textContent(),/recifes profanados/);
   await page.screenshot({path:'qa/reforged/'+width+'x'+height+'-dialogo.png'});
   await page.keyboard.press('Escape');
   await page.locator('#townDialogue').waitFor({state:'hidden'});
   await page.locator('#townInteract').click();
   await page.locator('#townTrade').click();
   await page.locator('#tradeUI').waitFor({state:'visible'});
   assert.equal(await page.locator('#tradeMerchantName').textContent(),'Alina das Conchas');
   await page.locator('#tradeClose').click();
   assert.deepEqual(await page.evaluate(()=>window.__perenProgress.save),initial);
   await open();
   const screenshot=async name=>{
    for(const selector of ['#townMenu','#townInteract']){
     const b=await page.locator(selector).boundingBox();
     assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,selector+JSON.stringify(b));
    }
    assert.equal(await page.evaluate(()=>window.scrollX+window.scrollY),0);
    await page.screenshot({path:'qa/reforged/'+width+'x'+height+'-'+name+'.png'});
   };
   await screenshot('portomonte');
   // Walk along the actual south street to the workshop, using real keyboard input.
   await page.keyboard.down('d');
   try{await page.waitForFunction(()=>document.getElementById('townHint').textContent==='Oficinas de Portomonte',{},{timeout:90000});}
   finally{await page.keyboard.up('d');}
   await page.waitForFunction(()=>document.getElementById('townHint').textContent==='Oficinas de Portomonte');
   await screenshot('portomonte-oficina');
   const streetPosition=await page.evaluate(()=>window.__perenLab.scene.getScene('PortomonteScene').tile());
   await page.locator('#townInteract').click();
   await page.waitForFunction(()=>window.__perenLab.scene.getScene('PortomonteScene').room?.id==='workshop'&&document.getElementById('townHint').textContent==='Sair para a rua');
   await screenshot('interior-oficina');
   await page.keyboard.down('w');
   try{await page.waitForFunction(()=>document.getElementById('townInteract').textContent.startsWith('Atendimento'),{},{timeout:90000});}
   finally{await page.keyboard.up('w');}
   await page.locator('#townInteract').click();
   await page.locator('#craftUI').waitFor({state:'visible'});
   await page.locator('#craftClose').click();
   await open();
   await page.waitForFunction(()=>window.__perenLab.scene.getScene('PortomonteScene').room?.id==='workshop'&&document.getElementById('townInteract').textContent.startsWith('Atendimento'));
   await page.keyboard.down('s');
   try{await page.waitForFunction(()=>document.getElementById('townHint').textContent==='Sair para a rua',{},{timeout:90000});}
   finally{await page.keyboard.up('s');}
   await page.locator('#townInteract').click();
   await page.waitForFunction(()=>!window.__perenLab.scene.getScene('PortomonteScene').room&&document.getElementById('townLocation').textContent==='PORTOMONTE');
   assert.deepEqual(await page.evaluate(()=>window.__perenLab.scene.getScene('PortomonteScene').tile()),streetPosition);
   await page.locator('#townMenu').click();
   await page.locator('#hub').waitFor({state:'visible'});
   assert.deepEqual(await page.evaluate(()=>window.__perenProgress.save),initial);
   assert.equal(await page.evaluate(()=>localStorage.getItem('peren_phaser_save_m1hf_worlds_prealpha_v2')),'C43 sentinel');
   assert.deepEqual(errors,[]);
   console.log('C57 town PASS '+width+'x'+height+' — NPC dialogue, canonical market, physical interior, service, return, save unchanged');
  }catch(error){
   const page=context.pages()[0];
   if(page){console.error('Town QA failure:',width,height,await page.evaluate(()=>{const s=window.__perenLab?.scene.getScene('PortomonteScene');return {active:s?.scene.isActive(),tile:s?.player?s.tile():null,pressed:[...(s?.pressed||[])],hint:document.getElementById('townHint')?.textContent,talking:s?.talking};}).catch(()=>null));await page.screenshot({path:'qa/reforged/'+width+'x'+height+'-town-failure.png'}).catch(()=>{});}
   throw error;
  }finally{await context.close();}
 }
}finally{await browser.close();}
