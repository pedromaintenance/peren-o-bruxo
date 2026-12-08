// Reforged only. Inspired by Catacumbas P6G.UI.1; preserves original nodes and handlers.
export function groupRows(rows,available){
 const pages=[];let group=[],start=0;
 for(const row of rows){if(group.length&&row.bottom-start>available){pages.push(group);group=[];}
  if(!group.length)start=row.top;group.push(...row.nodes);
 }
 if(group.length)pages.push(group);return pages.length?pages:[[]];
}
export function initReforgedZeroScroll(doc=document,win=window){
 const root=doc.documentElement;
 root.dataset.zeroScroll='1';
 root.dataset.reforgedTheme='field-grimoire';
 const q=s=>doc.querySelector(s),states=new Map(),tabs=[];
 let frame=0,refreshing=false;
 const schedule=()=>{if(!frame)frame=win.requestAnimationFrame(()=>{frame=0;refresh();})};
 function makeTabs(shell,container,panels,labels,defaultIndex=0,compactOnly=false){
  const nav=doc.createElement('nav');nav.className='zs-tabs';nav.setAttribute('aria-label','Seções do menu');
  const s={shell,container,panels,labels,nav,index:defaultIndex,compactOnly,buttons:[]};
  panels.forEach((p,i)=>{
   const b=doc.createElement('button');b.type='button';b.textContent=labels[i];b.addEventListener('click',()=>select(s,i));nav.append(b);s.buttons.push(b);
  });
  container.before(nav);tabs.push(s);return s;
 }
 function compact(){return win.innerWidth<1050||win.innerHeight<550;}
 function select(s,i){s.index=i;paintTabs(s);schedule();}
 function paintTabs(s){
  const enabled=!s.compactOnly||compact();
  s.nav.hidden=!enabled||s.container.hidden;
  // A panel with a native hidden attribute must never be exposed by our tabs.
  if(s.panels[s.index]?.hidden){const next=s.panels.findIndex(p=>!p.hidden);if(next>=0)s.index=next;}
  s.panels.forEach((p,i)=>{p.classList.toggle('zs-offtab',enabled&&i!==s.index);s.buttons[i].hidden=p.hidden;s.buttons[i].setAttribute('aria-pressed',String(i===s.index));});
 }
 function wrapChildren(el,cls){const body=doc.createElement('div');body.className=cls;while(el.firstChild)body.append(el.firstChild);el.append(body);return body;}
 // Keep instructions accurate for the Reforged control model; preserve classic text.
 const hints=[
 ['.inv-footer','Bolsa · Direcional: navegar · A: confirmar · X: categoria · Y: ação do item · LB/RB: abas ou páginas · B: voltar'],
 ['.craft-footer','Oficina · Direcional: navegar · A: confirmar · X: oficina · LB/RB: abas ou páginas · B: voltar'],
 ['.trade-footer','Mercado · Direcional: navegar · ←/→ em quantidade: ajustar · A: confirmar · X: comprar/vender · B: voltar'],
 ['.guide-foot','Manual · Direcional: navegar · LB/RB: assuntos · A: confirmar · B: voltar']
 ];
 for(const [selector,label] of hints){const el=q(selector);if(el)el.textContent=label;}
 const city=q('#city'),stage=q('.m1g-stage'),consolePanel=q('.m1g-console');
 if(city&&stage&&consolePanel){
  const landing=doc.createElement('div');landing.className='zs-hub-home';
  while(stage.firstChild)landing.append(stage.firstChild);
  const content=consolePanel.querySelector('.m1g-content'),tools=consolePanel.querySelector('.m1g-tools');
  const toolBody=wrapChildren(tools,'zs-tools-body');
  // Give travel a dedicated screen; secondary actions retain the full paginated panel.
  const travel=toolBody.querySelector('.region-travel');
  const travelPanel=doc.createElement('section');travelPanel.className='m1g-tools ui-panel zs-travel-panel';
  travelPanel.setAttribute('aria-label','Expedição regional');
  if(travel)travelPanel.append(travel);
  stage.append(landing,content,travelPanel,tools);consolePanel.remove();
  makeTabs(city,stage,[landing,content,travelPanel,tools],['Cidade','Serviços e crônicas','Viagem','Progresso']);
 }
 const inventory=q('.inv-layout');
 if(inventory){
  const detail=q('.inv-detail'),items=q('.inv-items-panel'),inspector=doc.createElement('section');
  inspector.className='zs-inspector ui-panel';inspector.append(detail);wrapChildren(detail.querySelector('.inv-detail-body'),'zs-inspector-body');inventory.append(inspector);
  const s=makeTabs(q('.inv-shell'),inventory,[items,inspector,q('.inv-paperdoll'),q('.inv-character')],['Bolsa','Detalhes','Equipamentos','Ficha'],0,true);
  q('#invGrid').addEventListener('click',e=>{if(compact()&&e.target.closest('[data-item-id]'))select(s,1)});
 }
 const craft=q('.craft-main');
 if(craft){
  const actionNote=q('#alchemyActions'),rules=actionNote?.nextElementSibling;
  if(actionNote&&rules?.matches('p.alchemy-muted')){
   const notes=doc.createElement('div');notes.className='zs-alchemy-notes';
   actionNote.before(notes);notes.append(actionNote,rules);
  }
  const s=makeTabs(q('.craft-shell'),craft,[q('.craft-recipe-panel'),q('.craft-workshop-panel'),q('#craftResultLegacy'),q('#alchemyResult')],['Receitas e efeitos','Bancada','Resultado','Caderno'],1,true);
  q('#craftList').addEventListener('click',e=>{if(compact()&&e.target.closest('[data-recipe-id]'))select(s,1)});
  q('#alchemyEffectList').addEventListener('click',e=>{if(compact()&&e.target.closest('button'))select(s,1)});
  q('#alchemyLegacy').addEventListener('click',()=>{if(compact())select(s,0)});
  q('#alchemyReturn').addEventListener('click',()=>{if(compact())select(s,1)});
 }
 const trade=q('.trade-layout');
 if(trade){
  const s=makeTabs(q('.trade-shell'),trade,[q('.trade-merchant-panel'),q('.trade-goods-panel'),q('.trade-checkout-panel')],['Mercadores','Mercadorias','Negociar'],1,true);
  q('#tradeItems').addEventListener('click',e=>{if(compact()&&e.target.closest('[data-item-id],.trade-item'))select(s,2)});
 }
 const commands=q('#battleCommands');
 if(commands)makeTabs(q('#battlePanel'),commands,[...commands.children],['Ações','Preparados','Magias']);
 const merchant=q('.trade-merchant-panel');
 if(merchant){const holder=doc.createElement('div');holder.className='zs-merchant-sections';const who=doc.createElement('div'),offers=doc.createElement('div');who.className='zs-merchant-who';offers.className='zs-merchant-offers';for(const child of [...merchant.children])(['tradeOrderPanel','tradeFactionPanel','tradeBuyerDirectory'].includes(child.id)?offers:who).append(child);holder.append(who,offers);merchant.append(holder);makeTabs(merchant,holder,[who,offers],['Mercador','Acordos']);}
 const lists=['#hubPanel .market-list','.zs-tools-body','.zs-inspector-body','#invGrid','#invEquipment','#invTabs','#craftList','#alchemyEffectList','#alchemyCreated','#tradeItems','#tradeMerchants','#tradeBuyerDirectory>div','#tradeFactionPanel>div','#tradeOrderPanel','.zs-merchant-who','.zs-merchant-offers','#battlePanel .battle-spells .battle-actions','#journalEntries','#journalTabs','#guideContent','#worldChronicleList','#hubBattleReceiptList','#battleTranscriptList'];
 // The compact inspector uses its own panel. Lists paginate based on actual height.
 function make(el){
  const bar=doc.createElement('nav');bar.className='zs-pager';bar.setAttribute('aria-label','Paginação');
  const prev=doc.createElement('button'),label=doc.createElement('span'),next=doc.createElement('button');
  prev.type=next.type='button';prev.textContent='◀ Anterior';next.textContent='Próxima ▶';label.setAttribute('aria-live','polite');bar.append(prev,label,next);el.after(bar);
  const s={el,bar,prev,label,next,page:0,pages:[],nodes:[],sig:''};states.set(el,s);el.classList.add('zs-page-root');
  prev.onclick=()=>{s.page=Math.max(0,s.page-1);paint(s)};
  next.onclick=()=>{s.page=Math.min(s.pages.length-1,s.page+1);paint(s)};
  return s;
 }
 function paint(s){
  const active=new Set(s.pages[s.page]||[]);
  s.nodes.forEach(n=>n.classList.toggle('zs-offpage',!active.has(n)));
  s.label.textContent=(s.page+1)+' / '+s.pages.length;s.prev.disabled=s.page===0;s.next.disabled=s.page>=s.pages.length-1;
  s.bar.hidden=s.pages.length<=1;s.el.scrollTop=s.el.scrollLeft=0;
 }
 const visible=el=>el&&el.getClientRects().length>0;
 function refresh(){
  if(refreshing)return;refreshing=true;
  try{
   tabs.forEach(paintTabs);
   // Flatten long recipe groups into category headings and original buttons.
   // render() recreates these nodes; no transaction or listener is replaced.
   for(const group of doc.querySelectorAll('#craftList details.craft-group')){
    const heading=doc.createElement('h4');heading.className='zs-recipe-heading';heading.textContent=group.querySelector('summary')?.textContent||'Receitas';
    group.replaceWith(heading,...[...group.children].filter(n=>n.tagName!=='SUMMARY'));
   }
   for(const s of states.values())if(!s.el.isConnected){s.bar.remove();states.delete(s.el)}
   for(const selector of lists){
    const el=q(selector);if(!visible(el)){const old=states.get(el);if(old)old.bar.hidden=true;continue;}
    const s=states.get(el)||make(el);
    const nodes=[...el.children].filter(n=>!n.hidden&&!n.classList.contains('hidden'));
    const sig=[el.clientWidth,el.clientHeight,...nodes.map(n=>n.textContent)].join('\u0001');
    const selected=nodes.find(n=>n.matches('.pad-selected,.is-selected')||n.contains(doc.activeElement));
    if(sig===s.sig&&nodes.length===s.nodes.length&&nodes.every((n,i)=>n===s.nodes[i])){
     s.bar.hidden=s.pages.length<=1;
     if(selected&&selected!==s.selected){const p=s.pages.findIndex(pg=>pg.includes(selected));if(p>=0){s.page=p;paint(s);}}s.selected=selected;continue;
    }
    const anchor=selected||s.pages[s.page]?.[0];s.nodes=nodes;s.selected=selected;
    s.bar.hidden=false;nodes.forEach(n=>n.classList.remove('zs-offpage'));
    const rows=[];
    for(const n of nodes){const b=n.getBoundingClientRect();if(!b.height)continue;const row=rows.at(-1);
     if(row&&Math.abs(row.top-b.top)<3){row.nodes.push(n);row.bottom=Math.max(row.bottom,b.bottom);}
     else rows.push({top:b.top,bottom:b.bottom,nodes:[n]});
    }
    const cap=Math.max(1,el.clientHeight-8);
    s.pages=groupRows(rows,cap);
    el.dataset.pageOversize=String(rows.some(r=>r.bottom-r.top>cap+1));
    const p=s.pages.findIndex(pg=>pg.includes(anchor));s.page=p>=0?p:Math.min(s.page,s.pages.length-1);
    paint(s);s.sig=[el.clientWidth,el.clientHeight,...nodes.map(n=>n.textContent)].join('\u0001');
   }
  }finally{refreshing=false;}
 }
 function reveal(node){
  for(const s of tabs){const i=s.panels.findIndex(p=>p.contains(node));if(i>=0&&(!s.compactOnly||compact())&&i!==s.index)select(s,i);}
  for(const s of states.values()){const i=s.pages.findIndex(p=>p.some(n=>n===node||n.contains(node)));if(i>=0&&i!==s.page){s.page=i;paint(s);}}
 }
 // Existing gamepad selection uses scrollIntoView. In this UI it means turn page.
 q('#showUrbanServices')?.addEventListener('click',()=>select(tabs[0],1));
 const native=win.HTMLElement.prototype.scrollIntoView;
 win.HTMLElement.prototype.scrollIntoView=function(...args){if(root.dataset.zeroScroll==='1'){reveal(this);return;}return native?.apply(this,args)};
 doc.addEventListener('focusin',e=>reveal(e.target));
 const observer=new win.MutationObserver(rs=>{
  for(const r of rs)if(r.type==='attributes'&&r.attributeName==='class'&&r.target.classList?.contains('pad-selected')&&r.target.closest('#hub:not([hidden])'))reveal(r.target);
  if(rs.some(r=>!(r.target.nodeType===1?r.target:r.target.parentElement)?.closest?.('.zs-pager,.zs-tabs')&&!(r.type==='attributes'&&r.attributeName==='class'&&r.target.classList.contains('zs-offpage'))))schedule();
 });
 observer.observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','hidden','open']});
 const resize=()=>{root.style.setProperty('--zs-height',Math.floor(win.visualViewport?.height||win.innerHeight)+'px');schedule()};
 win.addEventListener('resize',resize);win.visualViewport?.addEventListener('resize',resize);resize();
 return {refresh:schedule,reveal};
}
