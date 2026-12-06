
import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.PEREN_PREVIEW_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__perenProgress?.save&&!!window.__perenLab?.scene);
 await page.locator('#regionSelect').selectOption('garganta');
 await page.locator('#travelDungeon').click();
 await page.waitForFunction(()=>{const game=window.__perenLab,s=game.scene.getScene('ExplorationScene');return s.world?.dungeon?.regionId==='garganta'&&game.scene.isActive('ExplorationScene');});
 assert.equal(await page.evaluate(()=>window.__perenLab.scene.getScene('ExplorationScene').resources.get('eco-secret-notes').visible),false);
 await page.evaluate(()=>{const s=window.__perenLab.scene.getScene('ExplorationScene'),n=s.world.nodes.find(x=>x.id==='eco-inscription-site');s.player.body.reset((n.x+.5)*32,(n.y+.5)*32);s.command('gather');});
 await page.waitForFunction(()=>!!window.__perenProgress.save.ledger['collect:garganta-dungeon-v1::eco-inscription-site']);
 await page.evaluate(()=>{const s=window.__perenLab.scene.getScene('ExplorationScene'),n=s.world.exit;s.player.body.reset((n.x+.5)*32,(n.y+.5)*32);});
 await page.locator('#returnBtn').waitFor({state:'visible'});
 await page.locator('#returnBtn').click();
 await page.locator('#showUrbanServices').click();
 const before=await page.evaluate(()=>window.__perenProgress.save.character.skills.escrita);
 await page.locator('[data-urban-service="garganta:classify"]').click();
 await page.waitForFunction(()=>!!window.__perenProgress.save.ledger['research:garganta:classify']?.completed);
 assert.equal(await page.evaluate(()=>window.__perenProgress.save.character.skills.escrita),before+8);
 assert.equal(await page.locator('[data-urban-service="garganta:compare"]').isEnabled(),false);
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__perenProgress?.save);
 await page.locator('#showUrbanServices').click();
 assert.equal(await page.locator('[data-urban-service="garganta:classify"]').count(),0);
 assert.equal(await page.locator('[data-urban-service="garganta:compare"]').isEnabled(),false);
 assert.deepEqual(errors,[]);console.log('Dungeon entry, hidden niche, field observation and persistent research PASS');
}finally{await browser.close();}
