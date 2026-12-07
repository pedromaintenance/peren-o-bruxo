
/** Canonical actors and dated relationships; service rules are experimental.
 * Sources: Ambientação - A Carcaça - Visão Geral, sections on river, resistance,
 * extreme west and timeline; Apêndice I, sections 6–9 and 27–29.
 * The playable city label Boca do Abismo predates its foundation in the game
 * catalog; this module gates the political pact rather than rewriting the map.
 */
import {knownHistory} from './world-epoch.js';
import {clockPosition} from './carcaca-time.js';
export const FACTIONS=Object.freeze([
 {id:'corte',name:'Corte da Rainha da Noite',kind:'poder colonial',cities:['garganta','drakport','eldroth'],description:'Controle de rotas, tributos e territórios ocupados. Drakport é centro escravista; Eldroth está sob Lady Sylara Nightwhisper.',source:'Visão Geral — Rio Ancestral, Asa Direita, 910–912 EC',supply:'mat-agua-purificada'},
 {id:'thargrid',name:'Reino Sob a Montanha',kind:'resistência',cities:['thargrid'],description:'Clãs de anões e gigantes, fortificações e acolhimento de refugiados.',source:'Visão Geral — Montanhas do Norte e Thargrid',supply:'mat-carvao-de-forja'},
 {id:'ironwood',name:'Rangers e druidas de Ironwood',kind:'resistência',cities:['ironwood'],description:'Fortaleza de Elara Stormoak; guerrilha, sabotagem e proteção dos espaços não ocupados.',source:'Visão Geral — Montanhas do Norte e Thargrid',supply:'ger-racoes-de-viagem'},
 {id:'uln-shayr',name:'Casa Uln-Shayr',kind:'casa aristocrática',cities:['shadar-riverie','garganta'],description:'Casa shadow fey orientada ao controle de rotas, informação e ativos mágicos; ligada a Shadar-Riverie e às escavações de Dunhaven.',source:'Apêndice I — §§7–9, 26',supply:'ger-pergaminho-vazio'},
 {id:'pacto-boca',name:'Pacto da Boca do Abismo',kind:'aliança tensa',cities:['boca-abismo'],since:'gualapolis-984',description:'Mediação de Ulorian Uln-Shayr entre invasores e povos nativos contra os demônios; não significa ruptura com a Corte.',source:'Visão Geral — Extremo Oeste e 984 EC; Apêndice I — §27',supply:'ger-racoes-de-viagem'},
 {id:'demonios-abismo',name:'Demônios do Abismo',kind:'ameaça externa',cities:[],since:'invasao-abismo-983',description:'Invasão demoníaca da Carcaça a partir do Abismo.',source:'Visão Geral — 983 EC; Apêndice I — §§28–29'}
]);
const by=Object.fromEntries(FACTIONS.map(f=>[f.id,f]));
const bounded=n=>Number.isSafeInteger(n)?Math.max(-100,Math.min(100,n)):0;
export const politicsDay=clock=>Math.floor(clockPosition(clock)/1440);
export function normalizePolitics(raw){
 const scores={},completed={};
 for(const f of FACTIONS){if(!f.supply)continue;const n=bounded(raw?.scores?.[f.id]);if(n)scores[f.id]=n;
  const d=raw?.completed?.[f.id];if(Number.isSafeInteger(d)&&d>=0)completed[f.id]=d;}
 return {scores,completed};
}
export function politicalStanding(n){return n>=30?'Aliado':n>=10?'Favorável':n<=-30?'Hostil':n<=-10?'Desfavorável':'Neutro';}
export function politicalSnapshot(env){
 const events=new Set(knownHistory(env.worlds?.clock,env.worlds?.historicalFlags).map(e=>e.id));
 const actors=FACTIONS.filter(f=>!f.since||events.has(f.since));
 const active=new Set(actors.map(f=>f.id));
 const edges=[
  {a:'corte',b:'thargrid',kind:'oposicao',text:'Ocupação contra resistência'},
  {a:'corte',b:'ironwood',kind:'oposicao',text:'Ocupação contra resistência'},
  {a:'corte',b:'uln-shayr',kind:'vinculo',text:'Casa integrante da aristocracia; interesses próprios'},
  {a:'corte',b:'demonios-abismo',kind:'guerra',text:'Invasão demoníaca'},
  {a:'pacto-boca',b:'demonios-abismo',kind:'guerra',text:'Aliança defensiva contra demônios'},
  {a:'uln-shayr',b:'pacto-boca',kind:'mediacao',text:'Ulorian medeia a aliança'}
 ].filter(e=>active.has(e.a)&&active.has(e.b));
 const scores=normalizePolitics(env.character?.politics).scores;
 const seats=actors.filter(f=>f.cities.includes(env.character?.city));
 const seatNote=env.character?.city==='boca-abismo'&&!events.has('gualapolis-984')?'Localização jogável; pacto ainda não estabelecido na cronologia.':'';
 return {actors:actors.map(f=>({...f,score:scores[f.id]||0,standing:f.supply?politicalStanding(scores[f.id]||0):'Sem serviço disponível'})),edges,seats:seats.map(f=>f.name),seatNote,
  temple:events.has('crepusculo-999')?'Templo do Crepúsculo construído.':events.has('invasao-abismo-983')?'Templo das Sombras destruído.':'Templo das Sombras permanece na cronologia.'};
}
export function factionOffers(env,c){
 const s=env.character,day=politicsDay(env.worlds?.clock),p=normalizePolitics(s.politics),snapshot=politicalSnapshot(env);
 return snapshot.actors.filter(f=>f.supply&&f.cities.includes(s.city)&&c.itensById[f.supply]).map(f=>{
  // Only explicit colonial-vs-resistance opposition creates a reputation cost.
  const losses=snapshot.edges.filter(e=>e.kind==='oposicao'&&(e.a===f.id||e.b===f.id)).map(e=>e.a===f.id?e.b:e.a);
  return {id:'faction-v1:'+f.id+':'+day,factionId:f.id,name:f.name,day,itemId:f.supply,quantity:2,gain:4,losses,loss:2,completed:p.completed[f.id]===day,owned:s.bag[f.supply]||0};
 });
}
export function completeFactionService(s,offer){
 const p=normalizePolitics(s.politics),changes={};
 const adjust=(id,delta)=>{const before=p.scores[id]||0;const after=bounded(before+delta);p.scores[id]=after;changes[id]=after-before;};
 adjust(offer.factionId,offer.gain);
 for(const id of offer.losses)adjust(id,-offer.loss);
 p.completed[offer.factionId]=offer.day;s.politics=normalizePolitics(p);
 return changes;
}
export const factionName=id=>by[id]?.name||id;
