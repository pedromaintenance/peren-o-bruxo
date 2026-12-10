import {professionalOffers,professionalStatus,professionalReward,professionalPoliticsText} from './professional-orders.js';
import {researchOffers} from './research.js';
import {dungeonForRegion,dungeonForSeed,dungeonStatus} from './dungeons.js';
import {curseQuote} from './relics.js';
import {borderQuote} from './political-gameplay.js';
import {urbanOffers} from './urban-services.js';
import {gearServiceQuote} from './equipment-condition.js';
import {arcaneOffers} from './enchantments.js';
import {maxClassicHp,maxClassicMp} from './progress.js';
import Phaser from 'phaser';
import {REFORGED} from './reforged-art.js';
import {initReforgedZeroScroll} from './reforged-zero-scroll.js';
import {createReforgedMenuNavigation} from './reforged-menu-navigation.js';
import '../reforged-zero-scroll.css';
import './reforged-menu-skin.css';
import './reforged-combat.css';
import './portomonte.css';
import '../c63-services.css';
import './reforged-alchemy-c64.css';
import {PortomonteScene} from './portomonte-scene.js';
import {TOWN_SPAWN} from './portomonte-map.js';
import {townResidents} from './portomonte-residents.js';
import {roomFor} from './portomonte-interiors.js';
import {townLife,townOpening} from './portomonte-life.js';
import {civicNotices} from './portomonte-civic.js';
import {initCombatReforged} from './reforged-combat-hud.js';
import { ExplorationScene } from './exploration.js';
import {REGIONS,REGION_BY_ID,regionFromSeed,expeditionSeed} from './regions.js';
import {ecologySummary,resourceAction} from './ecology.js';
import {erisianDate,WORLD_HISTORY,INITIAL_HISTORY} from './carcaca-time.js';
import {survivalSummary} from './survival.js';
import {lightForClock,regionEpochState,worldChronicleSnapshot,historicalNotice} from './world-epoch.js';
import {XboxPadTracker} from './gamepad.js';
import {BattleScene} from './battle-scene.js';
import {SPELLS,defaultProfile} from './combat.js';
import {buildCatalogs,createProgressBridge,inventoryTotal,purchasePrice,salePrice,craftable,skillLevel,PHASER_KEY,CLASSIC_KEY,validatePhaserBackup,progressStorageKey} from './progress.js';
import {hubViewModel,applyHubViewModel} from './ui-hub.js';
import {createInventoryScreen} from './ui-inventory.js';
import {createWorkshopScreen} from './ui-workshop.js';
import {createMarketplaceScreen} from './ui-marketplace.js';
import {REGIONAL_BESTIARY,REGION_FAUNA} from './bestiary.js';
import {provisionalPortrait} from './bestiary-art.js';
import {expeditionViewModel,battleViewModel,battleOutcomeViewModel,battleReceiptViewModel,fillGauge,actionDetails} from './ui-adventure.js';
import {M1HF_PREVIEW} from './progress.js';
import {createDiagnosticLog,buildDiagnosticReport} from './diagnostics.js';
import {showPreviewSaveRecovery} from './save-recovery.js';
import {createJournalScreen} from './ui-journal.js';
import {createGuideScreen} from './ui-guide.js';
import {fieldAwareness} from './field-awareness.js';
import {encounterReadout} from './encounter-readout.js';
import {battleImpact} from './battle-impact.js';
import {commandConsequences} from './command-consequences.js';
import {createBattleTranscript} from './battle-transcript.js';
import {retreatGraceReadout} from './retreat-grace.js';
// Canonical catalog from the classic Peren repository, packaged with Vite for offline execution.
async function bootstrap(){
const data={};
for(const name of ['itens','receitas','magias','monstros','cidades','curadoria_ingredientes']){
  const response=await fetch(`./data/${name}.json`);
  if(!response.ok)throw Error('Não foi possível carregar o catálogo '+name);
  data[name]=await response.json();
}
const catalogs=buildCatalogs(data);
const regionalPilot=new URLSearchParams(location.search).get('difficulty')==='calibrated'?'calibrated':false;
const activeSaveKey=progressStorageKey(regionalPilot,REFORGED);
if(REFORGED){document.documentElement.classList.add('reforged');document.title='Peren Reforged · Alpha 1 C64';}
let bridge;
try{bridge=createProgressBridge(localStorage,catalogs,{verifyBattles:true,regionalPilot,reforged:REFORGED})}
catch(error){
 // Recover only the active supported Phaser key, with explicit consent.
 // The Phaser renderer has not started yet.
 showPreviewSaveRecovery({document,storage:localStorage,key:activeSaveKey,catalogs,error,validate:validatePhaserBackup});
 return;
}
// Experimental visual flag only. Existing game and save remain unchanged by default.
const difficultyLink=document.getElementById('difficultyPlaytest');
if(difficultyLink){
 const next=new URL(location.href);next.searchParams.delete('seed');
 if(regionalPilot)next.searchParams.delete('difficulty');else next.searchParams.set('difficulty','calibrated');
 difficultyLink.href=next.href;
 difficultyLink.textContent=regionalPilot?'Dificuldade calibrada experimental · voltar ao modo original':'Dificuldade original · experimentar curva calibrada';
 document.getElementById('difficultyNotice').textContent=regionalPilot?'PLAYTEST · save experimental separado.':'Modo original · seu progresso permanece separado do playtest.';
}
const chosenArt=new URLSearchParams(location.search).get('art');
if(['m1h','m1hb','m1hc','m1hd'].includes(chosenArt)){
  const dir=({'m1h':'art-m1h','m1hb':'art-m1hb','m1hc':'art-m1hc','m1hd':'art-m1hd'})[chosenArt];
  for(const img of document.querySelectorAll('img[src*="art/characters/peren/portrait"]'))
    img.src=img.getAttribute('src').replace('./art/characters/peren/','./'+dir+'/characters/peren/');
}
let inventoryPausedExploration=false;
const inventory=createInventoryScreen({
 document,bridge,catalogs,
 onOpen:()=>{
  if(app.scene.isActive('ExplorationScene')){
   app.scene.pause('ExplorationScene');
   inventoryPausedExploration=true;
  }
 },
 onClose:()=>{
  if(!inventoryPausedExploration)return;
  inventoryPausedExploration=false;
  if($('hub').hidden&&$('encounterModal').hidden&&$('battleUI').hidden&&$('deathOverlay').hidden&&$('worldEventOverlay').hidden)
   app.scene.resume('ExplorationScene');
 },
 canUsePreparation:()=>!app.registry.get('battleState')&&$('battleUI').hidden&&$('encounterModal').hidden,
 canItemAction:()=>!app.registry.get('battleState')&&$('battleUI').hidden&&$('encounterModal').hidden&&$('deathOverlay').hidden&&$('worldEventOverlay').hidden,
 inCity:()=>!$('hub').hidden,
 onItemAction:command=>{
  if(! $('battleUI').hidden||! $('encounterModal').hidden||! $('deathOverlay').hidden||! $('worldEventOverlay').hidden||app.registry.get('battleState'))throw Error('Ação indisponível neste momento.');
  const tx=bridge.execute({...command,context:['studyArcana','learnSpell','castField','refinePreparation','purifyPreparation'].includes(command.type)&&!$('hub').hidden?'city':'exploration'});
  if(tx.applied){
   app.registry.set('combatProfile',bridge.combatProfile());
   app.registry.set('status','Inventário atualizado.');
   renderHub();updateHud();
  }
  return tx;
 },
 onUsePreparation:(id,slot)=>{
  // A UI não executa comandos: o controlador continua responsável pelo bridge.
  const tx=bridge.execute({type:'usePreparation',id,slot,context:'exploration'});
  if(tx.applied){
   app.registry.set('combatProfile',bridge.combatProfile());
   app.registry.set('status','Peren usou um preparado alquímico.');
   renderHub();updateHud();
  }
  return tx;
 }
});


// M1a isolated sandbox. Does not read or overwrite Peren's classic save.
const $=id=>document.getElementById(id);
const journal=createJournalScreen({document,bridge,catalogs});
if(journal){
 $('showJournal').hidden=false;
 $('showJournal').addEventListener('click',()=>journal.open());
}
const guide=createGuideScreen({document,experimentalPreview:M1HF_PREVIEW});
$('showGuide').hidden=false;
const app=new Phaser.Game({type:Phaser.AUTO,parent:'phaser',backgroundColor:'#101b1b',
  scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.CENTER_BOTH,width:390,height:844},
  render:{pixelArt:true,antialias:false},input:{gamepad:true},physics:{default:'arcade',arcade:{debug:false}},
  scene:REFORGED?[ExplorationScene,BattleScene,PortomonteScene]:[ExplorationScene,BattleScene]});
window.__perenLab=app;

/** Bug reports are opt-in, local-only and only exposed in the isolated M1h-F build. */
const diagnosticLog=createDiagnosticLog();
if(M1HF_PREVIEW){
 const note=(type,message)=>diagnosticLog.record(type,message);
 window.addEventListener('error',e=>note('javascript',e.message));
 window.addEventListener('unhandledrejection',e=>note('promise',e.reason?.message||String(e.reason)));
 app.events.on('peren-battle-error',message=>note('battle-error',message));
 app.events.on('peren-progress-error',message=>note('save-error',message));
 app.events.on('peren-battle-end',event=>note('battle-ended',event.result));
 app.events.on('peren-encounter',event=>note('encounter',event.type));
 const buildReport=()=>{
  let explorer,combat;
  try{explorer=app.scene.getScene('ExplorationScene')}catch{}
  try{combat=app.scene.getScene('BattleScene')}catch{}
  return buildDiagnosticReport({
   version:import.meta.env.VITE_PEREN_BUILD_SHA||'m1hf-dev',
   generatedAt:new Date().toISOString(),pathname:location.pathname,
   viewport:{width:innerWidth,height:innerHeight},online:navigator.onLine,
   save:bridge.read(),battle:app.registry.get('battleState'),
   scene:{
    explorationActive:!!explorer?.scene.isActive(),
    explorationPaused:!!explorer?.scene.isPaused(),
    battleActive:!!combat?.scene.isActive()
   },
   events:diagnosticLog.snapshot()
  });
 };
 window.__perenDiagnostics={report:buildReport};
 const say=(message)=>{
  for(const id of ['m1hfDiagStatus','m1hfDiagBattleStatus']){
   const el=document.getElementById(id);if(el)el.textContent=message;
  }
 };
 const copy=async()=>{
  try{
   await navigator.clipboard.writeText(JSON.stringify(buildReport(),null,2));
   say('Diagnóstico copiado. Cole na conversa ou no relato do bug.');
  }catch(error){
   note('diagnostic',error.message);
   say('Não foi possível copiar; use Baixar diagnóstico no menu da cidade.');
  }
 };
 const save=()=>{
  try{
   const payload=JSON.stringify(buildReport(),null,2);
   const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
   const a=document.createElement('a');a.href=url;a.download='peren-m1hf-diagnostico.json';
   document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1500);
   say('Relatório salvo no aparelho. Ele não foi enviado para nenhum servidor.');
  }catch(error){note('diagnostic',error.message);say('Erro ao salvar diagnóstico: '+error.message);}
 };
 for(const id of ['m1hfDiagCopy','m1hfDiagCopyBattle']){
  document.getElementById(id)?.addEventListener('click',copy);
 }
 document.getElementById('m1hfDiagSave')?.addEventListener('click',save);
}

