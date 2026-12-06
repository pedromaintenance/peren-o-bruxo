
/** Cycle 09, experimental adapters: no permanent mutation of base skills. */
export const MASTERY_FIELD=Object.freeze({aumentar_constituicao:'constitution',aumentar_saude:'healthMax',aumentar_magia:'manaMax',aumentar_destreza:'dexterity',aumentar_inteligencia:'intelligence',aumentar_carisma:'charisma',aumentar_destruicao:'destruction',aumentar_restauracao:'restoration'});
export const MASTERY_LABELS={constitution:'Constituição',healthMax:'Saúde máxima',manaMax:'Magia máxima',dexterity:'Destreza',intelligence:'Inteligência',charisma:'Carisma',destruction:'Destruição',restoration:'Restauração'};
export const power=(f,k)=>f?.timed?.[k]?.remaining>0?f.timed[k].power:0;
export const hpBonus=f=>3*(power(f,'constitution')+power(f,'healthMax'));
export const mpBonus=f=>3*power(f,'manaMax');
export const spellDamageBonus=f=>power(f,'intelligence')+2*power(f,'destruction');
export const spellHealingBonus=f=>2*power(f,'restoration');
export const commerceBonus=f=>power(f,'charisma');
export const POISON_ENEMY=Object.freeze({dano_magia:'drainMana',diminuir_magia:'enemyManaCap',diminuir_regeneracao_magia:'enemyManaRegen',diminuir_constituicao:'enemyConstitution',diminuir_destreza:'enemyDexterity',diminuir_velocidade:'enemySlow',infligir_doenca:'enemyDisease'});
export const ENEMY_LABELS={enemyManaCap:'Mana máxima inimiga reduzida',enemyManaRegen:'Regeneração inimiga reduzida',enemyConstitution:'Constituição inimiga reduzida',enemyDexterity:'Destreza inimiga reduzida',enemySlow:'Inimigo lento',enemyDisease:'Inimigo doente',enemyToxin:'Intoxicação inimiga',fear:'Medo',frenzy:'Frenesi'};
export function enemyManaLimit(s,active){return Math.max(0,(s.enemyBaseMana||0)-2*active(s,'enemyManaCap'));}
export function enemyHpLimit(s,active){return Math.max(1,(s.enemyBaseHp||s.maxHp)-2*active(s,'enemyConstitution'));}
export const specialCost=6;
export const TOXIN_SOURCE=new Set(['mob-chuul','mob-grell']);
export const poisonPulse=(remaining,minutes)=>Math.ceil(remaining/10)-Math.ceil(Math.max(0,remaining-minutes)/10);
