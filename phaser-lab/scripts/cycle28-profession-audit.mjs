import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,purchasePrice,salePrice} from '../src/progress.js';
import {merchantStockIds,merchantAccepts,stockCapacity} from '../src/economy.js';
import {craftRestriction,relicSpec} from '../src/relics.js';
import {REGIONS} from '../src/regions.js';
import assert from 'node:assert/strict';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const reachable=new Set(REGIONS.map(r=>r.city)),tiers={},rows=[];
const trades=['joalheria','curtume','cozinha','escrita','encantamento'];
const states=[{name:'initial',points:9},{name:'experienced',points:2500}];
for(const r of c.receitas.filter(x=>trades.includes(x.pericia))){
 const inputs=r.ingredientes.filter(x=>x.quantidade>0);
 if(r.pericia==='encantamento'){
  const zero=r.ingredientes.filter(x=>x.quantidade===0),tier=tiers[r.nivel]??={recipes:0,zeroGreaterCrystal:0,restricted:0,individualPower:0};
  tier.recipes++;tier.zeroGreaterCrystal+=Number(zero.some(x=>x.item==='mat-cristal-de-alma-maior'));
  tier.restricted+=Number(Boolean(craftRestriction(r.resultado)));tier.individualPower+=Number(Boolean(relicSpec(r.resultado)));
  assert.ok(inputs.length>0,r.id);assert.ok(zero.every(x=>x.item==='mat-cristal-de-alma-maior'),r.id);
 }
 const out=c.itensById[r.resultado];
 for(const city of c.cidades.filter(x=>x.estacoes.includes(r.estacao)&&reachable.has(x.id))){
  const stock=new Set(city.mercadores.flatMap(m=>merchantStockIds(city,m,c)));
  const missing=inputs.filter(x=>!stock.has(x.item)||stockCapacity(c.itensById[x.item])<x.quantidade).map(x=>x.item);
  const buyers=city.mercadores.filter(m=>merchantAccepts(m,out)||merchantStockIds(city,m,c).includes(out.id)).map(m=>m.id);
  const quotes=states.map(({name,points})=>{
   const s=newClassicState();s.city=city.id;s.skills.comercio=points;
   const cost=inputs.reduce((n,x)=>n+purchasePrice(s,c.itensById[x.item],city)*x.quantidade,0);
   const proceeds=salePrice(s,out,city)*r.quantidade;
   return {name,cost,proceeds,margin:proceeds-cost};
  });
  rows.push({recipe:r.id,profession:r.pericia,level:r.nivel,city:city.id,missing,buyers,restriction:craftRestriction(r.resultado),quotes});
 }
}
const summary=Object.fromEntries(trades.map(p=>{
 const a=rows.filter(x=>x.profession===p),local=a.filter(x=>!x.missing.length&&x.buyers.length&&!x.restriction),positive=local.filter(x=>x.quotes[0].margin>0).sort((a,b)=>b.quotes[0].margin-a.quotes[0].margin);
 return [p,{cityRecipePairs:a.length,localChains:local.length,positiveInitialCommerce:positive.length,positiveExperiencedCommerce:local.filter(x=>x.quotes[1].margin>0).length,best:positive.slice(0,5)}];
}));
const report={scope:'Static single-batch quotes: no starting skill guarantee, travel, subsistence, quality effects, daily demand exhaustion, or transaction skill increments. Positive margin is an opportunity, not a demonstrated profession. Only cities reachable through REGIONS. Zero input omitted, not replaced.',tiers,summary,rows};
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});
writeFileSync(new URL('../qa/cycle28-professions.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify({tiers,summary}));