const workshop=createWorkshopScreen({document,bridge,catalogs,onChange:()=>{
  app.registry.set('combatProfile',bridge.combatProfile());renderHub();
}});
const marketplace=createMarketplaceScreen({document,bridge,catalogs,onChange:()=>{
  app.registry.set('combatProfile',bridge.combatProfile());renderHub();
}});
const seed=String(new URLSearchParams(location.search).get('seed')||bridge.read().worlds.activeSeed||'murin-001').slice(0,60);
app.registry.set('seed',seed);
app.registry.set('progressBridge',bridge);
const regionSelect=$('regionSelect');
regionSelect.replaceChildren(...REGIONS.map(region=>{
 const option=document.createElement('option');option.value=region.id;
 option.textContent=`${region.name} · perigo ${region.danger}`;return option;
}));
regionSelect.value=regionFromSeed(seed).id;
const clandestine=document.createElement('button');clandestine.type='button';clandestine.id='travelClandestine';clandestine.className='ui-button';clandestine.textContent='Viajar por rota clandestina (+60 min)';$('travelRegion').after(clandestine);
const dungeonButton=document.createElement('button');dungeonButton.type='button';dungeonButton.id='travelDungeon';dungeonButton.className='ui-button';$('travelRegion').after(dungeonButton);
function regionHint(){
 const region=REGION_BY_ID[regionSelect.value];
 const era=region?regionEpochState(region.id,bridge.clock,bridge.historicalFlags):null;
 const quote=region?borderQuote(bridge.state,region):null;let alternate=false;try{if(region)alternate=borderQuote(bridge.state,region,'clandestine').minutes>0;}catch{}clandestine.hidden=!alternate;
 $('regionSummary').textContent=region?`${region.subtitle} · Assentamento: ${catalogs.cidadesById[region.city]?.nome||region.city} · nível de ameaça ${region.danger}${era?.invaded?' · ⚠ INVASÃO DEMONÍACA APÓS 983 EC':''} · Recursos: ${ecologySummary(region.id)}${bridge.routeInfo(region.id)?' · Rota conhecida':''}`:'Região desconhecida';
 const d=dungeonForRegion(region?.id);dungeonButton.disabled=!d;dungeonButton.textContent=d?'Explorar '+d.name:'Sem masmorra cadastrada';if(d){const status=dungeonStatus(bridge.read(),d);$('regionSummary').textContent+=' · '+(status.looted?'Depósito recuperado':status.won?'Guardião derrotado':'Masmorra inédita ou em exploração');}
 if(quote?.inspection)$('regionSummary').textContent+=' · Fiscalização: '+quote.gold+' moedas / +'+quote.minutes+' min.';
}
regionSelect.addEventListener('change',regionHint);regionHint();
 clandestine.addEventListener('click',()=>{try{enterRegion(regionSelect.value,false,'clandestine')}catch(err){notifyProgressError(err)}});
