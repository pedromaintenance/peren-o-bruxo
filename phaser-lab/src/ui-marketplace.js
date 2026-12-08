/**
 * Regional marketplace. Merchant identities come from cidades.json;
 * experimental individual stocks and demand come from economy.js.
 */
import {purchasePrice,salePrice,marketQuote} from './progress.js';
import {dailyOrder,matchingPreparations,relationInfo,orderReward} from './relations.js';
import {factionOffers,politicalSnapshot,factionName} from './factions.js';
import {refugeOffer,huntOffer,huntStatus} from './political-gameplay.js';
import {merchantStockIds,merchantAccepts,stockAvailable,demandAvailable,merchantDay,preparationValue,buyerDirectory} from './economy.js';
import {inventoryCategory,itemSymbol} from './ui-inventory.js';

// Existing M1d Portomonte trading list, kept byte-for-byte by item ID.
export const PORTOMONTE_SUPPLIES=Object.freeze([
 'ing-blue-mountain-flower','ing-red-mountain-flower','ing-mudcrab-chitin',
 'mat-agua-purificada','ger-pocao-restauradora','mat-couro-curtido',
 'mat-carvao-de-forja','ger-racoes-de-viagem'
]);
const fmt=n=>new Intl.NumberFormat('pt-BR').format(n);
const fold=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
const portrayals={
 'portomonte-sofia-do-porto-seguro':'./scenes/merchants/sofia.svg',
 'portomonte-jonathan-o-taberneiro':'./scenes/merchants/jonathan.svg',
 'portomonte-alina-das-conchas':'./scenes/merchants/alina.svg'
};
export function marketplaceViewModel(state,catalogs,{mode='buy',merchantId=null,query='',selectedId=null,quantity=1,limit=72,envelope=null}={}){
 const env=envelope||{character:state,worlds:{}};
 const city=catalogs.cidadesById[state.city];
 const merchants=city?.mercadores||[];
 const merchant=merchants.find(m=>m.id===merchantId)||merchants[0]||null;
 const cityStock=merchantStockIds(city,merchant,catalogs);
 const ids=mode==='buy'?cityStock:Object.keys(state.bag).filter(id=>state.bag[id]>0&&(merchantAccepts(merchant,catalogs.itensById[id])||cityStock.includes(id)));
 const equipped=new Set([state.equip?.weapon,state.equip?.armor,state.equip?.relic].filter(Boolean));
 const items=ids.map(id=>{
   const item=catalogs.itensById[id];if(!item)return null;
   const category=inventoryCategory(item),owned=state.bag[id]||0;
   return {id,name:item.nome||id,description:item.descricao||item.descricaoCurta||'Sem descrição registrada no catálogo.',
     type:item.categoria||item.tipo||'Item',icon:itemSymbol(category),category,
     owned,equipped:equipped.has(id),price:mode==='buy'?purchasePrice(state,item,city):salePrice(state,item,city),
     available:mode==='buy'?stockAvailable(env,merchant,item):demandAvailable(env,merchant,item),level:item.nivel??null,value:item.valor??null};
 }).filter(Boolean);
 if(mode==='sell'&&merchant?.perfil==='alquimia'){
  for(const prep of state.alchemy?.preparations||[]){
   try{
    items.push({id:prep.id,name:'Preparado · '+prep.effects.map(e=>e.nome||e.id).join(' + '),description:'Mistura de '+prep.ingredients.map(id=>catalogs.itensById[id]?.nome||id).join(' e ')+'. '+prep.effects.map(e=>e.nome||e.id).join(' · '),type:'Preparado alquímico',icon:'⚗',category:'consumable',owned:1,equipped:false,price:preparationValue(prep,catalogs,merchantDay(env,merchant.id).preparations),available:Math.max(0,8-merchantDay(env,merchant.id).preparations),isPreparation:true});
   }catch{/* unknown legacy instance is not listed for sale */}
  }
 }
 const needle=fold(query.trim());
 const filtered=items.filter(item=>!needle||fold(item.name+' '+item.type+' '+item.id).includes(needle))
  .sort((a,b)=>Number(a.equipped)-Number(b.equipped)||a.name.localeCompare(b.name,'pt-BR'));
 const selected=filtered.find(i=>i.id===selectedId)||filtered[0]||null;
 const validQuantity=Number.isSafeInteger(quantity)&&quantity>=1&&quantity<=99;
 const count=validQuantity?quantity:0;
 let quote=null,problem='';
 if(selected){
   if(!validQuantity)problem='Quantidade inválida: escolha de 1 a 99 unidades.';
   else if(mode==='sell'&&selected.equipped)problem='Item equipado: não pode ser vendido.';
   else if(mode==='sell'&&count>selected.owned)problem='Quantidade maior que a disponível na bolsa.';
   else{
     try{quote=marketQuote(env,catalogs,{type:selected.isPreparation?'sellPreparation':mode,id:selected.id,quantity:count,merchantId:merchant?.id});}
     catch(err){problem=err.message;}
   }
 }
 return {city:city?.nome||state.city,merchant,merchants,portrait:portrayals[merchant?.id]||'',
  mode,gold:state.gold,items:filtered.slice(0,Math.max(1,limit)),total:filtered.length,
  selected,selectedId:selected?.id||null,quantity:count,quote,problem,
  stockNotice:mode==='buy'?'Estoque individual · reposição a cada novo dia da Carcaça.':'O mercador compra itens de sua profissão. Demanda diária por raridade; alquimistas pagam menos a cada preparado vendido no dia.'};
}
const el=(doc,tag,cls,text)=>{const item=doc.createElement(tag);if(cls)item.className=cls;if(text!==undefined)item.textContent=String(text);return item;};
const put=(doc,id,text)=>{const node=doc.getElementById(id);if(node)node.textContent=String(text??'');};
export function createMarketplaceScreen({document:doc,bridge,catalogs,onChange=()=>{}}){
 const root=doc.getElementById('tradeUI'),list=doc.getElementById('tradeItems'),seller=doc.getElementById('tradeMerchants'),
       search=doc.getElementById('tradeSearch'),amount=doc.getElementById('tradeQuantity'),confirm=doc.getElementById('tradeConfirm'),
       more=doc.getElementById('tradeMore');
 if(!root||!list||!seller||!search||!amount||!confirm||!more)throw Error('Estrutura do comércio M1g-D incompleta.');
 let mode='buy',merchantId=null,selectedId=null,limit=72,busy=false,lastCommittedAt=-Infinity,lastCommittedSignature='',priorFocus=null,model=null;
 const isOpen=()=>!root.hidden;
 const orderPanel=el(doc,'section','trade-order-panel');orderPanel.id='tradeOrderPanel';seller.after(orderPanel);
 const politicsPanel=el(doc,'details','trade-order-panel');politicsPanel.id='tradeFactionPanel';const politicsSummary=el(doc,'summary','','Serviços políticos (opcionais)');const politicsContent=el(doc,'div','');politicsPanel.append(politicsSummary,politicsContent);orderPanel.after(politicsPanel);
 const buyers=el(doc,'details','trade-order-panel');buyers.id='tradeBuyerDirectory';const buyersTitle=el(doc,'summary','','Onde vender meu saque?');const buyersContent=el(doc,'div','');buyers.append(buyersTitle,buyersContent);politicsPanel.after(buyers);
 function render({focusItem=false}={}){
   model=marketplaceViewModel(bridge.state,catalogs,{mode,merchantId,query:search.value,
     selectedId,quantity:Number(amount.value),limit,envelope:bridge.read()});
   selectedId=model.selectedId;merchantId=model.merchant?.id||null;
   put(doc,'tradeCity',model.city);
   put(doc,'tradeGold',fmt(model.gold));
   put(doc,'tradeMerchantName',model.merchant?.nome||'Sem comerciante');
   put(doc,'tradeMerchantProfile',model.merchant?.perfil||'');
   put(doc,'tradeMerchantDescription',model.merchant?.descricao||'Nenhum comerciante cadastrado para esta cidade.');
   const portrait=doc.getElementById('tradePortrait');
   if(portrait){portrait.hidden=!model.portrait;if(model.portrait&&portrait.getAttribute('src')!==model.portrait)portrait.src=model.portrait;
     portrait.alt=model.merchant?'Retrato provisório de '+model.merchant.nome:'';}
   put(doc,'tradeStockNotice',model.stockNotice);
   orderPanel.replaceChildren();
   const env=bridge.read(),city=catalogs.cidadesById[bridge.state.city],merchant=model.merchant;
   buyers.hidden=mode!=='sell';
   if(mode==='sell'){
    buyersContent.replaceChildren();
    buyersContent.append(el(doc,'p','','Compradores por mercadoria · demanda de hoje, não garantida após viagem. Itens equipados não são vendidos.'));
    const equipped=new Set(Object.values(bridge.state.equip));
    const entries=Object.keys(bridge.state.bag).filter(id=>!equipped.has(id)&&catalogs.itensById[id]).map(id=>({id,rows:buyerDirectory(env,catalogs,id)})).filter(x=>!x.rows.some(r=>r.local&&r.available>0));
    buyersTitle.textContent='Onde vender meu saque? · '+entries.length+' tipos sem demanda local';
    for(const x of entries.slice(0,20)){
     const local=x.rows.filter(r=>r.local),remote=x.rows.filter(r=>!r.local),cities=[...new Set(remote.map(r=>r.cityName))];
     buyersContent.append(el(doc,'strong','',catalogs.itensById[x.id].nome+' · '+bridge.state.bag[x.id]+' un.'),el(doc,'p','',local.length?'Demanda local esgotada. Alternativas: '+(cities.join(', ')||'aguarde reposição'):cities.length?'Compradores em: '+cities.join(', '):'Nenhum comprador cadastrado.'));
    }
    if(entries.length>20)buyersContent.append(el(doc,'p','','Exibindo os 20 primeiros tipos.'));
    if(!entries.length)buyersContent.append(el(doc,'p','','Todos os itens não equipados possuem demanda local, ou a bolsa está vazia.'));
   }
   const rel=relationInfo(bridge.state,city,merchant),order=dailyOrder(env,catalogs,merchant?.id);
   const snapshot=politicalSnapshot(env);politicsContent.replaceChildren();
   politicsSummary.textContent='Serviços políticos (opcionais) · '+snapshot.seats.join(', ');
   if(snapshot.seatNote)politicsContent.append(el(doc,'p','',snapshot.seatNote));
   const serviceButton=(label,command,disabled=false)=>{
     const b=el(doc,'button','ui-button',label);b.type='button';b.disabled=busy||disabled;
     b.addEventListener('click',()=>{if(busy||!isOpen())return;busy=true;try{const tx=bridge.execute(command);put(doc,'tradeFeedback','Serviço concluído.');onChange(tx);}catch(err){put(doc,'tradeFeedback',err.message);}finally{busy=false;render();}});politicsContent.append(b);
   };
   const shelter=refugeOffer(env);
   if(shelter){politicsContent.append(el(doc,'p','','Refúgio: +15 PV e +20 descanso, 60 min, uma vez ao dia.'));serviceButton(shelter.used?'Refúgio utilizado hoje':'Descansar no refúgio',{type:'refuge',id:shelter.id},shelter.used);}
   const hunt=huntStatus(bridge.state,catalogs),candidate=huntOffer(env,catalogs);
   if(hunt){
    politicsContent.append(el(doc,'p','','Contrato ativo: '+catalogs.monstrosById[hunt.enemy].nome+' · '+hunt.region+' · '+(hunt.done?'Objetivo concluído':'Pendente')+' · '+hunt.gold+' moedas'));
    if(hunt.city===bridge.state.city){serviceButton('Receber recompensa',{type:'claimHunt',id:hunt.id},!hunt.done);serviceButton('Cancelar contrato',{type:'cancelHunt',id:hunt.id});}
   }else if(candidate){politicsContent.append(el(doc,'p','','Caça contratada: '+catalogs.monstrosById[candidate.enemy].nome+' · '+candidate.gold+' moedas após vitória e retorno.'));serviceButton('Aceitar contrato de caça',{type:'acceptHunt',id:candidate.id});}
   const offers=factionOffers(env,catalogs);
   if(!offers.length)politicsContent.append(el(doc,'p','','Nenhum serviço político disponível nesta cidade.'));
   for(const offer of offers){
    const item=catalogs.itensById[offer.itemId];
    politicsContent.append(el(doc,'strong','',offer.name),el(doc,'p','',offer.quantity+'× '+item.nome+' · '+offer.owned+' na bolsa · sem pagamento em ouro'));
    const consequence='+'+offer.gain+' '+offer.name+offer.losses.map(id=>' · −'+offer.loss+' '+factionName(id)).join('');
    politicsContent.append(el(doc,'p','',consequence));
    const deliver=el(doc,'button','ui-button',offer.completed?'Serviço realizado hoje':'Contribuir suprimentos');
    deliver.type='button';deliver.dataset.factionService=offer.id;deliver.disabled=busy||offer.completed||offer.owned<offer.quantity;
    deliver.addEventListener('click',()=>{if(busy||!isOpen())return;
     if(!doc.defaultView?.confirm('Confirmar serviço político? '+consequence+'; suprimentos serão consumidos.'))return;
     busy=true;try{const tx=bridge.execute({type:'fulfillFactionService',id:offer.id});put(doc,'tradeFeedback','Serviço político concluído.');onChange(tx);}catch(err){put(doc,'tradeFeedback',err.message);}finally{busy=false;render();}
    });politicsContent.append(deliver);
   }
   orderPanel.append(el(doc,'strong','','Reputação: '+rel.label+' · '+rel.personal+'/100 · Cidade '+rel.local+'/100'));
   if(rel.rareExtra)orderPanel.append(el(doc,'p','','Reserva especial: +'+rel.rareExtra+' unidade(s) de ingredientes raros/épicos.'));
   if(order){
    if(order.completed)orderPanel.append(el(doc,'p','','Encomenda entregue. Nova oferta amanhã.'));
    else{
     let selectedPrep=null;
     if(order.kind==='item'){
      const item=catalogs.itensById[order.itemId],owned=bridge.state.bag[item.id]||0;
      orderPanel.append(el(doc,'p','','Encomenda: '+order.quantity+'× '+item.nome+' · '+owned+' na bolsa · '+Math.min(order.base,purchasePrice(bridge.state,item,city)*order.quantity)+' moedas'));
     }else{
      const choices=matchingPreparations(bridge.state,order);
      orderPanel.append(el(doc,'p','','Encomenda alquímica: '+order.family+' não impuro'));
      if(choices.length){
       selectedPrep=choices[0];const sel=el(doc,'select','ui-select');sel.id='tradeOrderPreparation';
       for(const p of choices){const opt=el(doc,'option','',(p.name||p.id)+' · '+orderReward(order,p,catalogs)+' moedas');opt.value=p.id;sel.append(opt);}
       sel.addEventListener('change',()=>{selectedPrep=choices.find(p=>p.id===sel.value);});orderPanel.append(sel);
      }
     }
     const deliver=el(doc,'button','ui-button','Entregar encomenda · +'+order.trust+' reputação');deliver.type='button';deliver.id='tradeOrderDeliver';
     deliver.disabled=busy||(order.kind==='item'?(bridge.state.bag[order.itemId]||0)<order.quantity:!selectedPrep);
     deliver.addEventListener('click',()=>{if(busy||!isOpen())return;busy=true;try{const tx=bridge.execute({type:'fulfillOrder',id:order.id,merchantId:order.merchantId,preparationId:selectedPrep?.id});put(doc,'tradeFeedback','Encomenda entregue · '+tx.result.gold+' moedas.');onChange(tx);}catch(err){put(doc,'tradeFeedback',err.message);}finally{busy=false;render();}});
     orderPanel.append(deliver);
    }
   }
   for(const tab of root.querySelectorAll('[data-trade-mode]')){
     const active=tab.dataset.tradeMode===mode;
     tab.setAttribute('aria-pressed',String(active));tab.classList.toggle('is-active',active);
   }
   seller.replaceChildren();
   for(const merchant of model.merchants){
     const button=el(doc,'button','ui-button trade-merchant',merchant.nome);
     button.type='button';button.dataset.merchantId=merchant.id;
     button.setAttribute('aria-pressed',String(merchant.id===merchantId));
     if(merchant.id===merchantId)button.classList.add('is-active');
     button.addEventListener('click',()=>{merchantId=merchant.id;selectedId=null;amount.value='1';search.value='';render();});
     seller.append(button);
   }
   list.replaceChildren();
   for(const item of model.items){
     const button=el(doc,'button','trade-item');
     button.type='button';button.dataset.itemId=item.id;
     button.setAttribute('aria-pressed',String(item.id===selectedId));
     if(item.id===selectedId)button.classList.add('is-selected');
     button.append(el(doc,'span','trade-item-symbol',item.icon));
     const desc=el(doc,'span','trade-item-copy');
     desc.append(el(doc,'strong','',item.name),el(doc,'small','',item.type+' · na bolsa: '+item.owned+' · '+(mode==='buy'?'estoque: ':'demanda: ')+item.available));
     button.append(desc,el(doc,'span','trade-item-cost',(mode==='buy'?'◈ ':'+◈ ')+fmt(item.price)));
     if(item.equipped&&mode==='sell')button.append(el(doc,'small','trade-equipped','Equipado'));
     button.addEventListener('click',()=>{selectedId=item.id;amount.value='1';render({focusItem:true});});
     list.append(button);
   }
   if(!model.total)list.append(el(doc,'p','trade-empty','Nenhum item disponível neste filtro.'));
   put(doc,'tradeCount',model.total+' itens');
   more.hidden=limit>=model.total;
   put(doc,'tradeMore','Ver mais itens ('+model.items.length+' / '+model.total+')');
   const item=model.selected;
   put(doc,'tradeDetailName',item?.name||'Selecione um item');
   put(doc,'tradeDetailIcon',item?.icon||'◇');
   put(doc,'tradeDetailType',item?.type||'—');
   put(doc,'tradeDetailDescription',item?.description||'Selecione um item para conferir descrição e preço.');
   put(doc,'tradeOwned',item?'Possui: '+item.owned:'');
   put(doc,'tradeUnitPrice',item?'Preço unitário: '+fmt(item.price)+' ouro':'');
   put(doc,'tradeTotal',model.quote?'Total: '+fmt(model.quote.gold)+' ouro':'Total indisponível');
   put(doc,'tradeReason',model.problem||(item?'Preço calculado pelas regras do comércio do Peren.':'Sem item selecionado.'));
   const reason=doc.getElementById('tradeReason');
   if(reason)reason.dataset.ready=String(Boolean(model.quote));
   confirm.disabled=!model.quote||busy;
   confirm.textContent=busy?'Negociando…':model.quote?
     (mode==='buy'?'Comprar ':'Vender ')+model.quantity+' × '+item.name:
     'Negociação indisponível';
   amount.max=String(Math.max(1,Math.min(99,item?.available??1,mode==='sell'?(item?.owned||1):99)));
   amount.min='1';
   const active=list.querySelector('.is-selected');
   active?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
   if(focusItem)active?.focus({preventScroll:true});
   return model;
 }
 function setMode(newMode){
   if(!['buy','sell'].includes(newMode)||newMode===mode)return;
   mode=newMode;selectedId=null;amount.value='1';search.value='';limit=72;
   put(doc,'tradeFeedback','Escolha um item e confirme a quantidade.');
   doc.getElementById('tradeFeedback').dataset.state='';
   render();
 }
 function moveMerchant(delta){
   if(!isOpen()||!model?.merchants.length)return;
   const i=model.merchants.findIndex(m=>m.id===merchantId),n=model.merchants.length;
   merchantId=model.merchants[(i+delta+n)%n].id;selectedId=null;amount.value='1';search.value='';render();
 }
 function adjustQuantity(delta){
   if(!isOpen())return;
   const max=Math.max(1,Math.min(99,model?.selected?.available??1,mode==='sell'?(model?.selected?.owned||1):99));
   amount.value=String(Math.max(1,Math.min(max,Number(amount.value||1)+delta)));
   render();
 }
 function move(delta){
   if(!isOpen()||!model?.items.length)return;
   const current=model.items.findIndex(item=>item.id===selectedId);
   const next=Math.max(0,Math.min(model.items.length-1,current+delta));
   selectedId=model.items[next].id;amount.value='1';render({focusItem:true});
 }
 function transact(){
   const signature=merchantId+':'+mode+':'+selectedId+':'+amount.value;
   // Suppress only the *same* double-tap, never a distinct buy→sell operation.
   if(busy||!isOpen()||(performance.now()-lastCommittedAt<450&&signature===lastCommittedSignature))return false;
   // Recalculate against the current bridge state; never trust cached prices.
   const fresh=marketplaceViewModel(bridge.state,catalogs,{mode,merchantId,query:search.value,selectedId,quantity:Number(amount.value),limit,envelope:bridge.read()});
   if(!fresh.selected||!fresh.quote||fresh.selected.id!==selectedId){render();return false;}
   busy=true;confirm.disabled=true;
   try{
     const result=bridge.execute({type:fresh.selected.isPreparation?'sellPreparation':mode,id:selectedId,quantity:fresh.quantity,merchantId:fresh.merchant.id});
     lastCommittedAt=performance.now();lastCommittedSignature=signature;
     put(doc,'tradeFeedback',(mode==='buy'?'Comprado: ':'Vendido: ')+fresh.quantity+' × '+fresh.selected.name+
       ' · '+fmt(result.result.gold)+' moedas. Progresso salvo.');
     doc.getElementById('tradeFeedback').dataset.state='success';
     onChange(result);
     return true;
   }catch(error){
     put(doc,'tradeFeedback','Negociação recusada: '+(error?.message||error));
     doc.getElementById('tradeFeedback').dataset.state='error';
     return false;
   }finally{busy=false;render();}
 }
 function close(){
   if(!isOpen())return;
   root.hidden=true;priorFocus?.focus?.({preventScroll:true});
 }
 function open(initialMode='buy',initialMerchant=null){
   priorFocus=doc.activeElement;root.hidden=false;
   mode=initialMode==='sell'?'sell':'buy';merchantId=initialMerchant;selectedId=null;search.value='';amount.value='1';limit=72;
   put(doc,'tradeFeedback','Selecione um item para negociar.');
   doc.getElementById('tradeFeedback').dataset.state='';
   render();doc.getElementById('tradeClose').focus({preventScroll:true});
 }
 doc.getElementById('tradeClose').addEventListener('click',close);
 confirm.addEventListener('click',transact);
 search.addEventListener('input',()=>{selectedId=null;limit=72;render()});
 // Keep the quote current while typing. Do not rerender on blur/change:
 // replacing button text during a pointerdown→pointerup click can cancel it
 // on mobile Chromium and make a valid trade appear to do nothing.
 amount.addEventListener('input',()=>render());
 more.addEventListener('click',()=>{limit+=72;render()});
 for(const tab of root.querySelectorAll('[data-trade-mode]'))tab.addEventListener('click',()=>setMode(tab.dataset.tradeMode));
 root.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return;}
   if(event.key==='Tab'){
     const focusable=[...root.querySelectorAll('button:not(:disabled),input:not(:disabled)')].filter(node=>node.offsetParent!==null);
     if(!focusable.length)return;
     if(event.shiftKey&&doc.activeElement===focusable[0]){event.preventDefault();focusable.at(-1).focus();}
     else if(!event.shiftKey&&doc.activeElement===focusable.at(-1)){event.preventDefault();focusable[0].focus();}
     return;
   }
   if(event.target===search||event.target===amount)return;
   if(event.key==='ArrowUp'||event.key==='ArrowDown'){
     event.preventDefault();event.stopPropagation();move(event.key==='ArrowDown'?1:-1);
   }
   if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
     event.preventDefault();event.stopPropagation();adjustQuantity(event.key==='ArrowRight'?1:-1);
   }
 });
 return {open,close,render,isOpen,transact,move,moveMerchant,adjustQuantity,setMode,
   get mode(){return mode},get view(){return model}};
}
