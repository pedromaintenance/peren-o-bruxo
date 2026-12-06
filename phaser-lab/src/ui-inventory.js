import {relicLabel,cursed} from './relics.js';
// M1g-B — consulta de itens e uso contextual explícito de preparados na pré-alfa.
// Toda alteração passa pelo progress bridge; nunca sintetiza equipamento.
import {maxClassicHp,maxClassicMp,weaponStats,inventoryTotal,equipmentPreview,consumablePreview,magicActionPreview} from './progress.js';

import {SPELLS,spellDescription} from './magic.js';
import {processingOptions,fieldSummary,REFINEMENT_LEVEL,PURIFICATION_LEVEL,applyFieldPreparation} from './field-alchemy.js';
import {applyExplorationPreparation} from './prepared-use.js';
import {activeGear,bagGear} from './equipment-condition.js';
import {inscriptionLabel} from './enchantments.js';
import {materialLabel} from './materials.js';

export const INVENTORY_TABS=Object.freeze([
  {id:'all',label:'Todos',symbol:'▦'},
  {id:'equipment',label:'Equipamentos',symbol:'⚔'},
  {id:'consumable',label:'Consumíveis',symbol:'⚗'},
  {id:'ingredient',label:'Ingredientes',symbol:'❧'},
  {id:'quest',label:'Missão',symbol:'✉'},
  {id:'other',label:'Outros',symbol:'✧'},
  {id:'magic',label:'Grimório',symbol:'✦'}
]);
const EQUIPMENT=Object.freeze([
  {key:'weapon',label:'Arma',symbol:'⚔'},
  {key:'armor',label:'Armadura',symbol:'♜'},
  {key:'relic',label:'Relíquia',symbol:'✦'}
]);
const text=v=>String(v??'');
const fold=v=>text(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
export function inventoryCategory(item){
  if(!item)return 'other';
  const id=fold(item.id),cat=fold(item.categoria||item.tipo||''),name=fold(item.nome);
  if(/^(eq-|arma-|armadura-|relic-)/.test(id)||/(equip|arma|armadura|reliquia|escudo|acessorio)/.test(cat))return 'equipment';
  if(/^(mis-|quest-|qst-)/.test(id)||/(missao|quest|chave de missao)/.test(cat))return 'quest';
  if(/^(ing-|mat-)/.test(id)||/(ingrediente|materia|recurso|mineral|flora)/.test(cat))return 'ingredient';
  if(/^(ger-pocao|ger-rac|ger-comida|cons-)/.test(id)||/(consumo|consum|pocao|tonico|comida|alimento|mantimento)/.test(cat))return 'consumable';
  if(/pocao|elixir|tonico/.test(name))return 'consumable';
  return 'other';
}
export const itemSymbol=category=>({equipment:'⚔',consumable:'⚗',ingredient:'❧',quest:'✉',other:'✦'})[category]||'✦';
export function inventoryViewModel(state,catalogs,{category='all',query='',selectedId=null}={}){
  const equip=EQUIPMENT.map(slot=>{
    const id=state.equip?.[slot.key]||null,item=id?catalogs.itensById[id]:null;
    return {...slot,id,label:slot.label,name:item?.nome|| (id?'Item não localizado':'Vazio'),instance:activeGear(state,slot.key)};
  });
  const equipped=new Set(equip.map(s=>s.id).filter(Boolean));
  const items=Object.entries(state.bag||{}).filter(([,amount])=>Number.isSafeInteger(amount)&&amount>0).map(([id,amount])=>{
    const item=catalogs.itensById[id];
    if(!item)return null;
    const group=inventoryCategory(item);
    return {id,amount,category:group,name:item.nome||id,description:item.descricao||item.descricaoCurta||'Nenhuma descrição registrada no catálogo.',type:item.categoria||item.tipo||'Item',
      value:Number.isFinite(item.valor)?item.valor:null,level:Number.isFinite(item.nivel)?item.nivel:null,
      attack:Number.isFinite(item.ataque)?item.ataque:null,defense:Number.isFinite(item.defesa)?item.defesa:null,
      symbol:itemSymbol(group),equipped:equipped.has(id),zone:item.zona||null};
  }).filter(Boolean).sort((a,b)=>Number(b.equipped)-Number(a.equipped)||a.name.localeCompare(b.name,'pt-BR'));
  // As instâncias de bancada não ficam em bag[]; são itens reais de alchemy.preparations.
  // Rótulos públicos deliberadamente não revelam propriedades desconhecidas.
  const preparations=(state.alchemy?.preparations||[]).map((prep,i)=>({
    id:prep.id,amount:1,category:'consumable',name:prep.name||'Preparo alquímico '+(i+1),
    description:prep.advanced===1?prep.effects.map(e=>e.nome||e.id).join(' · '):'Frasco produzido por Peren. A aplicação depende de regras já disponíveis na pré-alfa.',
    type:prep.advanced===1?'Preparado · '+({pocao:'Poção',veneno:'Veneno',tonico:'Tônico',balsamo:'Bálsamo',elixir:'Elixir'}[prep.family]||prep.family):'Preparado da bancada',value:null,level:null,attack:null,defense:null,
    symbol:'⚗',equipped:false,zone:null,isPreparation:true
  }));
  items.push(...preparations);
  items.sort((a,b)=>Number(b.equipped)-Number(a.equipped)||a.name.localeCompare(b.name,'pt-BR'));
  const needle=fold(query.trim());
  const magicEntries=[{id:'study-arcana',name:'Estudar Arcanismo',description:'Estude os registros da cidade por 22 moedas.',type:'Estudo',symbol:'✎',amount:0,category:'magic',virtual:true},...SPELLS.map(s=>({id:s.id,name:s.name,description:spellDescription(s),type:state.learned.includes(s.id)?'Magia conhecida':'Magia por aprender',symbol:'✦',amount:0,category:'magic',virtual:true}))];
  const source=category==='magic'?magicEntries:items;
  const filtered=source.filter(item=>(category==='all'||item.category===category)&&(!needle||fold(item.name+' '+item.type+' '+item.id).includes(needle)));
  const current=filtered.find(item=>item.id===selectedId)||filtered[0]||null;
  const stats=weaponStats(state,catalogs),maxHp=maxClassicHp(state,catalogs),maxMp=maxClassicMp(state);
  return {
    items,filtered,selected:current,selectedId:current?.id||null,equip,
    character:{
      level:state.level,gold:state.gold,xp:state.exp,xpGoal:state.level*62,
      hp:state.hp,maxHp,mp:state.mp,maxMp,attack:stats.attack,defense:stats.defense,
      types:items.length,quantity:inventoryTotal(state)+preparations.length
    }
  };
}
const pct=(v,maximum)=>Math.min(100,Math.max(0,Math.round((v/Math.max(1,maximum))*100)));
const setText=(doc,id,value)=>{const el=doc.getElementById(id);if(el)el.textContent=text(value)};
function element(doc,tag,className,content){
  const el=doc.createElement(tag);if(className)el.className=className;if(content!==undefined)el.textContent=text(content);return el;
}

export function createInventoryScreen({document:doc,bridge,catalogs,onUsePreparation=null,canUsePreparation=()=>true,onItemAction=null,canItemAction=()=>true,inCity=()=>false,onOpen=()=>{},onClose=()=>{}}){
  const root=doc.getElementById('inventoryUI'),grid=doc.getElementById('invGrid'),tablist=doc.getElementById('invTabs');
  const queryInput=doc.getElementById('invSearch');
  if(!root||!grid||!tablist||!queryInput)throw Error('Estrutura do inventário M1g-B ausente.');
  let category='all',selectedId=null,lastFocus=null,model=null,lastItemAction=-Infinity;
  const useButton=doc.getElementById('invUsePreparation'),useStatus=doc.getElementById('invPrepFeedback');
  const itemButton=doc.getElementById('invItemAction');
  if(!itemButton)throw Error('Controle de item ausente.');
  if(!useButton||!useStatus)throw Error('Controles de preparados da pré-alfa ausentes.');
  const isOpen=()=>!root.hidden;
  const conditionPanel=element(doc,'p','inv-alchemy-conditions');conditionPanel.id='invAlchemyConditions';const processPanel=element(doc,'div','inv-alchemy-process');processPanel.id='invAlchemyProcess';useButton.after(conditionPanel,processPanel);
  const tabs=INVENTORY_TABS.map(tab=>{
    const button=element(doc,'button','inv-tab ui-button',tab.symbol+' '+tab.label);
    button.type='button';button.dataset.category=tab.id;button.setAttribute('role','tab');
    button.addEventListener('click',()=>setCategory(tab.id));
    tablist.append(button);return button;
  });
  function render({focusItem=false}={}){
    model=inventoryViewModel(bridge.state,catalogs,{category,query:queryInput.value,selectedId});
    selectedId=model.selectedId;
    const s=model.character;
    setText(doc,'invLevel','Nível '+s.level);
    setText(doc,'invGold',s.gold.toLocaleString('pt-BR'));
    setText(doc,'invXp',s.xp+' / '+s.xpGoal);
    setText(doc,'invHp',s.hp+' / '+s.maxHp);
    setText(doc,'invMp',s.mp+' / '+s.maxMp);
    setText(doc,'invAttack',s.attack);
    setText(doc,'invDefense',s.defense);
    setText(doc,'invCount',model.filtered.length+' tipos · '+model.filtered.reduce((n,i)=>n+i.amount,0)+' unidades');
    for(const [id,val,max] of [['invXpFill',s.xp,s.xpGoal],['invHpFill',s.hp,s.maxHp],['invMpFill',s.mp,s.maxMp]]){
      const fill=doc.getElementById(id);if(fill)fill.style.width=pct(val,max)+'%';
    }
    const slots=doc.getElementById('invEquipment');slots.replaceChildren();
    for(const slot of model.equip){
      const card=element(doc,'div','inv-equipped');
      const symbol=element(doc,'span','inv-equipped-symbol',slot.symbol);
      const content=element(doc,'div','inv-equipped-copy');
      content.append(element(doc,'small','',slot.label),element(doc,'strong','',slot.name));
      if(slot.instance)content.append(element(doc,'small','',slot.instance.id+' · Condição '+slot.instance.condition+'% · Qualidade '+slot.instance.quality+' · +'+slot.instance.upgrade+' · '+inscriptionLabel(slot.instance.inscription)+' · '+materialLabel(slot.instance.itemId)+(relicLabel(slot.instance)?' · '+relicLabel(slot.instance):'')));
      card.append(symbol,content);
      if(slot.id){
        const remove=element(doc,'button','ui-button inv-remove','Desequipar');
        remove.type='button';remove.dataset.unequipSlot=slot.key;
        remove.disabled=!onItemAction||!canItemAction()||slot.key==='relic'&&cursed(bridge.state);remove.setAttribute('aria-label','Desequipar '+slot.label);
        remove.addEventListener('click',()=>performItemAction({type:'unequip',slot:slot.key}));
        card.append(remove);
      }
      slots.append(card);
    }
    tabs.forEach((tab,i)=>{
      const active=INVENTORY_TABS[i].id===category;
      tab.setAttribute('aria-selected',String(active));
      tab.classList.toggle('is-active',active);
      tab.tabIndex=active?0:-1;
    });
    grid.replaceChildren();
    if(!model.filtered.length){
      grid.append(element(doc,'p','inv-empty','Nenhum item nesta categoria. Os filtros não alteram a mochila.'));
    }
    for(const item of model.filtered){
      const btn=element(doc,'button','inv-item');
      btn.type='button';btn.dataset.itemId=item.id;
      btn.classList.toggle('is-selected',item.id===selectedId);
      btn.setAttribute('aria-pressed',String(item.id===selectedId));
      btn.setAttribute('aria-label',item.name+', quantidade '+item.amount+(item.equipped?', equipado':''));
      btn.append(element(doc,'span','inv-item-icon',item.symbol),
        element(doc,'span','inv-item-label',item.name),
        element(doc,'span','inv-item-count',item.virtual?'':('×'+item.amount)));
      if(item.equipped)btn.append(element(doc,'span','inv-item-equipped','Equipado'));
      btn.addEventListener('click',()=>selectItem(item.id,true));
      grid.append(btn);
    }
    const selected=model.selected;
    setText(doc,'invSelectedName',selected?.name||'Nenhum item selecionado');
    setText(doc,'invSelectedCategory',selected?.type||'—');
    setText(doc,'invSelectedDescription',selected?.description||'Os itens disponíveis aparecerão aqui após coleta, compra ou criação.');
    setText(doc,'invSelectedAmount',selected?(selected.virtual?'':('Possui: '+selected.amount)):'Bolsa sem itens nesta categoria');
    setText(doc,'invSelectedValue',selected?.value!==null&&selected?.value!==undefined?'Valor base: '+selected.value+' ouro':'Valor não informado');
    setText(doc,'invSelectedAttributes',selected?[
      Number.isFinite(selected.attack)?'Ataque +'+selected.attack:null,
      Number.isFinite(selected.defense)?'Defesa +'+selected.defense:null,
      Number.isFinite(selected.level)?'Nível '+selected.level:null,
      selected.equipped?'Atualmente equipado':null
    ].filter(Boolean).join(' · ')||'Sem modificadores registrados':'');
    setText(doc,'invSelectedSymbol',selected?.symbol||'◇');
    useButton.hidden=!selected?.isPreparation;
    useButton.disabled=!selected?.isPreparation||!onUsePreparation||!canUsePreparation();
    const conditions=fieldSummary(bridge.state.alchemy?.field);conditionPanel.textContent=conditions.length?'Condições: '+conditions.join(' | '):'Sem condições alquímicas ativas.';
    processPanel.replaceChildren();
    const prep=bridge.state.alchemy?.preparations?.find(p=>p.id===selected?.id);
    if(['balsamo','elixir'].includes(prep?.family))useButton.hidden=true;
    if(prep&&!useButton.hidden){const reason=fieldReason(prep);useButton.disabled=useButton.disabled||!!reason;useButton.title=reason||'';if(reason)processPanel.append(element(doc,'p','alchemy-muted',reason));}
    if(prep?.family==='balsamo')for(const [slot,label] of [['weapon','Arma'],['armor','Armadura']]){
      if(!bridge.state.equip?.[slot]||!prep.effects.some(e=>e.id===(slot==='weapon'?'aumentar_forca':'aumentar_defesa')))continue;const b=element(doc,'button','ui-button','Aplicar em '+label);b.type='button';b.disabled=!canUsePreparation()||!!fieldReason(prep,slot);b.title=fieldReason(prep,slot);b.addEventListener('click',()=>useSelectedPreparation(slot));processPanel.append(b);
    }
    if(prep?.family==='elixir'){const b=element(doc,'button','ui-button','Beber elixir — permanente');b.type='button';b.disabled=!canUsePreparation()||!!fieldReason(prep);b.title=fieldReason(prep);b.addEventListener('click',()=>{if(doc.defaultView?.confirm('Confirmar alteração permanente experimental?'))useSelectedPreparation();});processPanel.append(b);}
    if(inCity())for(const option of processingOptions(prep)){const threshold=option.type==='purifyPreparation'?PURIFICATION_LEVEL:REFINEMENT_LEVEL;const b=element(doc,'button','ui-button',option.label+' · Alquimia '+threshold+' · 1 água purificada');b.type='button';b.disabled=!canItemAction();b.addEventListener('click',()=>performItemAction({...option,id:prep.id}));processPanel.append(b);}
    const copies=selected&&!selected.isPreparation?bagGear(bridge.state,selected.id):[];
    if(copies.length){for(const x of copies){const b=element(doc,'button','ui-button',x.id+' · '+x.condition+'% · Q'+x.quality+' · +'+x.upgrade+' · '+inscriptionLabel(x.inscription)+' · '+materialLabel(x.itemId)+(relicLabel(x)?' · '+relicLabel(x):''));b.type='button';b.disabled=!canItemAction();b.addEventListener('click',()=>performItemAction({type:'equip',id:selected.id,instanceId:x.id}));processPanel.append(b);}}
    const gear=selected&&!selected.isPreparation?equipmentPreview(bridge.state,catalogs,selected.id,copies[0]?.id):null;
    const consumable=selected&&!selected.isPreparation?consumablePreview(bridge.state,catalogs,selected.id):null;
    const magic=selected&&!selected.isPreparation?magicActionPreview(bridge.state,catalogs,selected.id,{inCity:inCity()}):null;
    const action=magic||gear||consumable;
    itemButton.hidden=!action;
    itemButton.disabled=!action?.allowed||!onItemAction||!canItemAction();
    itemButton.textContent=magic?({studyArcana:'ESTUDAR',learnSpell:'APRENDER',castField:'CONJURAR'}[magic.type]):gear?'EQUIPAR':consumable?.type==='eat'?'COMER':'USAR POÇÃO';
    const signed=v=>(v>=0?'+':'')+v;
    setText(doc,'invActionPreview',magic?magic.detail+(magic.reason?' · '+magic.reason:''):gear?('Troca: '+signed(gear.attack)+' ataque · '+signed(gear.defense)+' defesa · '+signed(gear.hp)+' PV máximo'+(gear.old?' · substitui '+catalogs.itensById[gear.old]?.nome:'')+(gear.reason?' · '+gear.reason:'')):consumable?('Recupera até '+consumable.hp+' PV · '+consumable.mp+' PM · '+Math.round(consumable.hunger)+' saciedade'+(consumable.reason?' · '+consumable.reason:'')):'');
    const active=grid.querySelector('.is-selected');
    active?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    if(focusItem)active?.focus({preventScroll:true});
  }
  function selectItem(id,focus=false){
    selectedId=id;useStatus.textContent='';render({focusItem:focus});
  }
  function fieldReason(prep,slot){const s=bridge.state;try{const hp=maxClassicHp(s,catalogs),mp=maxClassicMp(s),restore=prep.family==='pocao'&&prep.effects.every(e=>['restaurar_saude','restaurar_magia'].includes(e.id));if(prep.advanced===1&&!restore)applyFieldPreparation(s,prep,slot,hp,mp);else{const result=applyExplorationPreparation(s,prep.id,hp,mp);if(result.error)return result.error;}return '';}catch(e){return e.message||String(e);}}
  function useSelectedPreparation(slot){
    const item=model?.selected;
    if(!item?.isPreparation){useStatus.textContent='Selecione um preparo alquímico na mochila.';return false;}
    if(!canUsePreparation()){useStatus.textContent='Não é possível usar preparados durante uma batalha ou encontro.';return false;}
    try{
      const receipt=onUsePreparation(item.id,slot);
      render();
      useStatus.textContent=receipt.applied?'Preparo utilizado. O frasco saiu da mochila.':'Este preparo já foi utilizado.';
      return Boolean(receipt.applied);
    }catch(error){
      // A mensagem pública do executor não revela IDs dos efeitos do frasco.
      useStatus.textContent=String(error?.message||'Não foi possível utilizar este preparo.');
      render();
      return false;
    }
  }
  function performItemAction(command){
    if(!isOpen()||!canItemAction()||!onItemAction){useStatus.textContent='Ação indisponível neste momento.';return false;}
    if(performance.now()-lastItemAction<350)return false;
    try{
      const tx=onItemAction(command);
      if(tx.applied)lastItemAction=performance.now();
      render();
      useStatus.textContent=tx.applied?'Ação realizada. Progresso salvo.':'Nenhuma alteração.';
      return Boolean(tx.applied);
    }catch(error){render();useStatus.textContent=String(error?.message||error);return false;}
  }
  function focusEquipmentSlot(delta){
    const buttons=[...root.querySelectorAll('[data-unequip-slot]:not(:disabled)')];if(!buttons.length)return;
    const i=buttons.indexOf(doc.activeElement);
    buttons[(i<0?(delta>0?0:buttons.length-1):(i+delta+buttons.length)%buttons.length)].focus({preventScroll:true});
  }
  function useSelectedItem(){
    const focused=doc.activeElement;
    if(focused?.dataset?.unequipSlot)return performItemAction({type:'unequip',slot:focused.dataset.unequipSlot});
    const item=model?.selected;
    if(!item)return false;
    if(item.isPreparation){const p=bridge.state.alchemy?.preparations?.find(p=>p.id===item.id);if(p?.family==='balsamo'){const slot=p.effects[0]?.id==='aumentar_forca'?'weapon':'armor';if(!fieldReason(p,slot)&&doc.defaultView?.confirm('Aplicar bálsamo no equipamento compatível?'))return useSelectedPreparation(slot);return false;}if(p?.family==='elixir'){if(!fieldReason(p)&&doc.defaultView?.confirm('Confirmar alteração permanente experimental?'))return useSelectedPreparation();return false;}return useSelectedPreparation();}
    const gear=equipmentPreview(bridge.state,catalogs,item.id,bagGear(bridge.state,item.id)[0]?.id),consumable=consumablePreview(bridge.state,catalogs,item.id);
    const magic=magicActionPreview(bridge.state,catalogs,item.id,{inCity:inCity()});
    if(magic){if(magic.allowed)return performItemAction({type:magic.type,id:magic.id});useStatus.textContent=magic.reason;return false;}
    if(gear?.allowed)return performItemAction({type:'equip',id:item.id,instanceId:gear.instanceId});
    if(consumable?.allowed)return performItemAction({type:consumable.type,id:item.id});
    useStatus.textContent=gear?.reason||consumable?.reason||'Este item ainda não possui uma ação implementada.';
    return false;
  }
  // Controller uses X to cycle tabs and Y to act; A activates a focused
  // equipment-slot removal or the selected item. L/R selection uses grid.
  itemButton.addEventListener('click',useSelectedItem);
  useButton.addEventListener('click',()=>useSelectedPreparation());
  function setCategory(next){
    if(!INVENTORY_TABS.some(t=>t.id===next))return;
    category=next;selectedId=null;render();
  }
  function cycleTab(delta){
    const current=INVENTORY_TABS.findIndex(t=>t.id===category);
    setCategory(INVENTORY_TABS[(current+delta+INVENTORY_TABS.length)%INVENTORY_TABS.length].id);
  }
  function move(dx,dy=0){
    if(!isOpen())return;
    if(!model)render();
    if(!model.filtered.length)return;
    const columns=Math.max(1,Math.round(grid.clientWidth/118));
    const n=model.filtered.findIndex(i=>i.id===selectedId);
    const step=(dy*columns)+dx;
    const next=Math.max(0,Math.min(model.filtered.length-1,n+step));
    selectItem(model.filtered[next].id,true);
  }
  const close=()=>{
    if(!isOpen())return;
    root.hidden=true;
    onClose();
    lastFocus?.focus?.({preventScroll:true});
  };
  const open=()=>{
    if(isOpen())return;
    onOpen();
    lastFocus=doc.activeElement;
    root.hidden=false;queryInput.value='';category='all';selectedId=null;
    useStatus.textContent='';
    render();root.querySelector('#invClose')?.focus({preventScroll:true});
  };
  root.querySelector('#invClose').addEventListener('click',close);
  queryInput.addEventListener('input',()=>{selectedId=null;render()});
  root.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return;}
    if(event.key==='Tab'){
      const targets=Array.from(root.querySelectorAll('button:not(:disabled),input:not(:disabled)')).filter(el=>el.offsetParent!==null);
      const first=targets[0],last=targets[targets.length-1];
      if(event.shiftKey&&doc.activeElement===first){event.preventDefault();last?.focus()}
      else if(!event.shiftKey&&doc.activeElement===last){event.preventDefault();first?.focus()}
      return;
    }
    if(event.target===queryInput)return;
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'||event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();event.stopPropagation();
      if(event.target?.getAttribute('role')==='tab'){
        if(event.key==='ArrowLeft')cycleTab(-1);
        if(event.key==='ArrowRight')cycleTab(1);
      }else{
        move(Number(event.key==='ArrowRight')-Number(event.key==='ArrowLeft'),
          Number(event.key==='ArrowDown')-Number(event.key==='ArrowUp'));
      }
    }
  });
  // Single atlas frame is a real Peren sprite, never a flattened interactive mockup.
  const sprite=doc.getElementById('invSprite'),ctx=sprite?.getContext('2d');
  if(ctx){
    const atlas=new Image();
    atlas.onload=()=>{ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,48,64);ctx.drawImage(atlas,0,0,48,64,0,0,48,64)};
    atlas.src=({'m1h':'./art-m1h/characters/peren/peren-atlas.png','m1hb':'./art-m1hb/characters/peren/peren-atlas.png','m1hc':'./art-m1hc/characters/peren/peren-atlas.png','m1hd':'./art-m1hd/characters/peren/peren-atlas.png'})[new URLSearchParams(location.search).get('art')]||'./art/characters/peren/peren-atlas.png';
  }
  return {open,close,isOpen,move,cycleTab,render,useSelectedPreparation,useSelectedItem,focusEquipmentSlot,get view(){return model},get category(){return category}};
}
