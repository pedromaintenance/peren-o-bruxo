
/** Experimental services based on existing city stations and merchants. */
import {clockPosition} from './carcaca-time.js';
const skills={alquimia:'Alquimia',forja:'Forja',curtume:'Curtume',joalheria:'Joalheria',escrita:'Escrita',encantamento:'Encantamento',cozinha:'Cozinha',arcanismo:'Arcanismo'};
const level=p=>Math.min(100,1+Math.floor(Math.sqrt(Math.max(0,Number(p)||0)*4)));
export function normalizeUrban(raw){
 const day=raw?.trainingDay;
 return {trainingDay:Number.isSafeInteger(day)&&day>=0?day:null};
}
export function urbanOffers(env,c,{maxHp,maxMp}){
 const s=env.character,city=c.cidadesById[s.city];if(!city)return [];
 const stations=city.estacoes||[],merchants=city.mercadores||[],day=Math.floor(clockPosition(env.worlds.clock)/1440);
 const provision=merchants.find(m=>m.perfil==='provisoes'),alchemist=merchants.find(m=>m.perfil==='alquimia');
 const occult=merchants.find(m=>m.perfil==='oculto'),danger=city.perigo||1,offers=[];
 const offer=(id,label,gold,minutes,detail,reason='',extra={})=>{
  const unavailable=env.worlds.clock.dimension!=='carcaca'?'Serviço disponível apenas na Carcaça.':!s.survival?.alive||s.hp<=0?'Peren não pode agir.':reason||(s.gold<gold?'Ouro insuficiente.':'');
  offers.push({id,label,gold,minutes,detail,allowed:!unavailable,reason:unavailable,...extra});
 };
 if(provision||stations.includes('cozinha'))offer('meal','Refeição quente',6+2*danger,20,'+50 saciedade; não consome ração.',s.survival.physiology.diet!=='food'?'Dieta incompatível.':s.survival.hunger>=100?'Saciedade completa.':'',{provider:provision?.nome||'Cozinha local',hunger:50});
 if(provision)offer('lodging','Hospedagem por 6 horas',12+3*danger,360,'Sono de 6 h, mais 15 PV e 10 PM.',s.survival.physiology.sleep!=='required'?'Esta fisiologia não precisa dormir.':s.survival.rest>=100&&s.hp>=maxHp&&s.mp>=maxMp?'Não precisa de recuperação.':'',{provider:provision.nome,sleepHours:6,hp:15,mp:10});
 if(stations.includes('alquimia')&&(alchemist||occult)){
  const provider=(alchemist||occult).nome;
  offer('treat-disease','Tratar Febre dos Esporos',18+4*danger,30,'Remove somente a doença ativa.',!s.alchemy?.field?.disease?'Nenhuma doença tratável.':'',{provider,cure:'disease'});
  offer('treat-toxin','Tratar intoxicação',12+3*danger,20,'Remove somente a intoxicação.',!s.alchemy?.field?.toxin?'Nenhuma intoxicação ativa.':'',{provider,cure:'toxin'});
 }
 const trained=normalizeUrban(s.urban).trainingDay===day;
 for(const skill of [...new Set([...stations.filter(k=>skills[k]),...(stations.includes('escrita')?['arcanismo']:[])])]){
  const current=level(s.skills[skill]),gold=12+danger*2+Math.ceil(current/2);
  offer('train-'+skill,(skill==='arcanismo'?'Estudo orientado: ':'Treinamento: ')+skills[skill],gold,120,'+16 pontos de prática · nível '+current+'/100 · uma sessão diária.',trained?'Sessão diária já realizada.':current>=100?'Habilidade no máximo.':'',{skill,points:16,day,provider:skill==='arcanismo'?'Registros da estação de escrita':'Estação de '+skills[skill]});
 }
 return offers;
}
