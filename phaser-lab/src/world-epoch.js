/**
 * Presença histórica e iluminação da pré-alfa. O único efeito local aprovado
 * para o marco 983 é a invasão a partir da Boca do Abismo.
 * Gualápolis e os dois templos não recebem coordenadas inventadas.
 *
 * Este módulo é PURO: não altera ecologia, inimigos, loot ou saves.
 */
import {WORLD_HISTORY,INITIAL_HISTORY,normalizeWorldClock} from './carcaca-time.js';

export const DAY_PHASES=Object.freeze([
 {id:'madrugada',name:'Madrugada',start:0,end:5,darkness:.34},
 {id:'amanhecer',name:'Amanhecer',start:5,end:8,darkness:.15},
 {id:'dia',name:'Dia',start:8,end:17,darkness:0},
 {id:'crepusculo',name:'Crepúsculo',start:17,end:20,darkness:.17},
 {id:'noite',name:'Noite',start:20,end:24,darkness:.34}
]);

export function lightForClock(clock){
 const c=normalizeWorldClock(clock),hour=c.minute/60;
 const phase=DAY_PHASES.find(x=>hour>=x.start&&hour<x.end)||DAY_PHASES[2];
 return {phase:phase.id,label:phase.name,alpha:phase.darkness,minute:c.minute,
  dimension:c.dimension,year:c.year};
}
export function knownHistory(clock,flags){
 const year=normalizeWorldClock(clock).year;
 const f=flags&&typeof flags==='object'&&!Array.isArray(flags)?flags:{};
 return WORLD_HISTORY.filter(event=>year>=event.year&&event.flags.every(flag=>f[flag]===true));
}
export function regionEpochState(regionId,clock,flags){
 const c=normalizeWorldClock(clock);
 const history=knownHistory(c,flags);
 const invaded=regionId==='boca-abismo'&&history.some(x=>x.id==='invasao-abismo-983');
 return {id:regionId,year:c.year,invaded,riftCountMax:invaded?5:0,
  subtitle:invaded?'A invasão demoníaca atravessa o Abismo.':'',
  atmosphere:invaded?'abismo-invadido':'original'};
}
export function worldChronicleSnapshot(clock,flags){
 const date=normalizeWorldClock(clock),events=knownHistory(date,flags);
 return {year:date.year,initial:INITIAL_HISTORY.map(x=>x.description),
  events:events.map(x=>({id:x.id,year:x.year,title:x.title,description:x.description})),
  headline:events.length?events.at(-1).title:'A Era da Carcaça',
  phase:lightForClock(date).label};
}
export function historicalNotice(event){
 const matched=WORLD_HISTORY.find(x=>x.id===event);
 if(!matched)return null;
 return {id:matched.id,year:matched.year,title:matched.title,description:matched.description};
}
/** Avoid drawing rifts on the entry/exit/blocked tiles. Deterministic positions. */
export function abyssRiftTiles(world){
 if(!world||world.regionId!=='boca-abismo')return [];
 const candidates=[];
 for(let x=9;x<world.width-7;x+=7){
  const trail=world.pathY?.[x];
  if(!Number.isInteger(trail))continue;
  let pos=null;
  for(const offset of [3,-3,4,-4,5,-5]){
   const y=trail+offset,key=x+','+y;
   if(y<=2||y>=world.height-2||world.blocked?.has(key)||
      world.nodes?.some(n=>Math.abs(n.x-x)+Math.abs(n.y-y)<2))continue;
   pos={x,y};break;
  }
  if(pos)candidates.push(pos);
 }
 return candidates.slice(0,5);
}
