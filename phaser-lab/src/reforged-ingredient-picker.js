// C64: visual picker is a view of canonical selector options, never an alchemy engine.
export function ingredientCards(selects,index,options,knowledge={},data={},query=''){
 const other=new Set(selects.filter((_,i)=>i!==index).map(s=>s.value).filter(Boolean));
 const normal=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 return options.filter(o=>!other.has(o.id)&&normal(o.name).includes(normal(query))).map(o=>{
  const known=new Set(knowledge[o.id]||[]);
  const tags=(data[o.id]?.atributos||[]).filter(a=>known.has(a.id)).map(a=>a.nome||a.id);
  const symbol=/flor|petala|pétala/i.test(o.name)?'✿':/asa|pena/i.test(o.name)?'羽':/fungo|cogumelo/i.test(o.name)?'♠':/pedra|minério|cristal/i.test(o.name)?'◇':'❧';
  return {id:o.id,name:o.name,count:o.count,tags,symbol};
 });
}
export function createIngredientPicker({doc,selects,getOptions,getKnowledge,data}){
 const root=doc.getElementById('craftUI'),shell=root.querySelector('.craft-shell');
 const make=(tag,cls,label)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(label!==undefined)e.textContent=label;return e;};
 const names=['Ingrediente I','Ingrediente II','Ingrediente III · opcional','Ingrediente IV · opcional'];
 const slots=selects.map((select,i)=>{
  const label=select.parentElement,button=make('button','rf-ingredient-slot');
  button.type='button';button.id='rfIngredientSlot'+(i+1);label.hidden=true;label.after(button);
  button.addEventListener('click',()=>open(i));return button;
 });
 const modal=make('section','rf-ingredient-overlay');modal.id='rfIngredientPicker';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','rfPickerTitle');
 const panel=make('div','rf-ingredient-panel'),head=make('header','rf-picker-head'),title=make('h3','','Bolsa de reagentes');title.id='rfPickerTitle';
 const close=make('button','ui-button','← Voltar');close.type='button';close.id='rfPickerClose';head.append(title,close);
 const search=make('input','ui-field');search.type='search';search.placeholder='Buscar ingrediente';search.setAttribute('aria-label','Buscar ingrediente');
 const list=make('div','rf-ingredient-grid');list.id='rfIngredientGrid';
 const foot=make('footer','rf-picker-foot'),prev=make('button','ui-button','◀'),next=make('button','ui-button','▶'),count=make('span','',''),remove=make('button','ui-button','Esvaziar encaixe');
 for(const b of [prev,next,remove])b.type='button';prev.setAttribute('aria-label','Página anterior');next.setAttribute('aria-label','Próxima página');count.setAttribute('aria-live','polite');foot.append(prev,count,next,remove);
 panel.append(head,search,list,foot);modal.append(panel);root.append(modal);
 let active=0,page=0;
 function sync(){
  slots.forEach((b,i)=>{
   const select=selects[i],o=getOptions(i).find(x=>x.id===select.value);
   const card=o?ingredientCards(selects,i,[o],getKnowledge(),data)[0]:null;
   b.replaceChildren(make('span','rf-slot-glyph',card?.symbol||'+'));
   const copy=make('span','rf-slot-copy');copy.append(make('small','',names[i]),make('strong','',o?.name||'Escolher reagente'));b.append(copy);
   b.dataset.filled=String(Boolean(o));b.setAttribute('aria-label',names[i]+': '+(o?.name||'vazio'));
  });
 }
 function paint(){
  const cards=ingredientCards(selects,active,getOptions(active),getKnowledge(),data,search.value);
  const perPage=doc.defaultView.innerHeight<=520?4:doc.defaultView.innerWidth<600?4:8;
  const pages=Math.max(1,Math.ceil(cards.length/perPage));page=Math.min(page,pages-1);
  list.replaceChildren();
  for(const c of cards.slice(page*perPage,(page+1)*perPage)){
   const b=make('button','rf-reagent-card');b.type='button';b.dataset.ingredientId=c.id;
   b.setAttribute('aria-pressed',String(selects[active].value===c.id));
   const copy=make('span','rf-reagent-copy');copy.append(make('strong','',c.name),make('small','',c.tags.length?c.tags.join(' · '):'Propriedades ocultas'));
   b.append(make('span','rf-reagent-glyph',c.symbol),copy,make('span','rf-reagent-count','×'+c.count));
   b.onclick=()=>choose(c.id);list.append(b);
  }
  if(!cards.length)list.append(make('p','rf-empty','Nenhum reagente disponível para este encaixe.'));
  count.textContent=(page+1)+' / '+pages+' · '+cards.length+' reagentes';prev.disabled=page===0;next.disabled=page>=pages-1;remove.disabled=!selects[active].value;
 }
 function dismiss(){if(modal.hidden)return;modal.hidden=true;shell.inert=false;slots[active].focus({preventScroll:true});}
 function choose(id){const select=selects[active];select.value=id;dismiss();select.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}));sync();}
 function open(i){active=i;page=0;search.value='';title.textContent='Bolsa de reagentes · '+names[i];modal.hidden=false;shell.inert=true;paint();close.focus({preventScroll:true});}
 close.onclick=dismiss;remove.onclick=()=>choose('');prev.onclick=()=>{page--;paint();};next.onclick=()=>{page++;paint();};
 search.addEventListener('input',()=>{page=0;paint();});
 doc.defaultView.addEventListener('resize',()=>{if(!modal.hidden)paint();});
 modal.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dismiss();}
  if(e.key==='Tab'){const controls=[...modal.querySelectorAll('button:not(:disabled),input')];const at=controls.indexOf(doc.activeElement);e.preventDefault();controls[(at+(e.shiftKey?-1:1)+controls.length)%controls.length]?.focus();}
 });
 return {sync,dismiss,modal};
}
