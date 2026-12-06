/**
 * DG15 — ponte de homologação, NÃO importada pelo runtime.
 * Não converte fixtures DG06/DG07 em itens reais, nem cria condições ou relógio.
 * A entrada é um inventário Phaser já carregado; a saída é um diagnóstico interno
 * e, quando elegível, a simulação pura do executor existente.
 */
import {resolveAlchemyPair} from './alchemy.js';
import {inspectBattlePreparation,applyBattlePreparation,applyExplorationPreparation} from './prepared-use.js';
import {clockPosition} from './carcaca-time.js';

const own=(obj,key)=>Object.hasOwn(obj,key);
const safeId=id=>typeof id==='string'&&/^preparo-[a-zA-Z0-9_-]{1,70}$/.test(id);
const safeKey=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id)&&!['__proto__','constructor','prototype'].includes(id);
const families=new Set(['pocao','veneno','tonico','elixir','balsamo']);
const denied=code=>({ready:false,code});
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
const clone=x=>JSON.parse(JSON.stringify(x));
const origins=e=>e.origens.map(o=>[o.ingrediente,o.intensidade]).sort((a,b)=>a[0].localeCompare(b[0]));
const validResource=(value,max)=>Number.isSafeInteger(value)&&Number.isSafeInteger(max)&&max>=0&&value>=0&&value<=max;
const experimental=p=>own(p,'provenance')||own(p,'classification')||own(p,'impure')||own(p,'potency')||own(p,'duration')||own(p,'knownEffectIds')||own(p,'known')||p.id?.startsWith('preparo-dg06-');

/** Internal only: never expose the returned plan or diagnostic code in player UI. */
export function inspectDG15(preparations,id,curadoria,context){
 if(!['combat','exploration'].includes(context))return denied('contexto_invalido');
 if(!safeId(id)||!Array.isArray(preparations))return denied('inventario_invalido');
 if(preparations.some(p=>!record(p)||!safeId(p.id)))return denied('identidade_invalida');
 if(new Set(preparations.map(p=>p.id)).size!==preparations.length)return denied('identidade_duplicada');
 const p=preparations.find(p=>p.id===id);
 if(!p)return denied('instancia_ausente');
 if(experimental(p))return denied('instancia_experimental');
 if(!families.has(p.family))return denied('familia_invalida');
 if(!Array.isArray(p.ingredients)||p.ingredients.length!==2||!p.ingredients.every(safeKey)||new Set(p.ingredients).size!==2)
  return denied('formato_ingredientes_pendente');
 if(!Array.isArray(p.effects)||!p.effects.length||p.effects.some(e=>!record(e)||!safeKey(e.id))||
    new Set(p.effects.map(e=>e.id)).size!==p.effects.length)return denied('efeitos_invalidos');
 // Legacy snapshots without source metadata are preserved, not silently migrated.
 if(p.effects.some(e=>!Array.isArray(e.origens)))return denied('legado_sem_origens');
 if(p.effects.some(e=>e.origens.length!==2||e.origens.some(o=>!record(o)||!safeKey(o.ingrediente)||!Number.isSafeInteger(o.intensidade)||o.intensidade<1||o.intensidade>3)))
  return denied('origens_invalidas');
 let mix;
 try{
  if(!record(curadoria?.itens)||p.ingredients.some(i=>!own(curadoria.itens,i)))return denied('curadoria_invalida');
  mix=resolveAlchemyPair(curadoria,p.ingredients);
 }catch{return denied('curadoria_invalida')}
 if(!mix.valid||mix.effects.length!==p.effects.length)return denied('lote_divergente');
 for(const e of p.effects){
  const canonical=mix.effects.find(x=>x.id===e.id);
  if(!canonical||e.familia!==canonical.familia||JSON.stringify(origins(e))!==JSON.stringify(origins(canonical)))
   return denied('lote_divergente');
 }
 if(!mix.effects.some(e=>e.familia===p.family))return denied('familia_divergente');
 const checked=inspectBattlePreparation(p);
 if(!checked.ok)return denied('executor_nao_homologado');
 // The existing two restoration executors remain provisional. No new magnitude.
 return {ready:true,code:'restauracao_existente',plan:{id:p.id,context,effectIds:[...checked.ids],duration:null,persistence:null}};
}

/** Public readout has exactly the same shape for hidden/ineligible/missing preparations. */
export function publicDG15Receipt(result){
 return {applied:result?.applied===true,message:result?.applied===true?'Peren utilizou um preparado alquímico.':'Preparo indisponível para uso.'};
}

/** No storage writes, no turn advancement, no time debit. Caller still owns settlement. */
export function simulateDG15({context,character,battle,id,curadoria,maximumHp,maximumMp,worldClock}={}){
 const reject=code=>({applied:false,code});
 if(!record(worldClock)||!Number.isSafeInteger(worldClock.year)||!Number.isSafeInteger(worldClock.day)||!Number.isSafeInteger(worldClock.minute))
  return reject('relogio_indisponivel');
 const time=clockPosition(worldClock);
 const prep=context==='combat'?battle?.preparations:character?.alchemy?.preparations;
 const diagnosis=inspectDG15(prep,id,curadoria,context);
 if(!diagnosis.ready)return reject(diagnosis.code);
 if(context==='combat'){
  if(!validResource(battle.playerHp,battle.playerMaxHp)||battle.playerMaxHp<=0||!validResource(battle.playerMp,battle.playerMaxMp))
   return reject('recursos_invalidos');
  const out=applyBattlePreparation(clone(battle),id);
  if(out.error)return reject('executor_recusou');
  return {applied:true,next:out.state,internalChanges:out.changes,clockPosition:time};
 }
 if(character?.survival?.alive===false)return reject('ator_indisponivel');
 if(!validResource(character.hp,maximumHp)||maximumHp<=0||!validResource(character.mp,maximumMp))return reject('recursos_invalidos');
 try{
  const out=applyExplorationPreparation(clone(character),id,maximumHp,maximumMp);
  if(out.error)return reject('executor_recusou');
  return {applied:true,next:out.character,internalChanges:out.internalChanges,clockPosition:time};
 }catch{return reject('executor_recusou')}
}