app.registry.set('combatProfile',bridge.combatProfile());
let last='';
let acknowledgedHistory=new Set(bridge.historicalEvents),historicalQueue=[],historicalVisible=false;
let historicalPausedExploration=false;
function historicalNext(){
 if(historicalVisible||!historicalQueue.length||!bridge.state.survival.alive)return;
 const notice=historicalNotice(historicalQueue.shift());
 if(!notice){historicalNext();return;}
 historicalVisible=true;
 if(app.scene.isActive('ExplorationScene')){
   app.scene.pause('ExplorationScene');historicalPausedExploration=true;
 }
 $('worldEventYear').textContent=notice.year+' EC';
 $('worldEventTitle').textContent=notice.title;
 $('worldEventDescription').textContent=notice.description;
 $('worldEventOverlay').hidden=false;
 $('worldEventAcknowledge').focus();
}
function scanWorldHistory(){
 for(const id of bridge.historicalEvents){
  if(acknowledgedHistory.has(id))continue;
  acknowledgedHistory.add(id);historicalQueue.push(id);
 }
 historicalNext();
}
function resetWorldHistoryNotices(){
 acknowledgedHistory=new Set(bridge.historicalEvents);
 historicalQueue=[];historicalVisible=false;historicalPausedExploration=false;
 $('worldEventOverlay').hidden=true;
}
$('worldEventAcknowledge').addEventListener('click',()=>{
 $('worldEventOverlay').hidden=true;historicalVisible=false;
 if(historicalQueue.length){historicalNext();return;}
 if(historicalPausedExploration&&$('hub').hidden&&$('battleUI').hidden&&
    $('encounterModal').hidden&&$('deathOverlay').hidden&&!inventory.isOpen())
  app.scene.resume('ExplorationScene');
 historicalPausedExploration=false;
});
function updateNeeds(){
 const bio=survivalSummary(bridge.state.survival),clock=erisianDate(bridge.clock);
 for(const [id,value] of [['hudHunger',Math.round(bio.hunger)+'%'],['hudRest',Math.round(bio.rest)+'%']])$(id).textContent=value;
 for(const [id,value] of [['hudHungerFill',bio.hunger],['hudRestFill',bio.rest]])$(id).style.width=value+'%';
 $('hudDay').textContent=clock.label;
 const light=lightForClock(bridge.clock),era=regionEpochState(regionFromSeed(app.registry.get('seed')).id,bridge.clock,bridge.historicalFlags);
 $('worldPhaseNotice').dataset.epoch=era.atmosphere;
 $('worldPhaseNotice').textContent=`${light.label} · ${clock.time} · ${era.subtitle||'Céu da Carcaça'}`;
 scanWorldHistory();
 $('fieldEatBtn').disabled=!bio.alive||bio.hunger>=100||(bridge.state.bag['ger-racoes-de-viagem']||0)<=0;
 const dead=$('deathOverlay');dead.hidden=bio.alive;
 if(!bio.alive){
  $('deathMessage').textContent='Peren morreu de '+(bridge.state.survival.causeOfDeath||'causas desconhecidas')+'. Esta forma era mortal. Somente uma restauração explícita de backup pode reiniciar esta jornada nesta pré-alfa.';
  app.scene.pause('ExplorationScene');$('controls').inert=true;
 }
}
function updateHud(){
  const bag=app.registry.get('collected')||{};
  const total=Object.values(bag).reduce((a,b)=>a+b,0);
  const region=regionFromSeed(app.registry.get('seed'));
  const msg=app.registry.get('status')||`Explore ${region.name} e procure recursos.`;
  const signature=total+msg+':'+region.id;
  if(last!==signature){last=signature;$('inventory-count').textContent=total;$('feedback').textContent=msg;
    $('collected').textContent=Object.entries(bag).map(([id,n])=>`${catalogs.itensById[id]?.nome||id}: ${n}`).join(' · ')||'Nenhum ingrediente coletado';
    $('hudRegion').textContent=region.name.toUpperCase();}
  const ui=expeditionViewModel(bridge.state,catalogs,{
    collected:bag,weather:app.registry.get('weather'),threat:app.registry.get('threat'),
    status:msg,atExit:app.registry.get('atExit'),location:region.name});
  const sig=[ui.hp,ui.maxHp,ui.mp,ui.maxMp,ui.gold,ui.level,ui.day].join(':');
   updateNeeds();
  if($('status').dataset.profileSig!==sig){
    $('status').dataset.profileSig=sig;
    $('hudHp').textContent=ui.hp+' / '+ui.maxHp;
    $('hudMp').textContent=ui.mp+' / '+ui.maxMp;
    $('hudLevel').textContent='Nível '+ui.level;
    $('hudGold').textContent=ui.gold.toLocaleString('pt-BR');
    // O dia oficial é formatado a partir do relógio erisiano, em updateNeeds().
    fillGauge(document,'hudHpFill',ui.hp,ui.maxHp);
    fillGauge(document,'hudMpFill',ui.mp,ui.maxMp);
  }
  if(M1HF_PREVIEW){
    const hint=$('harvestProximity'),button=$('gatherBtn');
    const node=app.registry.get('harvestCue');
    const signature=node?`${node.nodeId}:${node.name}:${node.count}`:'';
    if(hint.dataset.signature!==signature){
      hint.dataset.signature=signature;
      hint.hidden=!node;
      const world=app.scene.getScene('ExplorationScene')?.world,source=world?.nodes.find(n=>n.id===node?.nodeId),action=source?resourceAction(source,world):null;
      hint.textContent=node?`${action?.icon||'❧'} ${action?.label||'Colher'}: ${node.name} · ${node.count}× · ${action?.minutes||12} min`:'';
      button.textContent=action?`${action.icon} ${action.label.toUpperCase()}`:'❧ COLETAR';
      button.dataset.ready=node?'true':'false';
      button.setAttribute('aria-label',node?`Colher ${node.name}, ${node.count} unidades`:'Colher ingrediente');
      button.title=node?`${node.name} ao alcance — E / Espaço / toque / Xbox A ou X`:'Aproxime-se de um recurso para colher';
    }
  }
  $('returnBtn').hidden=!ui.canReturn;
  $('returnBtn').textContent='↩ '+(catalogs.cidadesById[bridge.state.city]?.nome||'CIDADE').toUpperCase();
  $('weather').textContent='Tempo: '+(app.registry.get('weather')||'sereno');
  $('threat').textContent=app.registry.get('threat')||'Patrulhas distantes';
  if(M1HF_PREVIEW){
    const sneak=app.registry.get('sneakState')||{active:false,touch:false};
    const button=$('sneakBtn'),hint=$('sneakNotice');
    button.hidden=false;button.setAttribute('aria-pressed',String(Boolean(sneak.touch)));
    button.textContent=sneak.touch?'◈ DISCRETO ✓':'◈ DISCRETO';
    hint.hidden=!sneak.active;
    hint.textContent=sneak.active?'PASSOS SILENCIOSOS · Menor alcance de detecção; movimento mais lento.':'';
  }
  if(M1HF_PREVIEW){
    const grace=retreatGraceReadout(app.registry.get('retreatGrace'));
    const hint=$('retreatGraceNotice');
    const signature=grace?String(grace.seconds):'';
    if(hint.dataset.seconds!==signature){
      hint.dataset.seconds=signature;
      hint.hidden=!grace;
      hint.textContent=grace?'⌁ '+grace.title+' · '+grace.detail:'';
    }
  }
  if(M1HF_PREVIEW){
    const mark=$('trailOrientation'),cue=app.registry.get('trailCue');
    const next=cue?`${cue.phase}:${cue.label}:${cue.hint}`:'';
    if(mark.dataset.signature!==next){
      mark.dataset.signature=next;mark.hidden=!cue;
      mark.dataset.phase=cue?.phase||'';
      mark.textContent=cue?`⌁ ${cue.label} · ${cue.hint}`:'';
    }
  }
  // M1h-F.8: awareness is a read-only view of the SAME cover/sprint/weather
  // and detected/investigating flags already produced by the enemy AI.
  if(M1HF_PREVIEW){
    const box=$('fieldAwareness'),cue=fieldAwareness(app.registry.get('fieldSignals'));
    box.hidden=false;
    const next=cue.state+':'+cue.title+':'+cue.detail;
    if(box.dataset.signature!==next){
      box.dataset.signature=next;box.dataset.state=cue.state;
      $('fieldAwarenessTitle').textContent=cue.title;
      $('fieldAwarenessDetail').textContent=cue.detail;
    }
  }
  if(!$('bagPanel').hidden)$('bagContents').textContent=inventoryText();
}
app.events.on('step',updateHud);
app.events.on('peren-progress-change',updateHud);
app.events.on('peren-world-clock',()=>{updateHud();regionHint()});
// Touch joystick lives in DOM so camera zoom and map scrolling never crop it.
const pad=$('joystick'),knob=$('joystick-knob');
function joyScene(){return app.scene.getScene('ExplorationScene')}
function moveJoy(event){
  const scene=joyScene();if(!scene?.joy)return;
  const rect=pad.getBoundingClientRect();
  const dx=event.clientX-(rect.x+rect.width/2),dy=event.clientY-(rect.y+rect.height/2);
  const len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,len/42);
  scene.joy.x=dx/len*scale;scene.joy.y=dy/len*scale;
  scene.joy.active=true;
  knob.style.transform=`translate(${scene.joy.x*36}px,${scene.joy.y*36}px)`;
}
function releaseJoy(event){
  const scene=joyScene();if(scene?.joy){scene.joy.x=0;scene.joy.y=0;scene.joy.active=false;}
  knob.style.transform='translate(0px,0px)';
  try{if(pad.hasPointerCapture(event.pointerId))pad.releasePointerCapture(event.pointerId)}catch{}
}
pad.addEventListener('pointerdown',event=>{event.preventDefault();pad.setPointerCapture(event.pointerId);moveJoy(event)});
pad.addEventListener('pointermove',event=>{if(pad.hasPointerCapture(event.pointerId)){event.preventDefault();moveJoy(event)}});
for(const name of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(name,releaseJoy);
$('gatherBtn').addEventListener('click',()=>app.scene.getScene('ExplorationScene')?.command('gather'));
function eatRation(){
 try{bridge.execute({type:'eat'});app.registry.set('combatProfile',bridge.combatProfile());app.registry.set('status','Peren comeu uma ração de viagem.');renderHub();updateHud()}
 catch(err){notifyProgressError(err)}
}
$('fieldEatBtn').addEventListener('click',eatRation);
$('eatBtn').addEventListener('click',eatRation);
$('sneakBtn').addEventListener('click',()=>app.scene.getScene('ExplorationScene')?.command('sneak'));
$('sprintBtn').addEventListener('pointerdown',()=>app.scene.getScene('ExplorationScene')?.command('sprint'));
for(const evt of ['pointerup','pointercancel','pointerleave'])$('sprintBtn').addEventListener(evt,()=>app.scene.getScene('ExplorationScene')?.command('walk'));
function hub(show){$('hub').hidden=!show;$('controls').hidden=show;if(show){app.scene.pause('ExplorationScene');$('hubStatus').textContent='PRÉ-ALFA · mapas procedurais e progresso isolado do Peren clássico.';renderHub();}else if($('worldEventOverlay').hidden)app.scene.resume('ExplorationScene')}
$('returnBtn').addEventListener('click',()=>hub(true));
$('goForest').addEventListener('click',()=>hub(false));
let regionNonce=0;
function enterRegion(regionId,renew=false,travelMode='regular'){
 const candidate=expeditionSeed(regionId,`${Date.now().toString(36)}-${(regionNonce++).toString(36)}`);
 const q=borderQuote(bridge.state,REGION_BY_ID[regionId],travelMode);
 if(q.inspection&&!window.confirm('Fiscalização da Corte: '+q.gold+' moedas e '+q.minutes+' minutos adicionais. Continuar?'))return;
 const tx=bridge.execute({type:'selectRegion',regionId,seed:candidate,renew,travelMode});
 const nextSeed=tx.result.seed;
 if(bridge.state.survival.alive===false){renderHub();updateHud();return;}
 app.registry.set('seed',nextSeed);app.registry.set('atExit',false);
 app.registry.set('combatProfile',bridge.combatProfile());
 regionSelect.value=regionId;regionHint();last='';hubTab='intro';
 app.registry.set('regionTransitionInProgress',true);
 app.scene.stop('ExplorationScene');app.scene.start('ExplorationScene');
 renderHub();hub(false);updateHud();
}
dungeonButton.addEventListener('click',()=>{try{const d=dungeonForRegion(regionSelect.value);if(!d)return;const q=borderQuote(bridge.state,REGION_BY_ID[d.regionId]);if(q.inspection&&!window.confirm('Fiscalização: '+q.gold+' moedas / +'+q.minutes+' min. Continuar?'))return;const tx=bridge.execute({type:'selectDungeon',regionId:d.regionId});if(!bridge.state.survival.alive){updateHud();return;}app.registry.set('seed',tx.result.seed);app.registry.set('atExit',false);app.registry.set('combatProfile',bridge.combatProfile());app.registry.set('regionTransitionInProgress',true);app.scene.stop('ExplorationScene');app.scene.start('ExplorationScene');hubTab='intro';renderHub();hub(false);updateHud();}catch(err){notifyProgressError(err)}});
$('travelRegion').addEventListener('click',()=>{try{enterRegion(regionSelect.value)}catch(err){notifyProgressError(err)}});
$('resetForest').addEventListener('click',()=>{try{enterRegion(regionFromSeed(app.registry.get('seed')).id,true)}catch(err){notifyProgressError(err)}});
// M1b encounter preview: no battle calculation and no mutation of classic saves.
const beastLore={
 'mob-galho-infectado':'Galhos profanados se movem quando a mata percebe intrusos. A cobertura densa reduz sua percepção.',
 'mob-fungo-violeta':'Esporos púrpuras denunciam sua presença. Prefere vagar em terrenos úmidos e entre raízes.',
 'mob-ettercap':'Caçador aracnídeo da mata. Enxerga mais longe que os outros e persegue corredores descuidados.'
};
let encounterFocus=null;
app.events.on('peren-encounter',info=>{
 encounterFocus=document.activeElement;
 $('encounterModal').hidden=false;
 $('controls').inert=true;
 $('encounterRegion').textContent=regionFromSeed(app.registry.get('seed')).name+' · Contato hostil';
 $('beastName').textContent=info.name;
 const monsterArt=chosenArt==='m1hf'?'./art-m1hf/monsters/':chosenArt==='m1he'?'./art-m1he/monsters/':'./art/monsters/';
 $('beastPortrait').src=provisionalPortrait(app.textures,info.type)||`${monsterArt}${info.type}/portrait.png`;
 $('beastPortrait').alt=`Retrato de ${info.name}`;
 const bestiary=REGIONAL_BESTIARY[info.type];
 $('beastDescription').textContent=beastLore[info.type]||(bestiary?`PV ${bestiary.hp} · Ataque ${bestiary.attack} · Defesa ${bestiary.defense}. ${bestiary.special}: ataque anunciado. Arte provisória.`:'Uma ameaça se aproxima.');
 $('encounterHint').textContent='Contato hostil: coleta, bolsa e movimento estão suspensos. Enfrente a criatura ou recue para continuar.';
 if(M1HF_PREVIEW){
  const assessment=encounterReadout(info,bridge.combatProfile());
  const panel=$('encounterAssessment');
  panel.hidden=false;panel.dataset.state=assessment.state;
  $('encounterBehavior').textContent=assessment.behavior;
  $('encounterTactic').textContent=assessment.tactic;
  $('encounterReadiness').textContent=assessment.vitality;
  $('encounterSupplies').textContent=assessment.supplies;
 }
 $('beastClassification').textContent=({'mob-galho-infectado':'Vegetação corrompida','mob-fungo-violeta':'Fungo da mata','mob-ettercap':'Predador aracnídeo'}[info.type]||bestiary?.category||'Criatura da Carcaça');
 $('observeBeast').focus({preventScroll:true});
});
function retreatBeast(){const s=joyScene();if(s?.retreatEncounter()){
 $('encounterModal').hidden=true;$('controls').inert=false;
 (encounterFocus?.isConnected&&!encounterFocus.closest('[hidden]')?encounterFocus:$('gatherBtn')).focus?.({preventScroll:true});
}}
$('retreatBeast').addEventListener('click',retreatBeast);
$('encounterModal').addEventListener('keydown',event=>{
 if(event.key==='Escape'){event.preventDefault();event.stopPropagation();retreatBeast();return;}
 if(event.key!=='Tab')return;
 const buttons=[$('observeBeast'),$('retreatBeast')];
 const index=buttons.indexOf(document.activeElement);
 if(event.shiftKey&&index===0){event.preventDefault();buttons[1].focus();}
 else if(!event.shiftKey&&index===1){event.preventDefault();buttons[0].focus();}
});
$('observeBeast').addEventListener('click',()=>{
  const scene=joyScene();if(!scene?.fightEncounter())return;
  $('encounterModal').hidden=true;$('controls').hidden=true;$('battleUI').hidden=false;
  selectedBattleIndex=0;syncBattleButtons();
  battleOptions[0]?.focus({preventScroll:true});
});
// Standalone hub shown first. Real Peren HTML hub remains untouched in main.
$('hub').hidden=false;$('controls').hidden=true;
// Expedition pause is applied inside the scene after assets have loaded.


// A standard Xbox controller drives *both* paused HTML menus and the Phaser scene.
// Poll from the game clock: scene.update() stops when the city hub pauses exploration.
// Browsers generally reveal a new controller only after the user presses a button.
const xbox=new XboxPadTracker();
let lastPadLabel='', hubChoice=0, forestVisited=false,urbanChoice=0;
let townWalking=false,townPosition={...TOWN_SPAWN};
let reforgedMenus=null,reforgedCombat=null;
const hubButtons=[$('goForest'),$('travelRegion'),dungeonButton,$('showCraft'),$('showShop'),$('openBagHub'),$('showJournal'),$('showGuide'),$('endDayBtn'),$('showUrbanServices'),$('eatBtn'),$('showInventory'),$('resetForest'),$('difficultyPlaytest')].filter(button=>button&&!button.hidden);
function selectHubChoice(index){
  hubChoice=Math.max(0,Math.min(hubButtons.length-1,index));
  hubButtons.forEach((button,i)=>button.classList.toggle('pad-selected',i===hubChoice));
}
selectHubChoice(0);
function toggleBag(show){
  $('bagPanel').hidden=!show;
  if(show){$('bagContents').textContent=inventoryText();}
}
$('openBagHub').addEventListener('click',()=>inventory.open());
$('fieldInventoryBtn').addEventListener('click',()=>{
 if($('battleUI').hidden&&$('encounterModal').hidden&&$('hub').hidden)inventory.open();
});
const originalHub=hub;
// Wrap the existing hub transition so pause, controller selection and bag agree.
hub=function(show){originalHub(show);if(show){toggleBag(false);selectHubChoice(0);}else forestVisited=true;};
function initTown(){
 const cityTitle=document.querySelector('.m1g-city-title');
 const entry=document.createElement('button');entry.id='openPortomonte';entry.className='ui-button';entry.type='button';entry.textContent='Explorar cidade';
 cityTitle.append(entry);
 const overlay=document.createElement('section');overlay.id='portomonteHUD';overlay.hidden=true;
 overlay.setAttribute('aria-label','Exploração de Portomonte');
 overlay.innerHTML='<header class="ui-panel"><strong id="townLocation">PORTOMONTE</strong><small id="townLocationDetail">Costa Sul · Refúgio dos viajantes</small><button id="townMenu" class="ui-button" type="button">Menu</button><output id="townClock"></output><button id="townWait" class="ui-button" type="button" title="O tempo passa: fome, descanso e efeitos ativos são atualizados.">Aguardar 30 min</button></header><div class="town-help ui-panel"><span id="townHint" role="status" aria-live="polite">Caminhe até uma entrada iluminada.</span><button id="townInteract" class="ui-button ui-button--primary" type="button" disabled>Interagir</button><button id="townEnter" class="ui-button" type="button" hidden>Entrar</button><small>WASD / setas · E/A interagir · R/Y entrar · T/RB aguardar · Toque para caminhar</small></div>';
 document.body.append(overlay);
 const dialog=document.createElement('section');dialog.id='townDialogue';dialog.hidden=true;
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','townDialogueName');
 dialog.innerHTML='<article class="ui-panel"><header><span class="ui-kicker">Portomonte · Conversa</span><h2 id="townDialogueName"></h2></header><p id="townDialogueText" aria-live="polite"></p><div id="townDialogueTopics"></div><div class="town-dialogue-actions"><button id="townTrade" class="ui-button ui-button--primary" type="button">Negociar</button><button id="townGoodbye" class="ui-button" type="button">Despedir-se</button></div></article>';
 document.body.append(dialog);
 let speaker=null,room=null,roomPosition=null,nearDoor=null,waiting=false,boardOpen=false,boardIndex=0,boardChanged=false,boardBusy=false;
 const opening=site=>townOpening(site?.id,bridge.clock);
 const closedText=site=>site.name+' · Fechado · abre às '+opening(site).nextOpen;
 function closeDialogue(restoreFocus=true){
  const refresh=boardChanged;boardOpen=false;boardChanged=false;dialog.hidden=true;speaker=null;overlay.inert=false;
  $('townTrade').hidden=false;$('townTrade').disabled=false;$('townTrade').textContent='Negociar';$('townGoodbye').textContent='Despedir-se';
  const town=app.scene.getScene('PortomonteScene');if(town){town.talking=false;town.padMove={x:0,y:0};town.pressed?.clear();}
  if(restoreFocus&&townWalking){if(refresh&&bridge.state.survival.alive&&$('worldEventOverlay').hidden)startTown();$('townInteract').focus({preventScroll:true});}
 }
 function renderBoard(message=''){
  const cards=civicNotices(bridge.read(),catalogs);if(!cards.length){closeDialogue();return;}
  boardIndex=(boardIndex+cards.length)%cards.length;const card=cards[boardIndex];
  $('townDialogueName').textContent='Mural · '+card.title;
  $('townDialogueText').textContent=[card.status,card.description,card.detail,card.consequence,message].filter(Boolean).join('\n');
  $('townDialogueText').style.whiteSpace='pre-line';
  const topics=$('townDialogueTopics');topics.replaceChildren();
  for(const [label,delta] of [['← Anterior',-1],['Próximo →',1]]){const b=document.createElement('button');b.type='button';b.className='ui-button';b.textContent=label;b.onclick=()=>{boardIndex+=delta;renderBoard();};topics.append(b);}
  const count=document.createElement('small');count.className='town-board-count';count.textContent=(boardIndex+1)+' / '+cards.length;topics.append(count);
  const action=$('townTrade');action.hidden=!card.action;action.disabled=!card.allowed||boardBusy;action.textContent=card.action==='deliver'?'Entregar encomenda':card.action==='market'?'Selecionar preparado':'Consultar contratos';
  $('townGoodbye').textContent='Fechar mural';
  dialog.querySelector('button:not([hidden]):not(:disabled)')?.focus({preventScroll:true});
 }
 function openBoard(){
  const town=app.scene.getScene('PortomonteScene');if(!townWalking||!town?.scene.isActive()||!dialog.hidden||room)return;
  boardOpen=true;boardIndex=0;boardChanged=false;town.talking=true;town.path=[];town.padMove={x:0,y:0};town.pressed?.clear();overlay.inert=true;dialog.hidden=false;renderBoard();
 }
 function boardAction(){
  if(!boardOpen||boardBusy||!townWalking||!bridge.state.survival.alive||!$('worldEventOverlay').hidden)return;
  const card=civicNotices(bridge.read(),catalogs)[boardIndex];if(!card?.allowed)return;
  if(card.action==='services'){closeDialogue(false);leave(true);$('showUrbanServices').click();return;}
  if(card.action==='market'){closeDialogue(false);leave(true);hubTab='shop';renderHub();marketplace.open('buy',card.merchantId);return;}
  if(card.action!=='deliver')return;
  boardBusy=true;$('townTrade').disabled=true;
  try{
   const tx=bridge.execute(card.command);if(tx.applied){boardChanged=true;app.registry.set('combatProfile',bridge.combatProfile());app.events.emit('peren-world-clock',{clock:tx.next.worlds.clock,alive:tx.next.character.survival.alive});}
   updateHud();
   if(bridge.state.survival.alive&&$('worldEventOverlay').hidden){boardBusy=false;renderBoard('Recebido: '+tx.result.gold+' moedas.');}
  }catch(err){boardBusy=false;renderBoard('Entrega recusada: '+err.message);}
  finally{boardBusy=false;}
 }
 function talk(npc){
  const town=app.scene.getScene('PortomonteScene');if(!townWalking||!town?.scene.isActive()||!dialog.hidden)return;
  speaker=npc;town.talking=true;town.path=[];town.padMove={x:0,y:0};town.pressed?.clear();overlay.inert=true;
  $('townDialogueName').textContent=npc.name;$('townDialogueText').style.whiteSpace='';$('townDialogueText').textContent=npc.description;
  $('townDialogueTopics').replaceChildren(...npc.topics.map(topic=>{
   const b=document.createElement('button');b.type='button';b.className='ui-button';b.textContent=topic.label;
   b.addEventListener('click',()=>$('townDialogueText').textContent=topic.text);return b;
  }));
  dialog.hidden=false;dialog.querySelector('button')?.focus({preventScroll:true});
 }
 $('townGoodbye').addEventListener('click',()=>closeDialogue());
 $('townTrade').addEventListener('click',()=>{
  if(boardOpen){boardAction();return;}
  const id=speaker?.id;if(!id||!townWalking)return;
  closeDialogue(false);leave(true);hubTab='shop';renderHub();marketplace.open('buy',id);
 });
 function dialogueInput(key){
  if(dialog.hidden)return false;
  if(key.b||key.menu){closeDialogue();return true;}
  const buttons=[...dialog.querySelectorAll('button:not(:disabled):not([hidden])')];
  const i=buttons.indexOf(document.activeElement);
  if(key.up||key.left||key.down||key.right){const delta=key.up||key.left?-1:1;buttons[(i<0?0:(i+delta+buttons.length)%buttons.length)].focus({preventScroll:true});}
  else if(key.a&&i>=0)buttons[i].click();
  return true;
 }
 function leave(toHub){
  if(!dialog.hidden)closeDialogue(false);
  entry.textContent=room?'Voltar ao interior':'Explorar cidade';
  townWalking=false;overlay.hidden=true;app.scene.stop('PortomonteScene');
  hub(toHub);
 }
 function activate(site){
  if(!townWalking||!bridge.state.survival.alive||!$('worldEventOverlay').hidden)return;
  if(site.action==='board'){openBoard();return;}
  if(site.action==='talk'){talk(site.npc);return;}
  if(site.action==='expedition'){room=null;roomPosition=null;leave(false);return;}
  if(site.action==='exit-room'){room=null;roomPosition=null;startTown();return;}
  if(site.action==='room-service'){
   const service=room?.site;if(!service)return;
   if(!opening(service).open){$('townHint').textContent=closedText(service);return;}
   if(service.action==='shop'){const npc=townResidents(catalogs.cidadesById[bridge.state.city]).find(n=>n.id===service.merchant);if(npc){talk(npc);return;}}
   leave(true);
   if(service.action==='craft')$('showCraft').click();
   else if(service.action==='services')$('showUrbanServices').click();
   return;
  }
  enterRoom(site);
 }
 function enterRoom(site){
  if(!townWalking||room||!site||site.action==='expedition'||!dialog.hidden||!bridge.state.survival.alive||!$('worldEventOverlay').hidden)return;
  if(!opening(site).open){$('townHint').textContent=closedText(site);return;}
  const plan=roomFor(site.id);if(!plan)return;
  room=plan;roomPosition={...plan.spawn};startTown();
 }
 function startTown(){
  nearDoor=null;$('townEnter').hidden=true;
  $('townLocation').textContent=room?room.name.toUpperCase():'PORTOMONTE';
  $('townLocationDetail').textContent=room?'Interior · Portomonte':'Costa Sul · Refúgio dos viajantes';
  $('townHint').textContent='Caminhe até uma entrada iluminada.';$('townInteract').disabled=true;
  const activeRoom=room,residents=townResidents(catalogs.cidadesById[bridge.state.city]),life=townLife(bridge.clock,residents,activeRoom);
  $('townClock').textContent=life.time+' · '+life.phase;$('townClock').dataset.phase=life.phase;
  $('townWait').disabled=bridge.clock.dimension!=='carcaca';
  const options={room:activeRoom,position:activeRoom?roomPosition:townPosition,residents,life,onSite:activate,onPosition:p=>{if(room!==activeRoom)return;if(activeRoom)roomPosition=p;else townPosition=p;},onDoor:door=>{
   nearDoor=door;$('townEnter').hidden=!door||door.action==='expedition';$('townEnter').disabled=!!door&&!opening(door).open;$('townEnter').textContent=door?(opening(door).open?'Entrar · '+door.name:closedText(door)):'Entrar';
  },onHint:site=>{
   $('townHint').textContent=site?site.name:'Caminhe até uma entrada iluminada.';
   const service=site?.action==='room-service'?activeRoom?.site:site;
   const closed=!!service&&['room-service','shop','craft','services'].includes(site?.action)&&!opening(service).open;
   $('townInteract').disabled=!site||closed;if(closed)$('townHint').textContent=closedText(service);
   const label=site?.action==='board'?'Ler · ':site?.action==='talk'?'Conversar · ':site?.action==='exit-room'?'':site?.action==='room-service'?'Atendimento · ':site?.action==='expedition'?'Interagir · ':'Entrar · ';
   $('townInteract').textContent=closed?'Atendimento fechado':site?label+site.name:'Interagir';
  }};
  if(app.scene.isActive('PortomonteScene'))app.scene.getScene('PortomonteScene').scene.restart(options);
  else app.scene.start('PortomonteScene',options);
  app.scene.bringToTop('PortomonteScene');
 }
 function open(){
  if(townWalking||bridge.state.city!=='portomonte'||!bridge.state.survival.alive||!$('worldEventOverlay').hidden||!app.registry.get('ready'))return;
  townWalking=true;$('hub').hidden=true;$('controls').hidden=true;overlay.hidden=false;
  app.scene.pause('ExplorationScene');startTown();
 }
 function waitTown(){
  if(waiting||!townWalking||!dialog.hidden||!bridge.state.survival.alive||!$('worldEventOverlay').hidden||bridge.clock.dimension!=='carcaca')return;
  waiting=true;$('townWait').disabled=true;
  try{
   const tx=bridge.execute({type:'passTime',minutes:30});
   if(tx.applied){app.registry.set('combatProfile',bridge.combatProfile());app.events.emit('peren-world-clock',{clock:tx.next.worlds.clock,alive:tx.next.character.survival.alive});}
   updateHud();
   if(townWalking&&bridge.state.survival.alive&&$('worldEventOverlay').hidden)startTown();
  }catch(err){$('townHint').textContent='Não foi possível aguardar: '+err.message;}
  finally{waiting=false;$('townWait').disabled=bridge.clock.dimension!=='carcaca';}
 }
 entry.addEventListener('click',open);
 $('townWait').addEventListener('click',waitTown);
 $('townMenu').addEventListener('click',()=>leave(true));
 $('townEnter').addEventListener('click',()=>enterRoom(nearDoor));
 $('townInteract').addEventListener('click',()=>app.scene.getScene('PortomonteScene')?.interact());
 window.addEventListener('keydown',event=>{
  if(!townWalking||!$('deathOverlay').hidden||!$('worldEventOverlay').hidden)return;
  if(!dialog.hidden){
   const key={Escape:'b',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'a',Space:'a'}[event.code];
   if(key){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)dialogueInput({[key]:true});return;}
   if(event.code==='Tab'){event.preventDefault();event.stopImmediatePropagation();dialogueInput({[event.shiftKey?'up':'down']:true});}
   return;
  }
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)){
   event.preventDefault();event.stopImmediatePropagation();app.scene.getScene('PortomonteScene')?.pressed?.add(event.code);return;
  }
  if(event.code==='KeyT'){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)waitTown();return;}
  if(event.code==='KeyR'){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat&&!$('townEnter').hidden)$('townEnter').click();return;}
  if(event.code==='KeyE'||event.code==='Space'){event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)$('townInteract').click();}
  if(event.code==='Escape'){event.preventDefault();event.stopImmediatePropagation();leave(true);}
 },true);
 window.addEventListener('keyup',event=>{if(townWalking)app.scene.getScene('PortomonteScene')?.pressed?.delete(event.code);},true);
 window.addEventListener('blur',()=>{if(townWalking)app.scene.getScene('PortomonteScene')?.pressed?.clear();});
 app.events.on('step',()=>{
  const unavailable=bridge.state.city!=='portomonte';if(entry.hidden!==unavailable)entry.hidden=unavailable;
  if(!townWalking&&(unavailable||$('hub').hidden)&&room){room=null;roomPosition=null;entry.textContent='Explorar cidade';}
  if(townWalking&&(!bridge.state.survival.alive||!$('worldEventOverlay').hidden))leave(true);
 });
 return {leave,dialogueInput,wait:waitTown,enter:()=>{if(!$('townEnter').hidden)$('townEnter').click();}};
}
let townController=null;
function pollXbox(){
  const state=xbox.poll(()=>navigator.getGamepads?.()||[]);
  const label=state.connected?`🎮 Xbox / gamepad conectado: ${state.id}`:'🎮 Xbox: conecte o controle e pressione um botão';
  if(label!==lastPadLabel){lastPadLabel=label;$('gamepad-status').textContent=label;$('gamepad-hud').textContent=state.connected?'🎮 Xbox conectado':'';}
  const scene=joyScene();
  if(scene)scene.gamepadInput={move:state.move,sprint:state.sprint,sneak:state.sneak};
  if(townWalking){
   const town=app.scene.getScene('PortomonteScene');if(town)town.padMove=state.connected?state.move:{x:0,y:0};
   if(state.connected&&$('deathOverlay').hidden&&$('worldEventOverlay').hidden){const k=state.justPressed;if(townController?.dialogueInput(k))return;if(k.b||k.menu)townController?.leave(true);else if(k.rb)townController?.wait();else if(k.y)townController?.enter();else if(k.a||k.x)town?.interact();}
   return;
  }
  if(!state.connected)return;
  const key=state.justPressed;
  if(!$('deathOverlay').hidden)return;
  if(!$('worldEventOverlay').hidden){if(key.a)$('worldEventAcknowledge').click();return;}
  if(!$('battleUI').hidden){
    if(reforgedMenus&&reforgedMenus.handle(key))return;
    if(key.up||key.left)selectBattleChoice(selectedBattleIndex-1);
    else if(key.down||key.right)selectBattleChoice(selectedBattleIndex+1);
    if(key.a){if(!$('battleFinish').hidden)battleAction('finish');else activateBattleChoice();}
    else if(key.x)battleAction('potion');
    else if(key.y)battleAction('spell:mag-raio-de-fogo');
    else if(key.b||key.menu)battleAction($('battleFinish').hidden?'flee':'finish');
    return;
  }
  if(!$('encounterModal').hidden){if(key.a||key.x)$('observeBeast').click();else if(key.b||key.menu)retreatBeast();return;}
  if(reforgedMenus&&$('bagPanel').hidden&&reforgedMenus.handle(key))return;
  if(guide?.isOpen()){
    if(key.b||key.menu||key.view){guide.close();return;}
    if(key.left)guide.cycleTab(-1);
    else if(key.right)guide.cycleTab(1);
    else if(key.up)guide.scroll(-1);
    else if(key.down)guide.scroll(1);
    return;
  }
  if(journal?.isOpen()){
    if(key.b||key.menu||key.view){journal.close();return;}
    if(key.left)journal.cycleTab(-1);
    else if(key.right)journal.cycleTab(1);
    else if(key.up)journal.scroll(-1);
    else if(key.down)journal.scroll(1);
    return;
  }
  if(marketplace.isOpen()){
    if(key.b||key.menu){marketplace.close();return;}
    if(key.x){marketplace.setMode(marketplace.mode==='buy'?'sell':'buy');return;}
    if(key.lb||key.rb){marketplace.moveMerchant(key.rb?1:-1);return;}
    if(key.up)marketplace.move(-1);
    else if(key.down)marketplace.move(1);
    else if(key.left)marketplace.adjustQuantity(-1);
    else if(key.right)marketplace.adjustQuantity(1);
    else if(key.a)marketplace.transact();
    return;
  }
  if(workshop.isOpen()){
    if(key.b||key.menu){workshop.close();return;}
    if(key.x){workshop.cycleStation(1);return;}
    if(workshop.dynamicPad(key))return;
    if(key.up)workshop.move(-1);
    else if(key.down)workshop.move(1);
    else if(key.a)workshop.make();
    return;
  }
  if(inventory.isOpen()){
    if(key.b||key.menu){inventory.close();return;}
    if(key.lb||key.rb){inventory.focusEquipmentSlot(key.rb?1:-1);return;}
    if(key.y||key.a){inventory.useSelectedItem();return;}
    if(key.x){inventory.cycleTab(1);return;}
    if(key.up)inventory.move(0,-1);
    else if(key.down)inventory.move(0,1);
    else if(key.left)inventory.move(-1,0);
    else if(key.right)inventory.move(1,0);

    return;
  }
  if(!$('bagPanel').hidden){
    if(key.b||key.y||key.view||key.menu)toggleBag(false);
    return;
  }
  if(!$('hub').hidden){
    if(hubTab==='urban'){
     if(key.b||key.menu){hubTab='intro';renderHub();return;}
     const buttons=[...document.querySelectorAll('#hubPanel [data-urban-service]:not(:disabled)')];
     if(key.up||key.down){urbanChoice=Math.max(0,Math.min(buttons.length-1,urbanChoice+(key.down?1:-1)));buttons[urbanChoice]?.focus({preventScroll:true});buttons[urbanChoice]?.scrollIntoView({block:'nearest'});}
     if(key.a)buttons[urbanChoice]?.click();return;
    }
    if(key.y||key.view){inventory.open();return;}
    if(key.down)selectHubChoice(hubChoice+1);
    if(key.up)selectHubChoice(hubChoice-1);
    if(key.left||key.right){const ids=REGIONS.map(x=>x.id),old=ids.indexOf(regionSelect.value);regionSelect.value=ids[(old+(key.right?1:ids.length-1))%ids.length];regionHint();return;}
    if(key.a)hubButtons[hubChoice].click();
    else if((key.b||key.menu)&&forestVisited)hub(false);
    return;
  }
  if(key.a||key.x)scene?.command('gather');
  if(key.y){inventory.open();return;}
  if(key.view)toggleBag(true);
  else if(key.b||key.menu)hub(true);
}
app.events.on('step',pollXbox);
window.addEventListener('keydown',event=>{
  if(!$('deathOverlay').hidden||!$('worldEventOverlay').hidden)return;
  if(event.code==='KeyF'&&$('hub').hidden&&$('battleUI').hidden&&$('encounterModal').hidden&&!inventory.isOpen()){
    event.preventDefault();eatRation();return;
   }
   if(event.code==='KeyI'&&$('hub').hidden&&$('battleUI').hidden&&$('encounterModal').hidden&&!inventory.isOpen()){
   event.preventDefault();inventory.open();return;
  }
  if(event.code!=='Escape')return;
  if(!$('battleUI').hidden){battleAction($('battleFinish').hidden?'flee':'finish');return;}
  if(!$('encounterModal').hidden){retreatBeast();return;}
  if(guide?.isOpen()){guide.close();return;}
  if(journal?.isOpen()){journal.close();return;}
  if(marketplace.isOpen()){marketplace.close();return;}
  if(workshop.isOpen()){workshop.close();return;}
  if(inventory.isOpen()){inventory.close();return;}
  if(!$('bagPanel').hidden){toggleBag(false);return;}
  hub($('hub').hidden);
});
$('bagClose').addEventListener('click',()=>toggleBag(false));


