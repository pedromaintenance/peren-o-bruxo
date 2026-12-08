// C56: provisional dialogue and pixel palettes, tied to canonical merchant IDs.
// No currency, quests, reputation or save mutations occur here.
import {TOWN_SITES,TILE_SIZE,townWalkable} from './portomonte-map.js';
const definitions=[
 {site:'sofia',colors:['#6e8d69','#d0b98c','#664d37'],lines:[['Sobre seu ofício','Trabalho com ervas e tônicos. Os refugiados de Portomonte precisam deles.'],['Sobre a cidade','Aqui, marinheiros e camponeses encontram abrigo.']]},
 {site:'jonathan',colors:['#9d6349','#d3aa83','#493329'],lines:[['Sobre a taverna','Tenho provisões para quem chega cansado da estrada.'],['Notícias da costa','Marinheiros trazem notícias quando voltam ao porto.']]},
 {site:'alina',colors:['#76658d','#bc9c83','#36343d'],lines:[['Sobre suas mercadorias','Minhas relíquias vêm de recifes profanados.'],['Sobre as conchas','Nem tudo que o mar devolve é inofensivo.']]}
];
export function townResidents(city){
 if(city?.id!=='portomonte')return [];
 return definitions.flatMap(d=>{
  const site=TOWN_SITES.find(s=>s.id===d.site),merchant=city.mercadores?.find(m=>m.id===site?.merchant);
  if(!merchant)return [];
  const position={x:site.door.x+1,y:site.door.y};
  if(!townWalkable(position.x,position.y))return [];
  return [{id:merchant.id,name:merchant.nome,description:merchant.descricao,siteId:site.id,position,colors:[...d.colors],topics:d.lines.map(([label,text])=>({label,text}))}];
 });
}
export function residentNear(residents,px,py,radius=40){
 let result=null,dist=radius;
 for(const npc of residents){
  const d=Math.hypot(px-(npc.position.x+.5)*TILE_SIZE,py-(npc.position.y+.5)*TILE_SIZE);
  if(d<=dist){result=npc;dist=d;}
 }
 return result;
}
export function townTarget(residents,px,py,site){
 const npc=residentNear(residents,px,py);
 if(npc)return {id:'npc:'+npc.id,name:npc.name,action:'talk',npc};
 return site||null;
}
