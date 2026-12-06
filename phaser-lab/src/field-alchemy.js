
/** Experimental cycle 07: world-time effects, explicit processing and permanent changes. */
import {classifyMix,mixIntensity} from './alchemy.js';
import {EXTRA_FIELD,EXTRA_LABELS,elementalFactor} from './exploration-alchemy.js';
import {MASTERY_FIELD,MASTERY_LABELS,poisonPulse,hpBonus,mpBonus} from './alchemy-mastery.js';
export const FIELD_MINUTES=60,BALM_MINUTES=240,REFINEMENT_LEVEL=20,PURIFICATION_LEVEL=40;
export const FIELD_EFFECTS={...EXTRA_FIELD,...MASTERY_FIELD,aumentar_forca:'strength',aumentar_defesa:'defense',regenerar_saude:'regenHp',regenerar_magia:'regenMp'};
const SLOT={aumentar_forca:'weapon',aumentar_defesa:'armor'};
const LABEL={...EXTRA_LABELS,...MASTERY_LABELS,strength:'Força',defense:'Defesa',regenHp:'Regeneração PV',regenMp:'Regeneração PM'};
const valid=n=>Number.isInteger(n)&&n>=2&&n<=6;
export function normalizeField(raw,equip={}){
 const timed={},balms={},permanent={};
 for(const k of Object.values(FIELD_EFFECTS)){const e=raw?.timed?.[k];if(valid(e?.power)&&Number.isInteger(e.remaining)&&e.remaining>0&&e.remaining<=60)timed[k]={power:e.power,remaining:e.remaining};}
 for(const k of ['weapon','armor']){const e=raw?.balms?.[k];if(equip[k]&&e?.item===equip[k]&&valid(e.power)&&Number.isInteger(e.remaining)&&e.remaining>0&&e.remaining<=240)balms[k]={item:e.item,power:e.power,remaining:e.remaining};}
 if(valid(raw?.permanent?.health))permanent.health=raw.permanent.health;
 const v=raw?.vampire;return {timed,balms,permanent,toxin:valid(raw?.toxin?.power)&&Number.isInteger(raw.toxin.remaining)&&raw.toxin.remaining>0&&raw.toxin.remaining<=60?{power:raw.toxin.power,remaining:raw.toxin.remaining}:null,disease:raw?.disease?.id==='febre_dos_esporos'?{id:'febre_dos_esporos',elapsed:Number.isSafeInteger(raw.disease.elapsed)?Math.min(1000000,Math.max(0,raw.disease.elapsed)):0}:null,vampire:v&&Number.isInteger(v.elapsed)&&v.elapsed>=0?{elapsed:Math.min(4320,v.elapsed)}:null};
}
export const vampireStage=f=>!f?.vampire?0:f.vampire.elapsed>=4320?3:f.vampire.elapsed>=1440?2:1;
export const permanentHp=f=>(f?.permanent?.health||0)*3+(vampireStage(f)===3?20:0);
export const fieldPower=(f,k)=>f?.timed?.[k]?.remaining>0?f.timed[k].power:0;
export const balmPower=(f,k)=>f?.balms?.[k]?.remaining>0?f.balms[k].power:0;
export function fieldSummary(f){
 const out=Object.entries(f?.timed||{}).map(([k,e])=>LABEL[k]+' +'+e.power+' · '+e.remaining+' min');
 for(const [k,e] of Object.entries(f?.balms||{}))out.push('Bálsamo '+(k==='weapon'?'arma':'armadura')+' +'+e.power+' · '+e.remaining+' min');
 if(f?.permanent?.health)out.push('Elixir vital: +'+f.permanent.health*3+' PV máximos (permanente)');
 if(vampireStage(f))out.push('Vampirismo '+vampireStage(f)+'/3 · '+['','Latente','Em transformação','Vampiro'][vampireStage(f)]);
 if(f?.toxin)out.push('Intoxicação · '+f.toxin.remaining+' min');
 if(f?.disease)out.push('Febre dos esporos · '+f.disease.elapsed+' min');
 return out;
}
export function processingOptions(p){
 if(p?.advanced!==1||!Array.isArray(p.effects)||!p.effects.length)return [];
 if(p.classification==='impure')return p.effects.filter(e=>['aumentar_carisma','diminuir_forca'].includes(e.id)).map(e=>({type:'purifyPreparation',remove:e.id,label:'Separar '+e.nome}));
 if(['elixir','balsamo'].includes(p.family)||p.classification==='combo'||p.effects.length!==1)return [];
 const id=p.effects[0].id;
 if(SLOT[id])return [{type:'refinePreparation',family:'balsamo',label:'Refinar em bálsamo'}];
 if(['aumentar_saude','vampirismo'].includes(id))return [{type:'refinePreparation',family:'elixir',label:'Refinar em elixir'}];
 return [];
}
export function processPreparation(p,cmd){
 const opt=processingOptions(p).find(o=>o.type===cmd.type&&(o.family?o.family===cmd.family:o.remove===cmd.remove));
 if(!opt)throw Error('Processamento incompatível.');
 if(cmd.type==='purifyPreparation'){const effects=p.effects.filter(e=>e.id!==cmd.remove);return {...p,...classifyMix(effects),effects,separated:[...(p.separated||[]),cmd.remove]};}
 return {...p,family:opt.family,name:(opt.family==='balsamo'?'Bálsamo de ':'Elixir de ')+p.effects[0].nome,refined:true};
}
export function applyFieldPreparation(s,p,slot,maxHp,maxMp){
 if(p?.advanced!==1||s.hp<=0||s.survival?.alive===false||p.classification==='impure'||!p.effects?.length||new Set(p.effects.map(e=>e.id)).size!==p.effects.length)throw Error('Preparado indisponível.');
 const effects=p.effects.map(e=>({id:e.id,power:mixIntensity(e)}));if(effects.some(e=>!valid(e.power)))throw Error('Intensidade inválida.');
 const field=normalizeField(s.alchemy.field,s.equip);let hp=s.hp,mp=s.mp;
 if(['pocao','tonico'].includes(p.family)){
  if(effects.some(e=>!FIELD_EFFECTS[e.id]&&!['restaurar_saude','restaurar_magia','curar_doenca'].includes(e.id)))throw Error('Uma ou mais propriedades não têm execução em campo.');
  for(const e of effects)if(FIELD_EFFECTS[e.id]){const k=FIELD_EFFECTS[e.id];field.timed[k]={power:Math.max(field.timed[k]?.power||0,e.power),remaining:60};}
  maxHp+=hpBonus(field)-hpBonus(s.alchemy.field);maxMp+=mpBonus(field)-mpBonus(s.alchemy.field);
  for(const e of effects){if(e.id==='curar_doenca'){if(!field.disease&&effects.length===1)throw Error('Nenhuma doença ativa.');field.disease=null;}else if(e.id==='restaurar_saude')hp=Math.min(maxHp,hp+24);else if(e.id==='restaurar_magia')mp=Math.min(maxMp,mp+12);else{const k=FIELD_EFFECTS[e.id];field.timed[k]={power:Math.max(field.timed[k]?.power||0,e.power),remaining:60};}}
 }else if(p.family==='balsamo'&&p.refined===true){
  if(effects.length!==1||SLOT[effects[0].id]!==slot||!s.equip?.[slot])throw Error('Escolha o equipamento compatível equipado.');
  if(field.balms[slot])throw Error('Já existe bálsamo ativo.');
  field.balms[slot]={item:s.equip[slot],power:effects[0].power,remaining:240};
 }else if(p.family==='elixir'&&p.refined===true&&effects.length===1){
  const e=effects[0];
  if(e.id==='aumentar_saude'){if(field.permanent.health)throw Error('Elixir vital já utilizado.');field.permanent.health=e.power;}
  else if(e.id==='vampirismo'){if(field.vampire)throw Error('Transformação já iniciada.');field.vampire={elapsed:0};}
  else throw Error('Elixir sem executor.');
 }else throw Error('Preparado indisponível para esta via.');
 return {...s,hp,mp,alchemy:{...s.alchemy,field,preparations:s.alchemy.preparations.filter(x=>x.id!==p.id)}};
}
export function advanceField(field,equip,minutes){
 const next=normalizeField(field,equip);let hp=0,mp=0,diseaseDamage=0,toxinDamage=0;
 if(!Number.isSafeInteger(minutes)||minutes<0)throw Error('Tempo inválido.');
 if(next.toxin){const t=next.toxin;const span=Math.min(minutes,t.remaining);for(let elapsed=1;elapsed<=span;elapsed++)if(poisonPulse(t.remaining-elapsed+1,1)){const sample={timed:Object.fromEntries(Object.entries(next.timed).filter(([,e])=>e.remaining>=elapsed))};toxinDamage+=Math.ceil(t.power*elementalFactor(sample,'poison'));}t.remaining-=minutes;if(t.remaining<=0)next.toxin=null;}
 for(const [k,e] of Object.entries(next.timed)){const after=Math.max(0,e.remaining-minutes),ticks=Math.ceil(e.remaining/10)-Math.ceil(after/10);if(k==='regenHp')hp+=ticks*e.power;if(k==='regenMp')mp+=ticks*e.power;if(after===0)delete next.timed[k];else e.remaining=after;}
 for(const [k,e] of Object.entries(next.balms)){e.remaining-=minutes;if(e.remaining<=0)delete next.balms[k];}
 if(next.vampire)next.vampire.elapsed=Math.min(4320,next.vampire.elapsed+minutes);
 if(next.disease){const before=next.disease.elapsed;next.disease.elapsed=Math.min(1000000,before+minutes);diseaseDamage=2*(Math.floor(next.disease.elapsed/60)-Math.floor(before/60));}
 return {field:next,hp,mp,diseaseDamage,toxinDamage};
}
