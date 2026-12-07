/** DG32 — explicit preview typing of existing charged attacks.
 * No inference from monster resistance, weakness, category or name.
 * All ordinary attacks and unmapped specials retain their former physical type.
 */
export const SPECIAL_DAMAGE_TYPES=Object.freeze({
 'mob-mephit-do-vapor':'fire',
 'mob-mephit-do-gelo':'ice',
 'mob-sombra':'arcane',
 'mob-espectro':'arcane'
});
export const DAMAGE_TYPES=Object.freeze(['physical','fire','ice','arcane','electricity','poison']);
export const PLAYABLE_RESISTANCES=Object.freeze(['fire','ice','arcane']);
export function incomingDamageType(enemyId,powerful){
 return powerful&&Object.hasOwn(SPECIAL_DAMAGE_TYPES,enemyId)?SPECIAL_DAMAGE_TYPES[enemyId]:'physical';
}
export function copyResistances(source){
 const values={};
 for(const type of PLAYABLE_RESISTANCES){
  const n=source?.[type]??0;
  if(!Number.isSafeInteger(n)||n<0||n>90)throw Error('Resistência de combate inválida.');
  if(n)values[type]=n;
 }
 return values;
}
/** Integer percent reduction after general defense/guard. No immunity in this
 * provisional model. Existing enemy damageFactor remains independent.
 */
export function mitigateIncomingDamage(damage,type,resistances){
 if(!Number.isSafeInteger(damage)||damage<0||!DAMAGE_TYPES.includes(type))throw Error('Dano tipado inválido.');
 const values=copyResistances(resistances);
 const percent=Object.hasOwn(values,type)?values[type]:0;
 return {damage:damage===0?0:Math.max(1,Math.ceil(damage*(100-percent)/100)),percent};
}
