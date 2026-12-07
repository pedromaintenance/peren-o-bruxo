// Pilot only: opted in by QA, not by the live game.
// Fixed regional pressure preserves the player's ability to outgrow early biomes.
export const REGIONAL_PRESSURE=Object.freeze({
 1:Object.freeze({hp:1,attack:1,defense:1}),
 2:Object.freeze({hp:1.15,attack:1.15,defense:1.1}),
 3:Object.freeze({hp:1.35,attack:1.4,defense:1.2}),
 4:Object.freeze({hp:1.65,attack:1.65,defense:1.35}),
 5:Object.freeze({hp:2,attack:2,defense:1.5})
});
export function regionalCombatStats(base,danger){
 const factor=REGIONAL_PRESSURE[danger]||REGIONAL_PRESSURE[1];
 return {hp:Math.max(1,Math.round(base.hp*factor.hp)),attack:Math.max(1,Math.round(base.attack*factor.attack)),defense:Math.max(0,Math.round(base.defense*factor.defense))};
}
