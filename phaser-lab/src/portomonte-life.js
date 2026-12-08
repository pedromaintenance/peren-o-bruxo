// C58: provisional daily urban schedule, derived only from the canonical clock.
import {normalizeWorldClock,erisianDate} from './carcaca-time.js';
import {lightForClock} from './world-epoch.js';
import {TOWN_SITES,townWalkable} from './portomonte-map.js';
const hours=Object.freeze({sofia:[6,18],jonathan:[7,23],alina:[8,20],workshop:[8,18],temple:[0,24]});
const fmt=h=>String(h%24).padStart(2,'0')+':00';
export function townOpening(id,clock){
 const c=normalizeWorldClock(clock),window=hours[id];
 if(!window)return {open:true,label:'Acesso livre',hours:'',nextOpen:null};
 const [start,end]=window,h=c.minute/60;
 const open=h>=start&&h<end;
 return {open,label:open?'Aberto':'Fechado',hours:start===0&&end===24?'24 horas':fmt(start)+'–'+fmt(end),nextOpen:open?null:fmt(start)};
}
export function residentRoutine(npc,clock,room=null){
 const c=normalizeWorldClock(clock),opening=townOpening(npc.siteId,c);
 const site=TOWN_SITES.find(s=>s.id===npc.siteId);
 if(!site||!opening.open)return null;
 // Morning at the door, midday at the counter, late afternoon at the door.
 // Positions are a visual schedule, not an independent simulation.
 const inside=c.minute>=11*60&&c.minute<15*60;
 if(room){
  if(room.id!==npc.siteId||!inside)return null;
  return {...npc,position:{x:room.station.x,y:room.station.y},routine:'Atendimento interno'};
 }
 if(inside)return null;
 const afternoon=c.minute>=15*60;
 const pos=afternoon?{x:site.door.x+1,y:site.door.y+1}:npc.position;
 return {...npc,position:townWalkable(pos.x,pos.y)?{...pos}:{...npc.position},routine:afternoon?'Fim de expediente':'Na entrada'};
}
export function townLife(clock,residents=[],room=null){
 const c=normalizeWorldClock(clock),light=lightForClock(c),date=erisianDate(c);
 return {time:date.time,phase:light.label,alpha:light.alpha,night:light.phase==='noite'||light.phase==='madrugada',
  residents:residents.map(n=>residentRoutine(n,c,room)).filter(Boolean),
  sites:Object.fromEntries(TOWN_SITES.map(s=>[s.id,townOpening(s.id,c)]))};
}
