
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolveAlchemyMix,classifyMix} from '../src/alchemy.js';
import {applyFieldPreparation,processingOptions,processPreparation} from '../src/field-alchemy.js';
import {newBattle,stepBattle,defaultProfile} from '../src/combat.js';
export const cur=JSON.parse(readFileSync(new URL('../../data/curadoria_ingredientes.json',import.meta.url)));
export const ids=Object.keys(cur.itens).sort();
export function auditRecipes(available=null){
 const effects=Object.fromEntries([...new Set(Object.values(cur.itens).flatMap(x=>x.atributos.map(e=>e.id)))].sort().map(id=>[id,{pairs:0,solo:0,field:0,battle:0,refined:0,firstField:null,firstBattle:null,firstRefined:null}]));
 const counts={pairs:0,valid:0,failed:0,impure:0,field:0,battle:0,refined:0};
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  if(available&&(!available.has(ids[i])||!available.has(ids[j])))continue;
  counts.pairs++;const mix=resolveAlchemyMix(cur,[ids[i],ids[j]]);
  if(!mix.valid){counts.failed++;continue;}counts.valid++;
  const p={id:'preparo-a',advanced:1,...classifyMix(mix.effects),ingredients:mix.ingredientIds,effects:mix.effects};
  if(p.classification==='impure')counts.impure++;
  const char={hp:40,mp:20,equip:{weapon:'w',armor:'a'},alchemy:{preparations:[p],field:{disease:{id:'febre_dos_esporos',elapsed:10}}}};
  let field=false,battle=false,refined=false;
  try{field=applyFieldPreparation(char,p,null,114,68).alchemy.preparations.length===0;}catch{}
  const b=newBattle({type:'mob-ettercap',name:'Alvo'},{...defaultProfile(),hp:40,mp:20,weaponId:'w',preparations:[p]},'audit');
  const action=stepBattle(b,'prepared:preparo-a',()=>0);battle=!action.error&&action.state.preparations.length===0;
  for(const option of processingOptions(p))if(option.type==='refinePreparation'){
   const q=processPreparation(p,option);try{refined=applyFieldPreparation({...char,alchemy:{...char.alchemy,preparations:[q]}},q,q.effects[0].id==='aumentar_forca'?'weapon':'armor',114,68).alchemy.preparations.length===0;}catch{}
  }
  for(const route of ['field','battle','refined'])if(({field,battle,refined})[route])counts[route]++;
  for(const e of p.effects){const row=effects[e.id];row.pairs++;if(p.effects.length===1)row.solo++;
   for(const route of ['field','battle','refined'])if(({field,battle,refined})[route]){row[route]++;const k='first'+route[0].toUpperCase()+route.slice(1);if(!row[k])row[k]=p.ingredients;}
  }
 }
 return {scope:'all canonical pairs; use/coat accepted by real executor, not certification of downstream impact; refino evaluated without city cost; wounded player, fungal disease, weapon equipped, single Ettercap',counts,effects};
}
if(process.argv[1]?.endsWith('alchemy-integration-audit.mjs')){const report=auditRecipes();mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});writeFileSync(new URL('../qa/cycle10-alchemy-audit.json',import.meta.url),JSON.stringify(report,null,2));console.log(report.counts);}
