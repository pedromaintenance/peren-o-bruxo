import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {dailyOrder} from '../src/relations.js';
import {readFileSync,mkdirSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup} from '../src/progress.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)))]));
const c=buildCatalogs(data),fixture=stageFromClassic(newClassicState(),c);
const order=dailyOrder(fixture,c,c.cidadesById.portomonte.mercadores[0].id);fixture.character.bag[order.itemId]=Math.max(fixture.character.bag[order.itemId]||0,order.quantity);
const save=validatePhaserBackup(JSON.stringify(fixture),c);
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
   // Explicit waiting is the only new clock transaction: prior exploration remained save-neutral.
   await open();
   const beforeWait=await page.evaluate(()=>window.__perenProgress.save);
   await page.locator('#townWait').click();
   await page.waitForFunction(()=>document.getElementById('townClock').textContent==='08:30 · Dia'&&window.__perenLab.scene.getScene('PortomonteScene').life?.time==='08:30');
   const afterWait=await page.evaluate(()=>window.__perenProgress.save);
   assert.equal(afterWait.worlds.clock.minute,beforeWait.worlds.clock.minute+30);
   assert.deepEqual(afterWait.character.bag,beforeWait.character.bag);
   assert.equal(afterWait.character.gold,beforeWait.character.gold);
   await screenshot('portomonte-relogio');
   // Walk to the board from the workshop door without teleporting.
   await page.keyboard.down('a');
   try{await page.waitForFunction(()=>window.__perenLab.scene.getScene('PortomonteScene').tile().x===16,{},{timeout:90000});}
   finally{await page.keyboard.up('a');}
   await page.keyboard.down('w');
   try{await page.waitForFunction(()=>document.getElementById('townHint').textContent==='Mural de Portomonte',{},{timeout:90000});}
   finally{await page.keyboard.up('w');}
   await page.locator('#townInteract').click();
   await page.locator('#townDialogue').waitFor({state:'visible'});
   assert.match(await page.locator('#townDialogueName').textContent(),/Sofia/);
   const boardBefore=await page.evaluate(()=>window.__perenProgress.save);
   await page.locator('#townDialogueTopics button').last().click();
   assert.match(await page.locator('#townDialogueName').textContent(),/Jonathan/);
   await page.locator('#townDialogueTopics button').first().click();
   assert.deepEqual(await page.evaluate(()=>window.__perenProgress.save),boardBefore);
   for(const sel of ['#townDialogueName','#townDialogueText','#townTrade','#townGoodbye']){
    const b=await page.locator(sel).boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,sel+JSON.stringify(b));
   }
   await page.screenshot({path:'qa/reforged/'+width+'x'+height+'-mural.png'});
   await page.locator('#townTrade').click();
   await page.waitForFunction(()=>document.getElementById('townDialogueText').textContent.includes('Recebido:'));
   const afterDelivery=await page.evaluate(()=>window.__perenProgress.save);
   assert.equal(afterDelivery.character.bag[order.itemId]||0,(boardBefore.character.bag[order.itemId]||0)-order.quantity);
   assert.equal(afterDelivery.character.relations.cities.portomonte,order.trust);
   assert.equal(afterDelivery.character.relations.merchants[order.merchantId],order.trust);
   assert.equal(afterDelivery.worlds.clock.minute,boardBefore.worlds.clock.minute+20);
   assert.deepEqual(afterDelivery.character.politics,boardBefore.character.politics);
   assert.ok(afterDelivery.character.gold>boardBefore.character.gold);
   assert.equal(await page.locator('#townTrade').isVisible(),false);
   await page.locator('#townGoodbye').click();
   await page.waitForFunction(()=>window.__perenLab.scene.getScene('PortomonteScene').life?.time==='08:50');
   await page.locator('#townMenu').click();
   // A fresh valid night fixture checks actual scene lighting and closed doors.
   if(width===1366){
    const night=structuredClone(save);night.worlds.clock.minute=20*60;
    const nightSave=validatePhaserBackup(JSON.stringify(night),c);
    // The original init script would restore the day fixture on reload; use a new context instead.
    const nc=await browser.newContext({viewport:{width,height}});
    try{
     await nc.addInitScript(s=>localStorage.setItem('peren_phaser_save_reforged_v1',JSON.stringify(s)),nightSave);
     const np=await nc.newPage();np.on('pageerror',e=>errors.push(e.message));
     await np.goto('http://127.0.0.1:4173/reforged/',{waitUntil:'domcontentloaded'});
     await np.waitForFunction(()=>window.__perenLab?.registry.get('ready')&&!!window.__perenProgress?.save);
     await np.locator('#openPortomonte').click();
     await np.waitForFunction(()=>window.__perenLab.scene.getScene('PortomonteScene').life?.night===true);
     assert.equal(await np.locator('#townClock').textContent(),'20:00 · Noite');
     assert.deepEqual(await np.evaluate(()=>window.__perenLab.scene.getScene('PortomonteScene').life.residents.map(n=>n.siteId)),['jonathan']);
     await np.keyboard.down('d');
     try{await np.waitForFunction(()=>document.getElementById('townHint').textContent.includes('Fechado')&&document.getElementById('townHint').textContent.includes('Oficinas'),{},{timeout:90000});}
     finally{await np.keyboard.up('d');}
     assert.ok(await np.locator('#townEnter').isDisabled());
     assert.ok(await np.locator('#townInteract').isDisabled());
     await np.screenshot({path:'qa/reforged/1366x768-portomonte-noite.png'});
    }finally{await nc.close();}
   }
   assert.deepEqual(errors,[]);
   console.log('C59 town PASS '+width+'x'+height+' — NPC dialogue, canonical market, physical interior, time, civic order, local reputation and save integrity');
  }catch(error){
   const page=context.pages()[0];
   if(page){console.error('Town QA failure:',width,height,await page.evaluate(()=>{const s=window.__perenLab?.scene.getScene('PortomonteScene');return {active:s?.scene.isActive(),tile:s?.player?s.tile():null,pressed:[...(s?.pressed||[])],hint:document.getElementById('townHint')?.textContent,talking:s?.talking};}).catch(()=>null));await page.screenshot({path:'qa/reforged/'+width+'x'+height+'-town-failure.png'}).catch(()=>{});}
   throw error;
  }finally{await context.close();}
 }
}finally{await browser.close();}
