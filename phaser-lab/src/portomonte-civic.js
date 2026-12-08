// C59 — public notices derive from existing orders, trust and political state.
// No new faction affiliation or economic ledger is created.
import {dailyOrder,relationInfo} from './relations.js';
import {politicalSnapshot} from './factions.js';
import {borderQuote} from './political-gameplay.js';
import {professionalOffers,professionalStatus} from './professional-orders.js';
import {purchasePrice} from './progress.js';
import {REGION_BY_ID} from './regions.js';
import {townOpening} from './portomonte-life.js';
import {TILE_SIZE} from './portomonte-map.js';
export const CIVIC_BOARD=Object.freeze({id:'civic-board',name:'Mural de Portomonte',action:'board',position:Object.freeze({x:16,y:16})});
export function civicBoardNear(px,py){
 return Math.hypot(px-(CIVIC_BOARD.position.x+.5)*TILE_SIZE,py-(CIVIC_BOARD.position.y+.5)*TILE_SIZE)<=42?CIVIC_BOARD:null;
}
const sites={alquimia:'sofia',provisoes:'jonathan',oculto:'alina'};
export function civicNotices(env,c){
 const s=env.character,city=c.cidadesById[s.city];
 if(city?.id!=='portomonte')return [];
 const cards=city.mercadores.flatMap(m=>{
  const order=dailyOrder(env,c,m.id);if(!order)return [];
  const rel=relationInfo(s,city,m),opening=townOpening(sites[m.perfil],env.worlds.clock);
  const item=order.kind==='item'?c.itensById[order.itemId]:null;
  const owned=item?s.bag[item.id]||0:0;
  const gold=item?Math.min(order.base,purchasePrice(s,item,city)*order.quantity):null;
  const demand=item?order.quantity+'× '+item.nome:'Preparado da família '+order.family;
  const eligible=s.survival.alive&&s.hp>0&&env.worlds.clock.dimension==='carcaca'&&opening.open&&!order.completed;
  return [{id:order.id,kind:'order',title:m.nome,description:m.descricao,
   demand,detail:order.completed?'Encomenda concluída. Nova oferta amanhã.':demand+(item?' · '+owned+' na bolsa · '+gold+' moedas':' · selecionar preparado no mercado'),
   consequence:'Entrega: +'+order.trust+' reputação local e pessoal · 20 min. Confiança '+rel.personal+'/100 · cidade '+rel.local+'/100.',
   status:order.completed?'Entregue':!opening.open?'Fechado · abre '+opening.nextOpen:'Em aberto',
   action:eligible?(item?'deliver':'market'):null,allowed:eligible&&(!item||owned>=order.quantity),merchantId:m.id,
   command:item?{type:'fulfillOrder',id:order.id,merchantId:m.id}:null}];
 });
 const active=professionalStatus(env,c),offers=professionalOffers(env,c),available=offers.filter(q=>q.allowed);
 cards.push({id:'professional',kind:'professional',title:'Trabalho e ofícios',
  description:'Encomendas de produção e coleta da cidade.',
  detail:active?active.label+' · '+Math.max(0,Math.floor(active.remaining/60))+'h restantes':available.length+' oferta(s) elegível(is) de '+offers.length+'.',
  consequence:active?'Entrega ou cancelamento seguem os requisitos, prazos e reputação do contrato.':'Aceitar e produzir pelo sistema profissional; a remuneração depende do contrato.',
  status:active?'Contrato ativo':'Quadro de trabalho',action:'services',allowed:s.survival.alive&&env.worlds.clock.dimension==='carcaca'});
 const p=politicalSnapshot(env),corte=p.actors.find(f=>f.id==='corte'),quote=borderQuote(s,REGION_BY_ID.drakport);
 const resistance=p.actors.filter(f=>['thargrid','ironwood'].includes(f.id)).map(f=>f.name+' '+f.score).join(' · ');
 cards.push({id:'routes',kind:'news',title:'Notícias das rotas',
  description:'Corte da Rainha da Noite e resistência: relações registradas no mundo.',
  detail:'Corte: '+(corte?.standing||'Neutro')+' ('+(corte?.score||0)+'). '+resistance+'.',
  consequence:quote.inspection?'Entrada regular em Drakport: '+quote.gold+' moedas e '+quote.minutes+' min adicionais.':'Entrada regular em Drakport: sem fiscalização adicional por reputação.',
  status:'Informação política',action:null,allowed:false});
 cards.push({id:'history',kind:'news',title:'Crônica da Carcaça',description:'Notícias confirmadas pelo calendário erisiano.',
  detail:p.temple,consequence:'Portomonte não oferece serviço de facção no sistema atual. Encomendas locais não alteram pontuação de facções.',
  status:'Crônica',action:null,allowed:false});
 return cards;
}