// M1c: illustrated turn battle. Same catalog IDs and monster values as classic,
// but a completely isolated in-memory testing profile. Never reads Peren's save.
let selectedBattleIndex=0;
const battleOptions=[...document.querySelectorAll('[data-battle]')];
const prepSelect=$('battlePrepSelect');
let battleHintAction='attack';
function updateBattleHint(action,state=app.registry.get('battleState')){
 const target=$('battleCommandHint');
 battleHintAction=action;
 if(action==='relic:missiles'){target.textContent='Dispara mísseis arcanos sem PM. Consome uma carga da varinha equipada.';target.dataset.status=state?.relic?.charges>0?'ready':'unavailable';return;}
 if(action==='prepared'){
  target.textContent=prepSelect.value?'Use o preparado selecionado. Poções, venenos de arma e paralisia têm vias experimentais; misturas sem execução integral são bloqueadas.':'Crie um preparado na bancada alquímica e selecione-o para testar em combate.';
  target.dataset.status=prepSelect.value?'ready':'unavailable';
  return;
 }
 if(M1HF_PREVIEW){
  const data=commandConsequences(action,state,bridge.state.learned);
  target.textContent=data.text;
  target.dataset.status=data.status;
 }else target.textContent=actionDetails(action);
}
function selectBattleChoice(i){const dir=i<selectedBattleIndex?-1:1;let next=(i+battleOptions.length)%battleOptions.length;for(let n=0;n<battleOptions.length&&battleOptions[next].hidden;n++)next=(next+dir+battleOptions.length)%battleOptions.length;selectedBattleIndex=next;syncBattleButtons();battleOptions[next]?.scrollIntoView({block:'nearest'});}
function syncBattleButtons(){battleOptions.forEach((b,i)=>b.classList.toggle('pad-selected',i===selectedBattleIndex));
 const selected=battleOptions[selectedBattleIndex];
 if(selected)updateBattleHint(selected.dataset.battle);
}
function activateBattleChoice(){const b=battleOptions[selectedBattleIndex];if(b&&!b.disabled&&!b.hidden)battleAction(b.dataset.battle);}
function battleScene(){try{return app.scene.getScene('BattleScene')}catch{return null}}
async function battleAction(action){
  const scene=battleScene();if(!scene||scene.resolved)return;
  try{
    if(action==='finish'){
      const closed=scene.endBattle();
      if(closed){
        // The DOM must unlock even if a post-save subscriber has failed.
        $('battleUI').hidden=true;$('controls').hidden=false;$('controls').inert=false;
      }
      return;
    }
    if(action==='prepared'){
      if(!prepSelect.value){$('battleJournal').textContent='Nenhum preparado selecionado.';return;}
      action='prepared:'+prepSelect.value;
    }
    await scene.takeTurn(action);
  }catch(err){
    console.error('Erro no controle do combate:',err);
    const message='Erro no combate: '+(err?.message||String(err));
    $('battleJournal').textContent=message;
    // An unexpected error must never disappear silently behind the battle UI.
    if(scene.resolved){
      $('battleUI').hidden=true;$('controls').hidden=false;$('controls').inert=false;
      $('feedback').textContent='O resultado foi registrado. Recarregue a prévia se a floresta não responder.';
    }
  }
}
prepSelect.addEventListener('change',()=>{const b=battleOptions.find(x=>x.dataset.battle==='prepared');if(b)b.disabled=!prepSelect.value||!!app.registry.get('battleState')?.busy;updateBattleHint('prepared');});
for(const button of battleOptions){
 button.addEventListener('click',()=>battleAction(button.dataset.battle));
 button.addEventListener('focus',()=>updateBattleHint(button.dataset.battle));
 // Pointermove reflects intentional pointer input; pointerenter can fire
 // during focus scroll/layout and override a keyboard or Xbox selection.
 button.addEventListener('pointermove',()=>updateBattleHint(button.dataset.battle));
}
for(const button of battleOptions.filter(button=>button.dataset.battle.startsWith('spell:'))){
 const spell=SPELLS.find(spell=>spell.id===button.dataset.battle.slice(6));
 if(spell){button.title=actionDetails(button.dataset.battle);button.setAttribute('aria-label',spell.name+', '+spell.mana+' pontos de mana');}
}
$('battleFinish').addEventListener('click',()=>battleAction('finish'));
const battleTranscript=createBattleTranscript(24);
let previousImpactState=null;
const impactTimers=new Map();
function showBattleImpact(id,change){
  if(!change)return;
  const el=$(id);if(!el)return;
  el.hidden=false;
  el.dataset.kind=change.kind;
  el.textContent=(change.kind==='damage'?'−':'+')+change.amount+' PV';
  el.classList.remove('m1hf-impact-animate');
  // Force a CSS replay for consecutive hits on the same target.
  void el.offsetWidth;
  el.classList.add('m1hf-impact-animate');
  if(impactTimers.has(id))clearTimeout(impactTimers.get(id));
  impactTimers.set(id,setTimeout(()=>{
    el.hidden=true;el.classList.remove('m1hf-impact-animate');impactTimers.delete(id);
  },1000));
}
function clearBattleImpact(){
  for(const timer of impactTimers.values())clearTimeout(timer);
  impactTimers.clear();
  for(const id of ['battleEnemyImpact','battleHeroImpact']){
    const el=$(id);if(el){el.hidden=true;el.classList.remove('m1hf-impact-animate');}
  }
  previousImpactState=null;
}
function renderBattleState(state){
  if(!state)return;
  if(M1HF_PREVIEW){
    const changed=previousImpactState?.key!==state.key;
    const records=battleTranscript.observe(state).entries;
    const panel=$('battleTranscript');
    if(changed)panel.open=false;
    panel.hidden=false;
    $('battleTranscriptCount').textContent=String(records.length);
    $('battleTranscriptList').replaceChildren(...records.map(entry=>{
      const li=document.createElement('li');li.textContent=entry.text;return li;
    }));
    if(!previousImpactState||previousImpactState.key!==state.key)clearBattleImpact();
    else{
      const changes=battleImpact(previousImpactState,state);
      if(changes){
        showBattleImpact('battleEnemyImpact',changes.enemy);
        showBattleImpact('battleHeroImpact',changes.hero);
      }
    }
    previousImpactState={key:state.key,enemyHp:state.enemyHp,enemyMaxHp:state.enemyMaxHp,
      hp:state.hp,maxHp:state.maxHp};
  }
  $('battleRound').textContent=state.status==='active'?`RODADA ${state.round}`:'DESFECHO';
  const ui=battleViewModel(state);
  $('battleMonster').textContent=ui.monster+' · '+ui.enemyHp+'/'+ui.enemyMaxHp+' PV';
  $('battleStats').textContent=ui.hp+'/'+ui.maxHp+' PV · '+ui.mp+'/'+ui.maxMp+' PM'+(state.alchemyConditions?.length?' · '+state.alchemyConditions.join(' | '):'');
  $('battlePotionCount').textContent='Poções: '+ui.potions+' · Preparos: '+(state.preparations?.length||0);
  // A batalha é a fonte de verdade para consumo até a liquidação única.
  const eligible=state.preparations||[];
  const selected=prepSelect.value;
  prepSelect.replaceChildren();
  const first=document.createElement('option');first.value='';first.textContent=eligible.length?'Escolha um preparado':'Nenhum preparado disponível';
  prepSelect.appendChild(first);
  for(const prep of eligible){
    const opt=document.createElement('option');opt.value=prep.id;opt.textContent=prep.label+(prep.allowed===false?' — indisponível':'');opt.disabled=prep.allowed===false;opt.title=prep.reason||'';
    prepSelect.appendChild(opt);
  }
  prepSelect.value=eligible.some(p=>p.id===selected&&p.allowed!==false)?selected:eligible.find(p=>p.allowed!==false)?.id||'';
  $('battleJournal').textContent=ui.log;
  $('battleStatusLabel').textContent=ui.busy?'Ação em andamento…':ui.finished?'Combate encerrado':'Sua vez';
  fillGauge(document,'battleEnemyFill',ui.enemyHp,ui.enemyMaxHp);
  fillGauge(document,'battleHpFill',ui.hp,ui.maxHp);
  fillGauge(document,'battleMpFill',ui.mp,ui.maxMp);
  const finished=state.status!=='active';
  $('battleCommands').hidden=finished;
  $('battleFinish').hidden=!finished;
  $('battleFinish').textContent=state.status==='won'?'RECOLHER SAQUE E VOLTAR':state.status==='lost'?'ACEITAR RESGATE':'RETORNAR À FLORESTA';
  const outcome=battleOutcomeViewModel(state,catalogs);
  $('battleRewardPreview').hidden=!outcome;
  $('battleRewardTitle').textContent=outcome?.title||'';
  $('battleRewardDetails').textContent=outcome?.details||'';
  $('battleEndHint').textContent=state.status==='won'?'Confirme para salvar e recolher os materiais uma única vez.':state.status==='lost'?'A derrota não apaga o progresso salvo.':state.status==='fled'?'Nenhuma recompensa será concedida.':'';
  battleOptions.forEach(b=>{
    b.hidden=b.dataset.battle==='relic:missiles'?state.relic?.itemId!=='dmg-varinha-de-misseis-magicos':b.dataset.battle.startsWith('spell:')&&!bridge.state.learned.includes(b.dataset.battle.slice(6));
    if(b.dataset.battle==='relic:missiles')b.textContent='✦ VARINHA · '+(state.relic?.charges||0)+'/7';
    b.disabled=!!state.busy || (b.dataset.battle==='relic:missiles'&&!(state.relic?.charges>0)) || (b.dataset.battle.startsWith('spell:')&&(!bridge.state.learned.includes(b.dataset.battle.slice(6))||state.mp<(SPELLS.find(s=>s.id===b.dataset.battle.slice(6))?.mana||0))) || (b.dataset.battle==='potion'&&state.potions<=0) || (b.dataset.battle==='prepared'&&!prepSelect.value);
  });
  if(M1HF_PREVIEW)updateBattleHint(battleHintAction,state);
  reforgedCombat?.render(state);
}
app.events.on('peren-battle-change',renderBattleState);
app.events.on('peren-battle-error',msg=>{$('battleJournal').textContent=msg;});
app.events.on('peren-battle-end',({result,reward,applied,profile})=>{
  clearBattleImpact();
  if(M1HF_PREVIEW){battleTranscript.reset();$('battleTranscript').open=false;}
  // Close first. Never leave the game frozen if the reward panel fails to render.
  $('battleUI').hidden=true;$('controls').hidden=false;$('controls').inert=false;
  try{
    $('gatherBtn').focus({preventScroll:true});
    const receipt=M1HF_PREVIEW?battleReceiptViewModel({result,reward,applied},catalogs):null;
    const itemLabel=reward?.items?Object.keys(reward.items).join(', '):'nenhum material';
    const outcomeMessage=receipt?.summary||(result==='won'&&reward
      ?`Vitória! +${reward.xp} XP, +${reward.gold} moedas, ${itemLabel}.`
      :'Retorno à floresta sem recompensa.');
    if(receipt){
      const panel=$('hubBattleReceipt');
      panel.hidden=false;panel.open=false;panel.dataset.kind=receipt.kind;
      $('hubBattleReceiptTitle').textContent=receipt.title;
      $('hubBattleReceiptSummary').textContent='✦ ÚLTIMO COMBATE · '+receipt.title+' · abrir recibo';
      $('hubBattleReceiptList').replaceChildren(...receipt.lines.map(item=>{
        const li=document.createElement('li');li.textContent=item;return li;
      }));
    }
    app.registry.set('status',outcomeMessage);
    $('feedback').textContent=outcomeMessage;
    $('combatWallet').textContent=`Vitórias: ${profile?.kills??0} · Ouro: ${profile?.gold??0} · Nível: ${profile?.level??1}`;
    renderHub();updateHud();
  }catch(err){
    console.error('Falha recuperada na interface de pós-combate:',err);
    $('feedback').textContent='Combate registrado. A interface não atualizou completamente; recarregue a prévia.';
  }
});
window.addEventListener('keydown',event=>{
  if($('battleUI').hidden)return;
  if(REFORGED&&reforgedMenus){
   const key={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'a',Space:'a',PageUp:'lb',PageDown:'rb'}[event.code];
   if(key&&!event.altKey&&!event.ctrlKey&&!event.metaKey){event.preventDefault();if(!event.repeat)reforgedMenus.handle({[key]:true});return;}
  }
  if(event.code==='ArrowUp'){event.preventDefault();selectBattleChoice(selectedBattleIndex-1)}
  if(event.code==='ArrowDown'){event.preventDefault();selectBattleChoice(selectedBattleIndex+1)}
  if(event.code==='Enter'||event.code==='Space'){event.preventDefault();if(!$('battleFinish').hidden)battleAction('finish');else activateBattleChoice()}
  if(event.code==='Digit1')battleAction('attack');
  if(event.code==='Digit2')battleAction('defend');
  if(event.code==='Digit3')battleAction('spell:mag-raio-de-fogo');
  if(event.code==='Digit4')battleAction('spell:mag-raio-de-gelo');
  if(event.code==='Digit5')battleAction('spell:mag-misseis-magicos');
});
syncBattleButtons();

