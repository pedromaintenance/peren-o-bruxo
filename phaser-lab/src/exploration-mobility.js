/** DG33 — temporary exploration projections; do not mutate terrain or clocks. */
import {modifierBonus} from './alchemy-modifiers.js';
export const BASE_ZOOM=1.4;
export const NO_MOBILITY=Object.freeze({speedPercent:0,visionPercent:0,invisible:false});
export function mobilityProjection(character){
 return Object.freeze({
  speedPercent:modifierBonus(character,'travel_speed'),
  visionPercent:modifierBonus(character,'field_vision'),
  invisible:modifierBonus(character,'invisible')===1
 });
}
export function boostedSpeed(base,mobility=NO_MOBILITY){
 return base*(1+mobility.speedPercent/100);
}
export function explorationZoom(mobility=NO_MOBILITY){
 return BASE_ZOOM/(1+mobility.visionPercent/100);
}
export function playerVisibility(mobility=NO_MOBILITY){
 return mobility.invisible?.45:1;
}
