/**
 * Browser E2E: new save -> select different biomes -> walk/collect ->
 * inventory pause -> change town and return to market/crafting.
 * Run with Vite preview at http://127.0.0.1:4173.
 */
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
try{
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>!!window.__perenProgress?.save&&!!window.__perenLab?.scene,{timeout:30000});
 assert.equal(await page.locator('#regionSelect option').count(),10);
 const destinations=[
  ['costa-sul','portomonte'],['caatinga','alem-sul'],
  ['thargrid','thargrid'],['ironwood','ironwood'],
  ['garganta','garganta'],['drakport','drakport'],
  ['eldroth','eldroth'],['vandar','eldroth'],
  ['boca-abismo','boca-abismo'],['murin','portomonte']
 ];
 let mined=null;
 const retreatIfNeeded=async()=>{
  if(await page.locator('#encounterModal').isVisible()){
   await page.locator('#retreatBeast').click();
   await page.waitForSelector('#encounterModal',{state:'hidden'});
  }
 };
 const returnToCity=async()=>{
  for(let attempt=0;attempt<4;attempt++){
   await retreatIfNeeded();
   if(await page.locator('#hub').isVisible())return;
   await page.keyboard.press('Escape');
   if(await page.locator('#hub').isVisible())return;
  }
  await page.waitForSelector('#hub:not([hidden])');
 };
 for(const [region,city] of destinations){
  // O teste da viagem agora provisiona o personagem de verdade: viagens
  // consecutivas sem comida e sono são perigosas por design, não bugs de mapa.
  const needs=await page.evaluate(()=>window.__perenProgress.save.character.survival);
  if(needs.hunger<65){
   await page.locator('#eatBtn').click();
  }
  if(needs.rest<65){
   await page.locator('#sleepHours').selectOption('8');
   await page.locator('#endDayBtn').click();
  }
  await page.locator('#regionSelect').selectOption(region);
  await page.locator('#travelRegion').click();
  try{
   await page.waitForFunction(id=>{
     const game=window.__perenLab,scene=game?.scene?.getScene('ExplorationScene');
     return scene?.world?.regionId===id&&game.scene.isActive('ExplorationScene');
   },region,{timeout:12000});
  }catch(error){
   const snapshot=await page.evaluate(()=>{
     const game=window.__perenLab,scene=game?.scene?.getScene('ExplorationScene');
     return {seed:game?.registry?.get('seed'),world:scene?.world?.regionId,
       sceneStatus:scene?.sys?.settings?.status,active:game?.scene?.isActive('ExplorationScene'),
       paused:game?.scene?.isPaused('ExplorationScene'),
       hubHidden:document.getElementById('hub').hidden,
       controlsHidden:document.getElementById('controls').hidden,
       hubStatus:document.getElementById('hubStatus').textContent,
       survival:window.__perenProgress.save.character.survival,
       hp:window.__perenProgress.save.character.hp,
       clock:window.__perenProgress.save.worlds.clock,
       deathVisible:!document.getElementById('deathOverlay').hidden};
   });
   console.error('Region '+region+' failed to enter',JSON.stringify({snapshot,errors}));
   throw error;
  }
  assert.equal(await page.locator('#controls').isVisible(),true);
  const snapshot=await page.evaluate(()=>({
   city:window.__perenProgress.save.character.city,
   seed:window.__perenProgress.save.worlds.activeSeed,
   region:window.__perenLab.scene.getScene('ExplorationScene').world.regionId,
   nodes:window.__perenLab.scene.getScene('ExplorationScene').world.nodes.length
  }));
  assert.equal(snapshot.city,city);
  assert.equal(snapshot.region,region);
  assert.ok(snapshot.seed.startsWith(region+'-'));
  assert.ok(snapshot.nodes>=12);
  if(region==='thargrid'){
   // Exercise the actual encounter modal, not a disabled creature AI. A forced
   // contact is a deterministic QA fixture; resolve it via the real retreat UI.
   await retreatIfNeeded();
   const encounterBefore=await page.evaluate(()=>{
    const scene=window.__perenLab.scene.getScene('ExplorationScene');
    if(!scene.activeEncounter){const beast=scene.beasts[0];if(!beast)throw Error('Missing regional beast');scene.openEncounter(beast);}
    const saved=window.__perenProgress.save.character;
    scene.command('gather');
    return {bag:saved.bag,gold:saved.gold,kills:saved.kills,gathering:scene.isGathering};
   });
   await page.waitForSelector('#encounterModal:not([hidden])');
   assert.equal(encounterBefore.gathering,false);
   assert.equal(await page.locator('#controls').evaluate(e=>e.inert),true);
   await retreatIfNeeded();
   const encounterAfter=await page.evaluate(()=>{const s=window.__perenProgress.save.character;return {bag:s.bag,gold:s.gold,kills:s.kills};});
   assert.deepEqual(encounterAfter,{bag:encounterBefore.bag,gold:encounterBefore.gold,kills:encounterBefore.kills});
   const scene=await page.evaluate(()=>{
    const game=window.__perenLab,scene=game.scene.getScene('ExplorationScene');
    const node=scene.world.nodes.find(x=>x.kind==='ore'&&!scene.collected.has(x.id));
    scene.player.body.reset((node.x+.5)*32,(node.y+.5)*32);
    return {id:node.id,itemId:node.itemId,seed:scene.world.seed,before:window.__perenProgress.save.character.bag[node.itemId]||0,count:node.count};
   });
   await page.waitForFunction(()=>document.getElementById('encounterModal').hidden&&document.getElementById('gatherBtn').textContent.includes('EXTRAIR'));
   assert.equal(await page.locator('#controls').evaluate(e=>e.inert),false);
   await page.locator('#gatherBtn').click();
   await page.waitForFunction(id=>window.__perenLab.scene.getScene('ExplorationScene').collected.has(id),scene.id,{timeout:10000});
   const stored=await page.evaluate(id=>{
    const save=window.__perenProgress.save;
    return {count:save.character.bag[id]||0,revision:save.revision};
   },scene.itemId);
   assert.equal(stored.count,scene.before+scene.count,'Real mineral extraction must commit precisely');
   mined=scene;
   await page.locator('#fieldInventoryBtn').click();
   await page.waitForSelector('#inventoryUI:not([hidden])');
   assert.equal(await page.evaluate(()=>window.__perenLab.scene.isPaused('ExplorationScene')),true);
   await page.locator('#invClose').click();
   assert.equal(await page.evaluate(()=>window.__perenLab.scene.isActive('ExplorationScene')),true);
  }
  await returnToCity();
  assert.ok((await page.locator('#hubCityName').textContent()).trim().length>2);
  assert.equal(await page.evaluate(()=>window.__perenProgress.save.character.city),city);
 }
 // Returning to Thargrid must reuse the collected map instead of rerolling.
 await page.locator('#regionSelect').selectOption('thargrid');
 const current=await page.evaluate(()=>window.__perenProgress.save.character.survival);
 if(current.hunger<75)await page.locator('#eatBtn').click();
 if(current.rest<65){await page.locator('#sleepHours').selectOption('8');await page.locator('#endDayBtn').click();}
 await page.locator('#travelRegion').click();
 await page.waitForFunction(seed=>window.__perenLab.scene.getScene('ExplorationScene')?.world?.seed===seed&&window.__perenLab.scene.isActive('ExplorationScene'),mined.seed);
 assert.equal(await page.evaluate(id=>window.__perenLab.scene.getScene('ExplorationScene').collected.has(id),mined.id),true);
 await returnToCity();
 // Mürin's original route is more than 24h old by this point.
 await page.locator('#regionSelect').selectOption('murin');
 const needs=await page.evaluate(()=>window.__perenProgress.save.character.survival);
 if(needs.hunger<75)await page.locator('#eatBtn').click();
 if(needs.rest<65){await page.locator('#sleepHours').selectOption('8');await page.locator('#endDayBtn').click();}
 await page.locator('#travelRegion').click();
 await page.waitForFunction(()=>window.__perenLab.scene.getScene('ExplorationScene')?.world?.regionId==='murin'&&window.__perenLab.scene.isActive('ExplorationScene'));
 await returnToCity();
 await page.locator('#resetForest').click();
 await page.waitForSelector('#controls:not([hidden])');
 assert.equal(await page.evaluate(()=>window.__perenLab.scene.getScene('ExplorationScene').world.regionId),'murin');
 assert.deepEqual(errors,[],'No browser-side script errors');
 console.log('World travel E2E passed: 10 biomes, city persistence, harvest, field bag, regenerated map');
} finally {await browser.close();}
