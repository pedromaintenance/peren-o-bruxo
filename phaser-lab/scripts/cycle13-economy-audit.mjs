
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,purchasePrice,salePrice} from '../src/progress.js';
import {merchantStockIds,stockCapacity,preparationValue} from '../src/economy.js';
import {REGIONS,buildExpedition} from '../src/regions.js';
import {REGION_FAUNA} from '../src/bestiary.js';
import {BATTLE_MONSTERS} from '../src/combat.js';
import {alchemyLoot} from '../src/alchemy-sources.js';
import {resolveAlchemyMix,classifyMix} from '../src/alchemy.js';
import {resourceAction} from '../src/ecology.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const s=newClassicState(),cur=c.curadoria_ingredientes,ingredients=Object.keys(cur.itens),rows=[],loops=[],routes=[];
for(const city of c.cidades){
 const ids=ingredients.filter(id=>city.mercadores.some(m=>merchantStockIds(city,m,c).includes(id)));
 const opportunities=[];
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const mix=resolveAlchemyMix(cur,[ids[i],ids[j]]);if(!mix.valid)continue;
  const p={...classifyMix(mix.effects),ingredients:mix.ingredientIds,effects:mix.effects};
  const input=p.ingredients.reduce((n,id)=>n+purchasePrice(s,c.itensById[id],city),0),sale=preparationValue(p,c);
  opportunities.push({ingredients:p.ingredients,input,sale,gross:sale-input,afterSeven:preparationValue(p,c,7)-input,minutes:66,profitPerHour:(sale-input)*60/66});
 }
 for(const id of ids){const item=c.itensById[id],buy=purchasePrice(s,item,city),sell=salePrice(s,item,city);if(sell>buy)loops.push({city:city.id,id,buy,sell});}
 rows.push({city:city.id,alchemyBuyer:city.mercadores.some(m=>m.perfil==='alquimia'),ingredientStock:ids.length,profitablePairs:opportunities.filter(x=>x.gross>0).length,opportunities:opportunities.sort((a,b)=>b.gross-a.gross)});
}
for(const region of REGIONS){
 const city=c.cidadesById[region.city],w=buildExpedition(region.id+'-economy-c13');
 const collection=w.nodes.filter(n=>cur.itens[n.itemId]).map(n=>({id:n.itemId,gross:n.count*salePrice(s,c.itensById[n.itemId],city),minutes:resourceAction(n,w).minutes}));
 const combat=(REGION_FAUNA[region.id]||[]).map(id=>{const m=BATTLE_MONSTERS[id];return {id,gross:m.gold+Object.entries(alchemyLoot(id,m.drop)).reduce((n,[item,q])=>n+q*salePrice(s,c.itensById[item],city),0),hp:m.hp,attack:m.attack};});
 routes.push({region:region.id,danger:region.danger,travelMinutes:120+region.danger*60,collectionGross:collection.reduce((n,x)=>n+x.gross,0),collectionMinutes:collection.reduce((n,x)=>n+x.minutes,0),combat});
}
const report={scope:'Base skill, one sampled map per region; gross theoretical liquidation, not guaranteed sales. Combat costs, food, path time and risk omitted; no realized profitability claim. Local crafting opportunities only sellable in cities with alchemy buyer.',loops,rows,routes};
if(loops.length)throw Error('Positive same-city resale loop');
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});writeFileSync(new URL('../qa/cycle13-economy-audit.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify({cities:rows.map(({city,alchemyBuyer,ingredientStock,profitablePairs})=>({city,alchemyBuyer,ingredientStock,profitablePairs})),routes:routes.map(({region,danger,collectionGross,collectionMinutes})=>({region,danger,collectionGross,collectionMinutes})),sameCityLoops:loops.length}));
