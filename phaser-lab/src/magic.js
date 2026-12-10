/** Executable spells only. Catalog numbers validated against canonical data. */
export const SPELLS=Object.freeze([
 {
  "id": "mag-raio-de-fogo",
  "name": "Raio de Fogo",
  "school": "evocação",
  "level": 0,
  "mana": 3,
  "power": 8,
  "effect": "fire",
  "label": "Fogo",
  "mode": "damage",
  "requirement": 4,
  "book": "scroll-raio-de-fogo",
  "field": false
 },
 {
  "id": "mag-raio-de-gelo",
  "name": "Raio de Gelo",
  "school": "evocação",
  "level": 0,
  "mana": 3,
  "power": 7,
  "effect": "ice",
  "label": "Gelo",
  "mode": "damage",
  "requirement": 4,
  "book": "scroll-raio-de-gelo",
  "field": false
 },
 {
  "id": "mag-misseis-magicos",
  "name": "Mísseis Mágicos",
  "school": "evocação",
  "level": 1,
  "mana": 7,
  "power": 9,
  "effect": "arcane",
  "label": "Arcano",
  "mode": "damage",
  "requirement": 14,
  "book": "scroll-misseis-magicos",
  "field": false
 },
 {
  "id": "mag-armadura-arcana",
  "name": "Armadura Arcana",
  "school": "abjuração",
  "level": 1,
  "mana": 7,
  "power": 0,
  "effect": "shield",
  "label": "Proteção",
  "mode": "shield",
  "requirement": 14,
  "book": "scroll-armadura-arcana",
  "field": false
 },
 {
  "id": "mag-curar-ferimentos",
  "name": "Curar Ferimentos",
  "school": "evocação",
  "level": 1,
  "mana": 7,
  "power": 16,
  "effect": "heal",
  "label": "Cura",
  "mode": "heal",
  "requirement": 14,
  "book": "scroll-curar-ferimentos",
  "field": true
 },
 {
  "id": "mag-maos-flamejantes",
  "name": "Mãos Flamejantes",
  "school": "evocação",
  "level": 1,
  "mana": 7,
  "power": 12,
  "effect": "fire",
  "label": "Fogo",
  "mode": "damage",
  "requirement": 14,
  "book": "scroll-maos-flamejantes",
  "field": false
 },
 {
  "id": "mag-toque-chocante",
  "name": "Toque Chocante",
  "school": "evocação",
  "level": 0,
  "mana": 3,
  "power": 9,
  "effect": "lightning",
  "label": "Eletricidade",
  "mode": "damage",
  "requirement": 4,
  "book": "scroll-toque-chocante",
  "field": false
 },
 {
  "id": "mag-bola-de-fogo",
  "name": "Bola de Fogo",
  "school": "evocação",
  "level": 3,
  "mana": 15,
  "power": 18,
  "effect": "fire",
  "label": "Fogo",
  "mode": "damage",
  "requirement": 34,
  "book": "scroll-bola-de-fogo",
  "field": false
 }
]);
export const MAGIC_BY_ID=Object.freeze(Object.fromEntries(SPELLS.map(s=>[s.id,s])));
export const healingAmount=spell=>Math.max(16,spell.power+18);
export const STUDY_COST=22,STUDY_POINTS=15,STUDY_MINUTES=90;
export const LEARN_MINUTES=60;
// A reusable duration container. Durations are in combat rounds, never real time.
export function addTimedEffect(effects,id,rounds){return {...effects,[id]:Math.max(effects?.[id]||0,rounds)};}
export function tickTimedEffects(effects){return Object.fromEntries(Object.entries(effects||{}).filter(([,n])=>n>1).map(([id,n])=>[id,n-1]));}
export function spellDescription(s){return s.mode==='shield'?'Reduz em 50% o dano recebido durante três rodadas.':s.mode==='heal'?'Recupera até '+healingAmount(s)+' PV de Peren. Também pode ser usada fora do combate.':s.effect==='fire'?'Dano de fogo e queimadura, salvo resistência.':s.effect==='ice'?'Dano de gelo e interrupção; não congela em rodadas consecutivas, salvo resistência ao gelo.':s.effect==='lightning'?'Dano elétrico; sem estado secundário nesta versão.':'Dano arcano.';}
