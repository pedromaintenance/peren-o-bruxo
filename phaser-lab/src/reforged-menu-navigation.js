// Reforged only: geometry-based menu focus, independent of game transactions.
export function spatialTarget(origin,rects,direction){
 const axis=direction==='left'||direction==='right'?'x':'y',cross=axis==='x'?'y':'x';
 const sign=direction==='left'||direction==='up'?-1:1;
 const center=(r,k)=>r[k]+r[k==='x'?'width':'height']/2;
 let best=-1,score=Infinity;
 rects.forEach((r,i)=>{
  const forward=(center(r,axis)-center(origin,axis))*sign;
  if(forward<=1)return;
  const lateral=Math.abs(center(r,cross)-center(origin,cross));
  const rank=forward+2.5*lateral+lateral*lateral/Math.max(1,forward);
  if(rank<score){score=rank;best=i;}
 });
 return best;
}
export function createReforgedMenuNavigation(doc=document,win=window){
 const selectors=['#rfIngredientPicker','#battleUI','#guideUI','#journalUI','#tradeUI','#craftUI','#inventoryUI','#hub'];
 const controls='button:not(:disabled),select:not(:disabled),input:not(:disabled):not([type=hidden]),textarea:not(:disabled),summary,a[href]';
 const visible=el=>el&&!el.closest('[hidden],[inert],.zs-offtab,.zs-offpage')&&el.getClientRects().length&&win.getComputedStyle(el).visibility==='visible';
 const scope=()=>selectors.map(s=>doc.querySelector(s)).find(visible);
 function candidates(panel){
  return [...panel.querySelectorAll(controls)].filter(el=>{
   if(!visible(el))return false;
   const b=el.getBoundingClientRect();
   if(b.width<1||b.height<1||b.top<-.5||b.left<-.5||b.bottom>win.innerHeight+1||b.right>win.innerWidth+1)return false;
   for(let p=el.parentElement;p&&p!==doc.body;p=p.parentElement){
    const s=win.getComputedStyle(p),q=p.getBoundingClientRect();
    if(/hidden|clip|auto|scroll/.test(s.overflowX)&&(b.left<q.left-1||b.right>q.right+1))return false;
    if(/hidden|clip|auto|scroll/.test(s.overflowY)&&(b.top<q.top-1||b.bottom>q.bottom+1))return false;
   }
   return true;
  });
 }
 function clear(){doc.querySelectorAll('[data-zs-pad-focus]').forEach(el=>el.removeAttribute('data-zs-pad-focus'));}
 function focus(el){if(!el)return;clear();el.focus({preventScroll:true});el.setAttribute('data-zs-pad-focus','1');}
 doc.addEventListener('pointerdown',clear);
 doc.addEventListener('keydown',clear);
 function changeValue(el,delta){
  if(el.tagName==='SELECT'){
   const opts=[...el.options];let i=el.selectedIndex+delta;
   while(i>=0&&i<opts.length&&opts[i].disabled)i+=delta;
   if(i<0||i>=opts.length)return;
   el.selectedIndex=i;
  }else if(el.tagName==='INPUT'&&el.type==='number'){
   try{delta>0?el.stepUp():el.stepDown();}catch{return;}
  }else return;
  el.dispatchEvent(new win.Event('input',{bubbles:true}));
  el.dispatchEvent(new win.Event('change',{bubbles:true}));
 }
 function handle(key){
  const panel=scope();if(panel?.id==='rfIngredientPicker'&&(key.b||key.menu||key.view)){doc.getElementById('rfPickerClose').click();return true;}
  if(!panel||key.b||key.menu||key.view)return false;
  const direction=['up','down','left','right'].find(k=>key[k]);
  if(!direction&&!key.a&&!key.lb&&!key.rb)return false;
  const list=candidates(panel);
  if(!list.length)return true;
  // Avoid leaving a stale legacy highlight in the city after controller navigation.
  if(panel.id==='hub'||panel.id==='battleUI')panel.querySelectorAll('.pad-selected').forEach(b=>b.classList.remove('pad-selected'));
  let current=list.includes(doc.activeElement)?doc.activeElement:null;
  if(!current){focus(list.find(e=>e.id==='battleFinish')||list.find(e=>e.dataset.battle==='attack')||list.find(e=>e.id==='goForest')||list[0]);return true;}
  if(key.lb||key.rb){
   if(panel.id==='rfIngredientPicker'){const b=panel.querySelector(key.rb?'[aria-label="Próxima página"]':'[aria-label="Página anterior"]');if(b&&!b.disabled)b.click();return true;}
   const delta=key.rb?1:-1;
   const groups=[...panel.querySelectorAll('.zs-tabs,#guideTabs,#journalTabs')].filter(visible);
   const group=groups.find(g=>g.contains(current))||groups[0];
   const tabs=group?list.filter(e=>group.contains(e)):[];
   if(tabs.length>1){
    const i=tabs.findIndex(b=>b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-selected')==='true'||b.classList.contains('is-active')||b.classList.contains('is-selected'));
    const next=tabs[((i<0?tabs.indexOf(current):i)+delta+tabs.length)%tabs.length];
    next.click();if(next.isConnected)focus(next);return true;
   }
   const pager=current.closest('.zs-pager')||[...panel.querySelectorAll('.zs-pager')].find(visible);
   if(pager){const b=delta>0?pager.lastElementChild:pager.firstElementChild;if(b&&!b.disabled){b.click();if(!b.disabled)focus(b);else focus(candidates(panel).find(e=>pager.contains(e))||candidates(panel)[0]);}return true;}
   return true;
  }
  if(direction){
   if((direction==='left'||direction==='right')&&(current.tagName==='SELECT'||current.type==='number')){
    changeValue(current,direction==='right'?1:-1);return true;
   }
   const other=list.filter(e=>e!==current),i=spatialTarget(current.getBoundingClientRect(),other.map(e=>e.getBoundingClientRect()),direction);
   if(i>=0)focus(other[i]);return true;
  }
  if(key.a){focus(current);if(!['INPUT','SELECT','TEXTAREA'].includes(current.tagName))current.click();return true;}
  return false;
 }
 return {handle,candidates};
}
