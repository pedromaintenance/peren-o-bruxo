import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync,mkdirSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup} from '../src/progress.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)))]));
const c=buildCatalogs(data),state=newClassicState();
for(const item of data.itens.filter(i=>i.id?.startsWith('ing-')).slice(0,65))state.bag[item.id]=4;
const save=validatePhaserBackup(JSON.stringify(stageFromClassic(state,c)),c),key='peren_phaser_save_reforged_v1',old='peren_phaser_save_m1hf_worlds_prealpha_v2';
mkdirSync('qa/reforged',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const sizes=[[1366,768],[390,844],[320,640],[844,390]];
try{
 for(const [width,height] of sizes){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1050});
  try{
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(({key,save,old})=>{localStorage.setItem(key,JSON.stringify(save));localStorage.setItem(old,'C43 sentinel');},{key,save,old});
   await page.addInitScript(()=>{
    const buttons=Array.from({length:17},()=>({pressed:false,value:0,touched:false}));
    const pad={id:'C52 virtual Xbox',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons};
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    window.__c52Pad=(index,pressed)=>{buttons[index]={pressed,value:pressed?1:0,touched:pressed};};
   });
   await page.goto('http://127.0.0.1:4173/reforged/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.documentElement.dataset.zeroScroll==='1'&&!!window.__perenProgress?.save);
   assert.equal(await page.evaluate(()=>document.documentElement.dataset.reforgedTheme),'field-grimoire');
   assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--rf-ink').trim()),'#101310');
   const compact=width<1050||height<550;
   const check=async (screen,required)=>{
    await page.waitForTimeout(120);
    assert.equal(await page.evaluate(()=>window.scrollX+window.scrollY),0);
    const dims=await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,iw:innerWidth,ih:innerHeight}));
    assert.ok(dims.w<=dims.iw+1&&dims.h<=dims.ih+1,screen+JSON.stringify(dims));
    for(const selector of required){
     const loc=page.locator(selector).first();assert.ok(await loc.isVisible(),screen+' hidden '+selector);
     const box=await loc.boundingBox();assert.ok(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=height+1,screen+' outside '+selector+' '+JSON.stringify(box));
    }
    await page.screenshot({path:'qa/reforged/'+width+'x'+height+'-'+screen+'.png'});
   };
   const tab=async (screen,label)=>page.locator(screen+' .zs-tabs button').filter({hasText:new RegExp('^'+label+'$')}).first().click();
   await check('cidade',['#goForest','#showCraft','#showShop','#openBagHub','#showGuide']);
   await page.locator('#openBagHub').click();
   await check('bolsa',['#invClose','#invGrid .inv-item:not(.zs-offpage)']);
   const grid=page.locator('#invGrid'),pager=page.locator('#invGrid + .zs-pager');
   await pager.waitFor({state:'visible'});
   const ids=()=>grid.locator('.inv-item:not(.zs-offpage)').evaluateAll(items=>items.map(x=>x.dataset.itemId));
   const first=await ids();assert.ok(first.length>0);
   await pager.getByRole('button',{name:'Próxima ▶'}).click();
   assert.ok((await ids()).length>0&&!(await ids()).some(x=>first.includes(x)));
   await pager.getByRole('button',{name:'◀ Anterior'}).click();assert.deepEqual(await ids(),first);
   await grid.locator('.inv-item:not(.zs-offpage)').first().click();
   if(compact)await tab('#inventoryUI','Detalhes');
   await check('detalhes',['#invClose','#invSelectedName']);
   if(compact){await tab('#inventoryUI','Equipamentos');await check('equipamentos',['#invClose','#invEquipment']);}
   await page.locator('#invClose').click();
   await tab('#hub','Cidade');
   await page.locator('#showCraft').click();
   if(compact)await tab('#craftUI','Bancada');
   await page.locator('#alchemyFreeMode').click();
   await check('alquimia',['#craftClose','#rfIngredientSlot1','#rfIngredientSlot2','#alchemyBrew','#alchemyStudy','#alchemyFreeMode']);
   const priorPicker=await page.evaluate(()=>window.__perenProgress.save);
   await page.locator('#rfIngredientSlot1').click();
   await page.locator('#rfIngredientPicker').waitFor({state:'visible'});
   await check('bolsa-reagentes',['#rfPickerClose','#rfIngredientGrid .rf-reagent-card']);
   const first=page.locator('#rfIngredientGrid .rf-reagent-card').first(),chosen=await first.getAttribute('data-ingredient-id');
   await first.click();
   assert.equal(await page.locator('#alchemyA').inputValue(),chosen);
   assert.equal(await page.locator('#rfIngredientSlot1').getAttribute('data-filled'),'true');
   await page.locator('#rfIngredientSlot2').click();
   assert.equal(await page.locator('#rfIngredientGrid [data-ingredient-id="'+chosen+'"]').count(),0);
   await page.locator('#rfIngredientGrid .rf-reagent-card').first().click();
   assert.notEqual(await page.locator('#alchemyB').inputValue(),chosen);
   assert.equal(await page.locator('#alchemyBrew').isEnabled(),true);
   await page.locator('#rfIngredientSlot1').click();
   await page.keyboard.press('Escape');
   await page.locator('#rfIngredientPicker').waitFor({state:'hidden'});
   assert.deepEqual(await page.evaluate(()=>window.__perenProgress.save),priorPicker);
   if(height<=520&&width>=600)assert.equal(await page.locator('#alchemyWorkbench').evaluate(e=>getComputedStyle(e).display),'grid');
   await page.locator('#craftClose').click();
   await tab('#hub','Cidade');
   await page.locator('#showShop').click();
   if(compact)await tab('#tradeUI','Mercadorias');
   await check('mercadorias',['#tradeClose','#tradeSearch','#tradeItems .trade-item:not(.zs-offpage)']);
   await page.locator('#tradeItems .trade-item:not(.zs-offpage)').first().click();
   if(compact)await tab('#tradeUI','Negociar');
   await check('negociar',['#tradeClose','#tradeQuantity','#tradeConfirm']);
   await page.locator('#tradeClose').click();await tab('#hub','Cidade');
   await page.locator('#showGuide').click();
   await check('manual',['#guideClose','#guideTabs','#guideContent']);
   await page.locator('#guideClose').click();await tab('#hub','Cidade');
   await page.locator('#showJournal').click();
   await check('diario',['#journalClose','#journalSearch','#journalExport']);
   await page.locator('#journalClose').click();
   await tab('#hub','Viagem');
   await check('viagem',['#regionSelect','#travelRegion']);
   await tab('#hub','Progresso');
   await check('progresso',['#sleepHours']);
   // Use the actual Gamepad poll path (not a direct call to menu navigation).
   const pad=async index=>{
    await page.evaluate(i=>window.__c52Pad(i,true),index);
    await page.waitForTimeout(160);
    await page.evaluate(i=>window.__c52Pad(i,false),index);
    await page.waitForTimeout(100);
   };
   await tab('#hub','Cidade');
   await page.locator('#showGuide').focus();
   await pad(0);
   await page.locator('#guideUI').waitFor({state:'visible'});
   await pad(5);
   assert.ok(await page.evaluate(()=>document.querySelector('#guideUI').contains(document.activeElement)));
   await pad(1);
   await page.locator('#guideUI').waitFor({state:'hidden'});
   await page.locator('#openBagHub').focus();
   await pad(0);
   await page.locator('#inventoryUI').waitFor({state:'visible'});
   await pad(13);
   assert.ok(await page.evaluate(()=>document.querySelector('#inventoryUI').contains(document.activeElement)));
   await pad(1);
   await page.locator('#inventoryUI').waitFor({state:'hidden'});
   assert.deepEqual(await page.evaluate(()=>window.__perenProgress.save),save);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),old),'C43 sentinel');
   // Real scene and canonical enemy, not fabricated HTML or a mocked battle.
   await tab('#hub','Cidade');
   await page.locator('#goForest').click();
   await page.waitForFunction(()=>{const s=window.__perenLab?.scene.getScene('ExplorationScene');return s?.scene.isActive()&&s.beasts?.length>0;});
   await page.evaluate(()=>{const s=window.__perenLab.scene.getScene('ExplorationScene');if(!s.activeEncounter)s.openEncounter(s.beasts[0]);});
   await page.locator('#observeBeast').click();
   await page.waitForFunction(()=>window.__perenLab.registry.get('battleState')?.status==='active');
   await tab('#battlePanel','Ações');
   await check('combate-acoes',['#battleHeader','#battlePanel','[data-battle="attack"]','[data-battle="defend"]']);
   const initial=await page.evaluate(()=>window.__perenLab.registry.get('battleState'));
   assert.equal(await page.locator('.rf-combat-value').first().textContent(),initial.hp+' / '+initial.maxHp+' PV');
   await page.locator('[data-battle="attack"]').focus();
   await pad(5); // category, no turn
   await pad(5);
   await check('combate-magias',['[data-battle="spell:mag-raio-de-fogo"]','[data-battle="spell:mag-raio-de-gelo"]']);
   assert.deepEqual(await page.evaluate(()=>window.__perenLab.registry.get('battleState')),initial);
   await tab('#battlePanel','Ações');
   await page.locator('[data-battle="defend"]').focus();
   await pad(0);
   await page.waitForFunction(r=>{const s=window.__perenLab.registry.get('battleState');return s&&!s.busy&&(s.round>r||s.status!=='active');},initial.round);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),old),'C43 sentinel');
   assert.deepEqual(errors,[]);
   console.log('C54 viewport PASS '+width+'x'+height+' — menus, save e combate real');
  }finally{await context.close();}
 }
}finally{await browser.close();}
