
import {politicsDay,politicalSnapshot} from './factions.js';
import {REGION_BY_ID} from './regions.js';
import {REGION_FAUNA} from './bestiary.js';
const occupied=new Set(['garganta','drakport','eldroth']);
const refugeByCity={thargrid:'thargrid',ironwood:'ironwood','boca-abismo':'pacto-boca'};
const contracts={thargrid:{city:'thargrid',region:'thargrid',enemy:'mob-grifo'},ironwood:{city:'ironwood',region:'ironwood',enemy:'mob-ettercap'}};
const score=(s,id)=>s?.politics?.scores?.[id]||0;
export function normalizePoliticalGameplay(raw){
 const refuge={},claimed={};
 for(const id of Object.values(refugeByCity)){const d=raw?.refuge?.[id];if(Number.isSafeInteger(d)&&d>=0)refuge[id]=d;}
 for(const id of Object.keys(contracts)){const d=raw?.claimed?.[id];if(Number.isSafeInteger(d)&&d>=0)claimed[id]=d;}
 let contract=null;const t=raw?.contract,k=contracts[t?.factionId];
 if(k&&Number.isSafeInteger(t.day)&&t.day>=0&&t.id==='hunt-v1:'+t.factionId+':'+t.day)contract={id:t.id,factionId:t.factionId,day:t.day,done:t.done===true};
 return {refuge,claimed,contract};
}
export function borderQuote(s,region,mode='regular'){
 if(!['regular','clandestine'].includes(mode))throw Error('Modo de viagem inválido.');
 const crossing=occupied.has(region.city)&&s.city!==region.city;
 if(!crossing){if(mode==='clandestine')throw Error('Rota clandestina disponível apenas ao entrar em território ocupado.');return {mode,gold:0,minutes:0,inspection:false,nominal:0};}
 if(mode==='clandestine')return {mode,gold:0,minutes:60,inspection:false,nominal:0};
 const n=score(s,'corte'),nominal=n<=-30?12:n<=-10?5:0,gold=Math.min(Math.max(0,s.gold||0),nominal);
 return {mode,gold,nominal,minutes:nominal?(n<=-30?30:15)+(gold<nominal?30:0):0,inspection:nominal>0};
}
export function guardPolicy(s,regionId,enemyId){
 if(regionId!=='drakport'||enemyId!=='mob-sentinela-de-drakport')return {sightBonus:0,ignore:false};
 const n=score(s,'corte');return {sightBonus:n<=-30?2:n<=-10?1:0,ignore:n>=30};
}
export function refugeOffer(env){
 const s=env.character,id=refugeByCity[s.city],day=politicsDay(env.worlds.clock);
 if(!id||score(s,id)<30||!politicalSnapshot(env).actors.some(f=>f.id===id))return null;
 return {id:'refuge-v1:'+id+':'+day,factionId:id,day,used:normalizePoliticalGameplay(s.politicalGameplay).refuge[id]===day,hp:15,rest:20,minutes:60};
}
export function huntReward(k,c){return Math.max(1,Math.round(c.monstrosById[k.enemy].ouro*(1+REGION_BY_ID[k.region].danger*.25)));}
export function huntOffer(env,c){
 const s=env.character,day=politicsDay(env.worlds.clock),state=normalizePoliticalGameplay(s.politicalGameplay);
 const entry=Object.entries(contracts).find(([id,k])=>k.city===s.city&&score(s,id)>=10&&c.monstrosById[k.enemy]&&REGION_FAUNA[k.region]?.includes(k.enemy));
 if(!entry||state.contract)return null;
 const [factionId,k]=entry;if(state.claimed[factionId]===day)return null;
 return {id:'hunt-v1:'+factionId+':'+day,factionId,day,...k,gold:huntReward(k,c)};
}
export function huntStatus(s,c){
 const t=normalizePoliticalGameplay(s.politicalGameplay).contract;if(!t)return null;
 const k=contracts[t.factionId];return {...t,...k,gold:huntReward(k,c)};
}
export function registerHuntVictory(s,region,enemy){
 const p=normalizePoliticalGameplay(s.politicalGameplay),t=p.contract;
 if(t&&!t.done&&contracts[t.factionId].region===region&&contracts[t.factionId].enemy===enemy){t.done=true;s.politicalGameplay=p;return true;}return false;
}