// M1d: mobile-friendly Portomonte economy, using *the same* item and recipe IDs as the classic game.
const htmlEscape=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function inventoryText(){const s=bridge.state;
  return Object.entries(s.bag).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,26).map(([id,n])=>`${n}× ${catalogs.itensById[id]?.nome||id}`).join(' · ')||'Bolsa vazia';
}
let hubTab='intro';
function notifyProgressError(err){const msg=err?.message||String(err);$('hubStatus').textContent=msg;
  $('feedback').textContent=msg;app.registry.set('status',msg);
}
function renderHub(){const s=bridge.state,city=catalogs.cidadesById[s.city];
 const region=regionFromSeed(app.registry.get('seed'));
 $('hubCityName').textContent=city.nome.toUpperCase();
 if(REFORGED)$('hub').dataset.city=city.id;
 $('hubCityKicker').textContent=city.regiao+' · Mercadores e oficinas';
 $('hubServicesRegion').textContent=city.nome+' · Serviços';
 const dungeon=dungeonForSeed(app.registry.get('seed'));$('goForestRegion').textContent=dungeon?.name||region.name;
 const route=bridge.routeInfo(region.id),remaining=route?.remaining||0;
 $('resetForest').disabled=remaining>0;
 $('resetForest').textContent=remaining>0?'Nova rota em '+Math.ceil(remaining/60)+' h':'Buscar nova rota nesta região';
 regionHint();
 $('hubStoryTitle').textContent=dungeon?.name||region.name;
 const era=regionEpochState(region.id,bridge.clock,bridge.historicalFlags);
 $('hubStoryBody').textContent=dungeon?'Masmorra persistente: '+(dungeonStatus(bridge.read(),dungeon).looted?'depósito recuperado.':'encontre o vestígio e derrote o guardião para abrir o depósito.'):region.subtitle+'. Explore a região, recolha ingredientes, enfrente ameaças e retorne para negociar ou fabricar.'+(era.invaded?' '+era.subtitle:'');
 const scenery=document.querySelector('.m1g-scenery');
 if(region.id!=='murin')scenery.style.backgroundImage=`linear-gradient(135deg,${region.colors[0]},${region.colors[3]})`;
 else scenery.style.backgroundImage='linear-gradient(0deg,#061017ed 1%,#09202d50 60%,#0a1b2433 100%),url("./art/regions/portomonte/visao-carcaca.webp")';
 applyHubViewModel(document,hubViewModel(s,catalogs,bridge.source,bridge.clock));
 $('combatWallet').textContent=`Nível ${s.level} · ${s.gold} moedas · ${s.exp} XP · ${inventoryTotal(s)} itens · sem limite de ações`;
 $('progressSource').textContent=bridge.source==='classic-import'?'Progresso importado do Peren clássico (cópia isolada)':REFORGED?'Reforged · save independente da pré-alfa':'Progresso Phaser salvo (sem alterar o clássico)';
 const clock=erisianDate(bridge.clock),bio=survivalSummary(s.survival);
 $('cityMeta').textContent=`${clock.label} · ${city.nome} · PV ${s.hp} · PM ${s.mp}`;
 $('hubDay').textContent=clock.label;
 $('endDayBtn').disabled=!bio.alive;$('eatBtn').disabled=!bio.alive||bio.hunger>=100||(s.bag['ger-racoes-de-viagem']||0)<1;
 const chronicle=worldChronicleSnapshot(bridge.clock,bridge.historicalFlags);
 $('worldChronicleIntro').textContent=chronicle.initial.join(' ');
 $('hubWorldStatus').textContent=`${chronicle.phase} · ${chronicle.headline}${era.invaded?' · '+era.subtitle:''}`;
 $('hubWorldStatus').dataset.epoch=era.atmosphere;
 const events=bridge.historicalEvents;
 $('worldChronicleList').replaceChildren(...events.map(id=>{
  const event=WORLD_HISTORY.find(e=>e.id===id);const li=document.createElement('li');
  li.textContent=event?`${event.year} EC · ${event.description}`:id;return li;
 }));
 const title=$('hubTitle'),panel=$('hubPanel');title.textContent='';panel.replaceChildren();
 const wrapper=document.createElement('div');wrapper.className='market-list';
 const addButton=(name,label,detail,action,id,disabled=false)=>{
  const row=document.createElement('div');row.className='market-line';
  const left=document.createElement('div');left.innerHTML=`<b>${htmlEscape(label)}</b><small>${htmlEscape(detail||'')}</small>`;
  const btn=document.createElement('button');btn.type='button';btn.textContent=name;btn.disabled=disabled;
  btn.addEventListener('click',()=>{try{bridge.execute({type:action,id});app.registry.set('combatProfile',bridge.combatProfile());renderHub();}
    catch(err){notifyProgressError(err)}});row.append(left,btn);wrapper.append(row);
 };
 if(hubTab==='urban'){
  title.textContent='Serviços urbanos · '+city.nome;
  const offers=urbanOffers(bridge.read(),catalogs,{maxHp:maxClassicHp(s,catalogs),maxMp:maxClassicMp(s)});
  const contractEnv=bridge.read(),contract=professionalStatus(contractEnv,catalogs);
  if(contract){
   const info=catalogs.cidadesById[contract.city].nome+' · '+Math.max(0,Math.floor(contract.remaining/60))+'h restantes · '+professionalPoliticsText(contract,contractEnv)+' · '+contract.detail+(contract.kind==='gather'?' · coleta '+contract.collected+'/'+contract.quantity:'');
   if(contract.kind==='alchemy'&&contract.preparations.length){for(const p of contract.preparations)offers.push({id:contract.id,commandType:'deliverProfessional',preparationId:p.id,label:'Entregar '+(p.name||p.id),provider:'Encomenda profissional',gold:0,minutes:contract.minutes,detail:info+' · Recebe '+professionalReward(contract,p,catalogs)+' moedas',allowed:contract.allowed,reason:contract.reason});}
   else offers.push({id:contract.id,commandType:'deliverProfessional',label:'Entregar: '+contract.label,provider:'Encomenda profissional',gold:0,minutes:contract.minutes,detail:info+(contract.base!==null?' · Recebe '+contract.base+' moedas':''),allowed:contract.allowed,reason:contract.reason});
   offers.push({id:contract.id,commandType:'cancelProfessional',label:'Cancelar encomenda',provider:'Encomenda profissional',gold:0,minutes:0,detail:'−2 reputação local e pessoal; sem nova oferta do mesmo tipo nesta semana.',allowed:true});
  }else for(const q of professionalOffers(contractEnv,catalogs))for(const sponsor of [null,...q.sponsors])offers.push({id:q.id,commandType:'acceptProfessional',sponsor:sponsor?.id,label:'Aceitar: '+q.label+(sponsor?' ('+sponsor.name+')':''),provider:q.merchant.nome,gold:0,minutes:0,detail:q.detail+' · prazo 3 dias · '+(q.base!==undefined?'Recebe '+q.base+' moedas':'Remuneração conforme preparado')+' · '+professionalPoliticsText({...q,sponsor:sponsor?.id},contractEnv),allowed:q.allowed,reason:q.reason});
  for(const q of researchOffers(bridge.read(),catalogs))offers.push({...q,provider:'Estação de escrita',commandType:q.type,detail:q.detail+' · '+Object.entries(q.materials).map(([id,n])=>n+'× '+catalogs.itensById[id].nome).join(' · ')});
  if(city.estacoes.some(k=>['forja','curtume'].includes(k)))for(const x of s.gear.instances)for(const type of ['repairGear','upgradeGear']){const q=gearServiceQuote(s,catalogs,x.id,type);if(q&&city.estacoes.includes(q.station))offers.push({...q,label:q.label+' '+catalogs.itensById[x.itemId].nome+' ('+x.id+')',provider:'Estação de '+q.station,detail:'Condição '+x.condition+'% · qualidade '+x.quality+' · +'+x.upgrade+(q.material?' · '+q.quantity+' '+catalogs.itensById[q.material].nome:''),commandType:type});}
  const curseService=curseQuote(s,catalogs);if(curseService)offers.push({...curseService,provider:'Estação de encantamento',commandType:'releaseCurse',detail:curseService.description});
  for(const q of arcaneOffers(s,catalogs))offers.push({...q,provider:'Estação de encantamento',commandType:q.type,detail:Object.entries(q.materials).map(([id,n])=>n+'× '+catalogs.itensById[id].nome).join(' · ')||'Sem consumo de material'});
  panel.textContent='Serviços conforme as estações e mercadores locais. O tempo, a fome e as condições ativas continuam avançando.';
  for(const offer of offers){
   const row=document.createElement('div');row.className='market-line';const copy=document.createElement('div');const label=document.createElement('b');label.textContent=offer.label;const detail=document.createElement('small');detail.textContent=offer.provider+' · '+offer.gold+' moedas · '+offer.minutes+' min · '+offer.detail+(offer.reason?' · '+offer.reason:'');copy.append(label,detail);
   const btn=document.createElement('button');btn.type='button';btn.textContent=offer.commandType==='researchSite'?'Pesquisar':'Contratar';btn.dataset.urbanService=offer.id+(offer.sponsor?':'+offer.sponsor:'');btn.disabled=!offer.allowed;
   btn.addEventListener('click',()=>{try{if(offer.commandType==='cancelProfessional'&&!window.confirm('Cancelar encomenda e perder reputação?'))return;if(offer.commandType==='acceptProfessional'&&offer.sponsor&&!window.confirm(offer.detail))return;if(offer.commandType==='disenchantGear'&&!window.confirm('Remover permanentemente a inscrição e suas cargas, sem destruir o equipamento?'))return;bridge.execute({type:offer.commandType||'urbanService',id:offer.id,element:offer.element,tier:offer.tier,sponsor:offer.sponsor,preparationId:offer.preparationId});app.registry.set('combatProfile',bridge.combatProfile());$('hubStatus').textContent=offer.label+' concluído.';renderHub();updateHud();}catch(err){notifyProgressError(err)}});row.append(copy,btn);wrapper.append(row);
  }
  urbanChoice=Math.min(urbanChoice,Math.max(0,offers.filter(o=>o.allowed).length-1));
 }else if(hubTab==='craft'){
  title.textContent='Oficinas · receitas reais';
  panel.textContent='Alquimia e Criação agora têm uma oficina própria. Selecione a opção no menu de Portomonte para preparar receitas reais, conferir ingredientes e nível de ofício.';
 }else if(hubTab==='shop'){
  title.textContent='Comércio de '+city.nome;
  panel.textContent='Na nova banca mercantil, negocie os suprimentos reais da cidade com cotação e quantidade, ou venda os itens da mochila.';
 }else if(hubTab==='bag'){
  title.textContent='Vender itens da mochila';
  panel.textContent='O comércio possui uma aba específica para vender. Seu inventário permanece separado das transações.';
 }else{title.textContent='Armazém de '+city.nome;panel.textContent=`Região atual: ${region.name}. ${region.subtitle}. Dez mapas-base procedurais, cada um com sementes renováveis. Volte ao assentamento para usar as oficinas, o mercado e o caderno de alquimia.`;}
 if(hubTab!=='intro')panel.append(wrapper);
 if(inventory.isOpen())inventory.render();
 if(workshop.isOpen())workshop.render();
 if(marketplace.isOpen())marketplace.render();
 if(journal?.isOpen())journal.render();
 scanWorldHistory();
}
$('showUrbanServices').addEventListener('click',()=>{hubTab='urban';urbanChoice=0;renderHub();});
$('showCraft').addEventListener('click',()=>{hubTab='craft';renderHub();workshop.open()});
$('showShop').addEventListener('click',()=>{hubTab='shop';renderHub();marketplace.open('buy')});
$('showInventory').addEventListener('click',()=>{hubTab='bag';renderHub();marketplace.open('sell')});
$('endDayBtn').addEventListener('click',()=>{try{
  bridge.execute({type:'sleep',hours:Number($('sleepHours').value)||8});
  app.registry.set('combatProfile',bridge.combatProfile());renderHub();updateHud();
 }catch(err){notifyProgressError(err)}});
