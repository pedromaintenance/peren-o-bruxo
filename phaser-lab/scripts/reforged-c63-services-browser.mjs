import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
mkdirSync('qa/reforged',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const [width,height] of [[1366,768],[390,844],[320,640],[844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<1050,serviceWorkers:'block'});
  try{
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto('http://127.0.0.1:4173/reforged/');
   await p.waitForFunction(()=>window.__perenLab?.registry.get('ready')&&!!window.__perenProgress?.save);
   assert.match(await p.title(),/C64/);
   const before=await p.evaluate(()=>window.__perenProgress.save);
   await p.locator('#showUrbanServices').click();
   await p.locator('#hub .zs-tabs button').filter({hasText:'Serviços e crônicas'}).click();
   await p.waitForFunction(()=>document.querySelector('#hubPanel [data-urban-service]')&&[...document.querySelectorAll('#hubPanel [data-urban-service]')].some(e=>e.getBoundingClientRect().height>0));
   await p.waitForFunction(()=>document.documentElement.dataset.zeroScroll==='1');
   const bg=await p.locator('#hubPanel .market-line:has([data-urban-service]):visible').first().evaluate(el=>getComputedStyle(el).backgroundImage);
   assert.match(bg,/linear-gradient/);
   const all=await p.locator('#hubPanel [data-urban-service]').count(),seen=new Set();
   const check=async()=>{
    assert.equal(await p.evaluate(()=>window.scrollX+window.scrollY),0);
    for(const el of await p.locator('#hubPanel [data-urban-service]:visible,#hub .zs-pager:visible button,#hub .zs-tabs:visible button,#openPortomonte:visible').all()){
     const b=await el.boundingBox();assert.ok(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,JSON.stringify({width,height,button:await el.textContent(),b}));
     const id=await el.getAttribute('data-urban-service');if(id)seen.add(id);
    }
   };
   await check();
   await p.screenshot({path:'qa/reforged/c63-servicos-'+width+'x'+height+'.png'});
   const next=p.locator('#hubPanel .zs-pager button').last();
   for(let i=0;i<all&&await next.isVisible()&&await next.isEnabled();i++){await next.click();await p.waitForTimeout(100);await check();}
   assert.equal(seen.size,all,'all service actions accessible through pagination');
   assert.deepEqual(await p.evaluate(()=>window.__perenProgress.save),before);
   assert.deepEqual(errors,[]);
   console.log('C63 visual PASS',width,height,seen.size+' services accessible');
  }finally{await ctx.close();}
 }
}finally{await browser.close();}
