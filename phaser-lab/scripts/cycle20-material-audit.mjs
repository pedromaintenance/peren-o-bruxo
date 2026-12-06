import {DUNGEONS} from '../src/dungeons.js';
import {craftRestriction} from '../src/relics.js';

import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {REGIONS} from '../src/regions.js';
import {ECOLOGY} from '../src/ecology.js';
import {ALCHEMY_NODES,ALCHEMY_LOOT} from '../src/alchemy-sources.js';
import {REGION_FAUNA} from '../src/bestiary.js';
import {BATTLE_MONSTERS} from '../src/combat.js';
import {merchantStockIds} from '../src/economy.js';
import {buildCatalogs,newClassicState} from '../src/progress.js';
import {materialProfile,MATERIALS} from '../src/materials.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const raw=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)]));
const c=buildCatalogs(raw),cities=new Set(REGIONS.map(r=>r.city)),sources={};
const mark=(id,via,place)=>{if(!c.itensById[id])return;(sources[id]??=[]).push({via,place});};
for(const r of REGIONS){
 for(const item of r.resources)mark(item.id,'collect',r.id);
 for(const [id] of [...(ECOLOGY[r.id]||[]),...(ALCHEMY_NODES[r.id]||[])])mark(id,'collect',r.id);
 for(const m of REGION_FAUNA[r.id]||[]){mark(BATTLE_MONSTERS[m]?.drop,'drop',r.id);for(const id of ALCHEMY_LOOT[m]||[])mark(id,'drop',r.id);}
}
for(const city of c.cidades.filter(x=>cities.has(x.id)))for(const m of city.mercadores)for(const id of merchantStockIds(city,m,c))mark(id,'merchant',city.id);
const stations=new Set(c.cidades.filter(x=>cities.has(x.id)).flatMap(x=>x.estacoes));
function closure(seed){
 const obtained=new Set(seed);let changed=true;while(changed){changed=false;for(const rec of raw.receitas)if(!craftRestriction(rec.resultado)&&stations.has(rec.estacao)&&rec.ingredientes.every(x=>x.quantidade===0||obtained.has(x.item))&&!obtained.has(rec.resultado)){obtained.add(rec.resultado);changed=true;}}
 return obtained;
}
const renewable=closure(Object.keys(sources)),initial=closure([...Object.keys(sources),...Object.keys(newClassicState().bag),...Object.values(newClassicState().equip).filter(Boolean)]);
const rows=raw.receitas.filter(r=>r.resultado.startsWith('eq-')||r.resultado.startsWith('dmg-')||r.resultado.startsWith('mat-')).map(r=>({id:r.id,result:r.resultado,station:r.estacao,level:r.nivel,stationAvailable:stations.has(r.estacao)&&!craftRestriction(r.resultado),restriction:craftRestriction(r.resultado),renewableInputs:r.ingredientes.every(x=>x.quantidade===0||renewable.has(x.item)),missing:r.ingredientes.filter(x=>x.quantidade>0&&!renewable.has(x.item)).map(x=>x.item),initialInputs:r.ingredientes.every(x=>x.quantidade===0||initial.has(x.item))}));
const finiteSources=DUNGEONS.map(d=>({region:d.regionId,site:d.seed,material:d.material,quantity:1,guarded:true}));
const report={finiteSources,scope:'Structural reachability only: ignores gold, skill, quantities, time, historical locks and finite stock. A source is declared, not guaranteed. Excludes unreachable Shadar-Riverie. No inference of actual dragon population.',sources,materials:raw.itens.filter(x=>x.categoria==='material').map(x=>({id:x.id,renewable:renewable.has(x.id),sources:sources[x.id]||[]})),recipes:rows,profiles:Object.entries(MATERIALS).map(([id,p])=>({id,...p,upgradeMaterialAvailable:renewable.has(p.material)})),equipmentModels:raw.itens.filter(x=>x.id.startsWith('eq-')).map(x=>({id:x.id,profile:materialProfile(x.id).name}))};
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});writeFileSync(new URL('../qa/cycle20-material-audit.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify({models:report.equipmentModels.length,profiles:report.profiles.length,recipes:rows.length,structurallyReachable:rows.filter(x=>x.stationAvailable&&x.renewableInputs).length,unavailableMaterials:report.materials.filter(x=>!x.renewable).map(x=>x.id),blockedRecipes:rows.filter(x=>!x.stationAvailable||!x.renewableInputs).map(x=>x.id)},null,2));