$('exportProgress').addEventListener('click',()=>{
 const blob=new Blob([bridge.export()],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=REFORGED?`peren-reforged-dia-${bridge.state.day}-backup.json`:M1HF_PREVIEW?`peren-m1hf-dia-${bridge.state.day}-backup.json`:`peren-phaser-m1d-dia-${bridge.state.day}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('importProgress').addEventListener('change',async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return;
 try{if(file.size>2_000_000)throw Error('Backup excede 2 MB.');bridge.restore(await file.text());resetWorldHistoryNotices();
    app.registry.set('combatProfile',bridge.combatProfile());app.registry.set('seed',bridge.read().worlds.activeSeed||'murin-001');
     regionSelect.value=regionFromSeed(app.registry.get('seed')).id;regionHint();
    app.scene.stop('ExplorationScene');app.scene.start('ExplorationScene');renderHub();
 }catch(err){notifyProgressError(err)}
});
app.events.on('peren-progress-change',()=>{if(!$('hub').hidden)renderHub()});
app.events.on('peren-progress-error',message=>notifyProgressError({message}));
// Death is a permanent mortal state unless an explicit earlier backup is restored.
// The system deliberately does not grant resurrection or immortality to a metamorfo.
$('deathBackup').addEventListener('click',()=>$('exportProgress').click());
$('deathImport').addEventListener('change',async event=>{
 const file=event.target.files?.[0];event.target.value='';if(!file)return;
 try{
  if(file.size>2_000_000)throw Error('Backup excede 2 MB.');
  const content=await file.text(),candidate=validatePhaserBackup(content,catalogs);
  if(!candidate.character.survival.alive)throw Error('O backup selecionado também contém Peren morto.');
  bridge.restore(content);
  resetWorldHistoryNotices();
  app.registry.set('combatProfile',bridge.combatProfile());
  app.registry.set('seed',bridge.read().worlds.activeSeed||'murin-001');
  regionSelect.value=regionFromSeed(app.registry.get('seed')).id;regionHint();
  $('controls').inert=false;$('deathOverlay').hidden=true;
  app.scene.stop('ExplorationScene');app.scene.start('ExplorationScene');
  hub(true);renderHub();updateHud();
 }catch(err){$('deathStatus').textContent='Não foi possível restaurar: '+(err?.message||String(err));}
});
window.__perenProgress={get save(){return bridge.read()},get difficulty(){return regionalPilot||'original'},get key(){return bridge.key},get classicKey(){return CLASSIC_KEY}};
renderHub();
if(REFORGED){initReforgedZeroScroll();reforgedCombat=initCombatReforged();reforgedMenus=createReforgedMenuNavigation();townController=initTown();}

}
bootstrap().catch(error=>{console.error('Falha na inicialização Phaser M1d',error);const hub=document.getElementById('hubStatus');if(hub)hub.textContent='Falha ao iniciar: '+error.message+' — recarregue a página ou restaure seu backup.';});
