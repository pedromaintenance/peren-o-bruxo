/** End-to-end: milestones change the visible Phaser world, without
 * editing canonical calendars, granting teleportation, or modifying the classic save. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const address=process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/';
async function prepareYear(year,day){
 await page.evaluate(({year,day})=>{
   const key=window.__perenProgress.key,env=window.__perenProgress.save;
   env.worlds.clock={year,day,minute:23*60+55,dimension:'carcaca'};
   env.character.survival.alive=true;
   env.character.survival.hunger=100;env.character.survival.rest=100;
   env.character.survival.healthDebt=0;env.character.hp=114;
   // Historical history remains in the save and any previous event flags
   // are restored canonically by checkEnvelope.
   localStorage.setItem(key,JSON.stringify(env));
 },{year,day});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__perenProgress?.save?.worlds?.clock?.year>900);
}
async function completeMilestone(year,title){
 await page.locator('#sleepHours').selectOption('1');
 await page.locator('#endDayBtn').click();
 await page.waitForSelector('#worldEventOverlay:not([hidden])',{timeout:10000});
 assert.match(await page.locator('#worldEventTitle').textContent(),title);
 assert.equal(await page.locator('#worldEventYear').textContent(),year+' EC');
 assert.equal(await page.evaluate(()=>window.__perenProgress.save.worlds.clock.year),year);
 await page.locator('#worldEventAcknowledge').click();
 await page.waitForSelector('#worldEventOverlay',{state:'hidden'});
}
try{
 await page.goto(address,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__perenProgress?.save?.worlds?.clock?.year===922,{timeout:30000});
 assert.equal(await page.locator('#worldEventOverlay').isVisible(),false,'no premature historical modal');
 await prepareYear(982,365);
 await completeMilestone(983,/Invasão do Abismo/);
 assert.equal(await page.evaluate(()=>window.__perenProgress.save.worlds.historicalFlags.templo_das_sombras_destruido),true);
 assert.match(await page.locator('#regionSummary').textContent().catch(()=>''),/./);
 await page.locator('#regionSelect').selectOption('boca-abismo');
 assert.match(await page.locator('#regionSummary').textContent(),/INVASÃO DEMONÍACA/);
 await page.locator('#travelRegion').click();
 await page.waitForFunction(()=>{
   const scene=window.__perenLab?.scene?.getScene('ExplorationScene');
   return scene?.world?.regionId==='boca-abismo'&&scene?.scene?.isActive();
 },{timeout:20000});
 const scenery=await page.evaluate(()=>{
  const s=window.__perenLab.scene.getScene('ExplorationScene');
  return {rifts:s.epochRifts.length,invaded:s.registry.get('worldEpochState')?.invaded,
   shade:s.timeShade.alpha,phase:s.registry.get('worldLightPhase')};
 });
 assert.ok(scenery.rifts>=3&&scenery.rifts<=5,'the 983 event must visibly alter the abyss without blocking terrain');
 assert.equal(scenery.invaded,true);
 assert.match(await page.locator('#worldPhaseNotice').textContent(),/Abismo/);
 const hudBefore=await page.locator('#hudDay').textContent();
 const minute=await page.evaluate(()=>window.__perenProgress.save.worlds.clock.minute);
 await page.waitForFunction(old=>window.__perenProgress.save.worlds.clock.minute>=old+3,minute,{timeout:12000});
 assert.notEqual(await page.locator('#hudDay').textContent(),hudBefore,
  'clock text must update even while Peren stands idle');
 await page.keyboard.press('Escape');
 await page.waitForSelector('#hub:not([hidden])',{timeout:10000});
 // All milestones are tested with ordinary sleep transactions; the QA
 // fixture only positions the clock close to the milestone.
 await prepareYear(983,365);
 await completeMilestone(984,/Golpe de Gualápolis/);
 assert.equal(await page.evaluate(()=>window.__perenProgress.save.worlds.historicalFlags.gualapolis_tomada_pelo_senhor_do_rio),true);
 await prepareYear(998,365);
 await completeMilestone(999,/Templo do Crepúsculo/);
 assert.equal(await page.evaluate(()=>window.__perenProgress.save.worlds.historicalFlags.templo_do_crepusculo_construido),true);
 assert.equal(await page.locator('#worldChronicleList li').count(),3);
 assert.equal(await page.locator('#worldEventOverlay').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('World chronicle browser smoke: 983/984/999 notices, invaded Abyss rifts, live idle clock, no errors PASS');
}finally{await browser.close()}
