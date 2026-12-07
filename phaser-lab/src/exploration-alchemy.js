
/** Cycle 08: pure adapters for traversal, senses, crafting and elemental damage. */
import {TILE} from './world.js';
export const EXTRA_FIELD=Object.freeze({invisibilidade:'invisible',aumentar_furtividade:'stealth',velocidade:'speed',respirar_na_agua:'waterBreathing',voar:'flight',visao_a_distancia:'farSight',aumentar_percepcao:'perception',aumentar_ferraria:'smithing',aumentar_encantamento:'enchanting',resistencia_fogo:'resistFire',resistencia_gelo:'resistIce',resistencia_eletricidade:'resistLightning',resistencia_magia:'resistArcane',resistencia_veneno:'resistPoison',fraqueza_fogo:'weakFire',fraqueza_gelo:'weakIce',fraqueza_eletricidade:'weakLightning',fraqueza_magia:'weakArcane',fraqueza_veneno:'weakPoison'});
export const EXTRA_LABELS={invisible:'Invisibilidade',stealth:'Furtividade',speed:'Velocidade',waterBreathing:'Respiração aquática',flight:'Voo',farSight:'Visão distante',perception:'Percepção',smithing:'Ferraria',enchanting:'Encantamento',resistFire:'Resistência ao fogo',resistIce:'Resistência ao gelo',resistLightning:'Resistência elétrica',resistArcane:'Resistência mágica',resistPoison:'Resistência a veneno',weakFire:'Fraqueza ao fogo',weakIce:'Fraqueza ao gelo',weakLightning:'Fraqueza elétrica',weakArcane:'Fraqueza mágica',weakPoison:'Fraqueza a veneno'};
export const power=(f,k)=>f?.timed?.[k]?.remaining>0?f.timed[k].power:0;
export function travelTraits(f){
 return {invisible:power(f,'invisible')>0,stealth:power(f,'stealth'),speedFactor:1+power(f,'speed')*.08+power(f,'dexterity')*.03,swim:power(f,'waterBreathing')>0,fly:power(f,'flight')>0,revealRadius:(power(f,'farSight')+power(f,'perception'))*TILE+2*TILE};
}
export function terrainAllowed(world,x,y,traits={}){
 if(x<0||y<0||y>=world.ground.length||x>=world.ground[y].length)return false;
 if(!world.blocked.has(x+','+y))return true;
 return Boolean(traits.fly||traits.swim&&world.ground[y][x]===7);
}
/** Safe deterministic landing; never teleports through an unlocked obstacle while normal. */
export function safeLanding(world,px,py,lastSafe){
 const x=Math.floor(px/TILE),y=Math.floor(py/TILE);
 if(terrainAllowed(world,x,y))return null;
 if(lastSafe&&terrainAllowed(world,Math.floor(lastSafe.x/TILE),Math.floor(lastSafe.y/TILE)))return lastSafe;
 let best=null,d=Infinity;
 for(let yy=0;yy<world.ground.length;yy++)for(let xx=0;xx<world.ground[yy].length;xx++)if(terrainAllowed(world,xx,yy)){
  const dx=(xx+.5)*TILE,dy=(yy+.5)*TILE,distance=Math.hypot(dx-px,dy-py);if(distance<d){best={x:dx,y:dy};d=distance;}
 }
 return best;
}
export function resourceSignals(world,px,py,collected,traits){
 if(traits.revealRadius<=2*TILE)return [];
 return world.nodes.filter(n=>!collected.has(n.id)&&Math.hypot((n.x+.5)*TILE-px,(n.y+.5)*TILE-py)<=traits.revealRadius);
}
export const craftBonus=(f,skill)=>skill==='forja'?power(f,'smithing'):skill==='encantamento'?power(f,'enchanting'):0;
export function elementalFactor(f,type){
 const key={fire:'Fire',ice:'Ice',lightning:'Lightning',arcane:'Arcane',poison:'Poison'}[type];
 return key?Math.max(.25,1-power(f,'resist'+key)*.08+power(f,'weak'+key)*.08):1;
}
export const SPECIAL_ELEMENT=Object.freeze({'mob-mephit-do-vapor':'fire','mob-mephit-do-gelo':'ice','mob-anomalia-da-agua':'physical','mob-espectro':'arcane','mob-sombra':'arcane'});
export function diseaseExposure(id){return id==='mob-fungo-violeta'||id==='mob-espeto-infectado'?'febre_dos_esporos':null;}
