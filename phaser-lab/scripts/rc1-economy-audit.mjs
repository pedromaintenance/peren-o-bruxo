
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {REGIONS} from '../src/regions.js';
import {REGION_FAUNA} from '../src/bestiary.js';
import {BATTLE_MONSTERS} from '../src/combat.js';
import {ECOLOGY} from '../src/ecology.js';
import {ALCHEMY_NODES,ALCHEMY_LOOT} from '../src/alchemy-sources.js';
import {merchantStockIds,preparationValue} from '../src/economy.js';
import {newClassicState,buildCatalogs,purchasePrice,skillLevel} from '../src/progress.js';
import {resolveAlchemyMix,classifyMix} from '../src/alchemy.js';
import {auditRecipes,cur,ids} from './alchemy-integration-audit.mjs';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const start=newClassicState();
const sources=Object.fromEntries(ids.map(id=>[id,[]]));
function source(id,kind,place){if(sources[id]&&!sources[id].some(s=>s.kind===kind&&s.place===place))sources[id].push({kind,place});}
for(const id of Object.keys(start.bag))source(id,'initial','Portomonte');
for(const region of REGIONS){
 for(const item of region.resources)source(item.id,'collect',region.id);
 for(const [id] of ECOLOGY[region.id]||[])source(id,'collect',region.id);
 for(const [id] of ALCHEMY_NODES[region.id]||[])source(id,'collect',region.id);
 for(const id of REGION_FAUNA[region.id]||[]){source(BATTLE_MONSTERS[id]?.drop,'drop',region.id);for(const extra of ALCHEMY_LOOT[id]||[])source(extra,'drop',region.id);}
}
for(const city of c.cidades)for(const merchant of city.mercadores||[])for(const id of merchantStockIds(city,merchant,c))source(id,'merchant',city.id);
const available=new Set(ids.filter(id=>sources[id].length)),starter=new Set(ids.filter(id=>start.bag[id]>0)),recurrent=new Set(ids.filter(id=>sources[id].some(x=>x.kind!=='initial')));
const global=auditRecipes(),reachable=auditRecipes(available),initial=auditRecipes(starter),repeatable=auditRecipes(recurrent);
const availableEffect=row=>row.field+row.battle+row.refined>0;
const city=c.cidadesById[start.city],merchants=city.mercadores||[];
const sold=ids.filter(id=>merchants.some(m=>merchantStockIds(city,m,c).includes(id)));
const margins=[];
for(let i=0;i<sold.length;i++)for(let j=i+1;j<sold.length;j++){
 const m=resolveAlchemyMix(cur,[sold[i],sold[j]]);if(!m.valid)continue;
 const p={...classifyMix(m.effects),ingredients:m.ingredientIds,effects:m.effects};
 const cost=sold.slice(i,i+1).concat(sold[j]).reduce((n,id)=>n+purchasePrice(start,c.itensById[id],city),0),revenue=preparationValue(p,c);
 margins.push({ingredients:p.ingredients,cost,revenue,gross:revenue-cost});
}
const report={scope:'Declared acquisition sources in current code, not encounter guarantees or actual route completion. Initial skill, unit price snapshot; excludes travel/time and merchant limits.',ingredients:{total:ids.length,withDeclaredSource:available.size,repeatable:recurrent.size,initial:starter.size,withoutSource:ids.filter(id=>!available.has(id)),sources},recipes:{global:global.counts,reachable:reachable.counts,initial:initial.counts,repeatable:repeatable.counts,globalAccepted:Object.keys(global.effects).filter(id=>availableEffect(global.effects[id])),reachableAccepted:Object.keys(reachable.effects).filter(id=>availableEffect(reachable.effects[id])),repeatableAccepted:Object.keys(repeatable.effects).filter(id=>availableEffect(repeatable.effects[id])),withoutReachableRecipe:Object.keys(reachable.effects).filter(id=>!availableEffect(reachable.effects[id]))},economy:{startingGold:start.gold,startingAlchemyPoints:start.skills.alquimia,startingAlchemyLevel:skillLevel(start.skills.alquimia),refinementMinimumPoints:Math.ceil(19**2/4),purificationMinimumPoints:Math.ceil(39**2/4),portomontePurchasedPairMargins:margins.sort((a,b)=>b.gross-a.gross)}};
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});writeFileSync(new URL('../qa/rc1-economy-audit.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify({ingredients:report.ingredients.withDeclaredSource,recipes:report.recipes,startingAlchemyLevel:report.economy.startingAlchemyLevel,margins:report.economy.portomontePurchasedPairMargins},null,2));
