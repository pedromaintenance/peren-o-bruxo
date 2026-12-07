import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,toCombatProfile,maxClassicHp,maxClassicMp} from '../src/progress.js';
import {buildPotency,marginalPowerEighths,validatePotency,restorationAmount,potencyLabel,POTENCY_MODEL} from '../src/alchemy-potency.js';
import {inspectBattlePreparation,applyBattlePreparation} from '../src/prepared-use.js';
import {newBattle,stepBattle} from '../src/combat.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)))]));
const c=buildCatalogs(data),copy=x=>JSON.parse(JSON.stringify(x));
const health=['ing-imp-stool','ing-butterfly-wing','ing-blue-mountain-flower','ing-rock-warbler-egg'];
const weak=['ing-imp-stool','ing-eye-of-sabre-cat'];
const mana=['ing-ectoplasm','ing-creep-cluster','ing-pearl','ing-frost-salts'];
const inactive=['ing-felsaad-tern-feathers','ing-imp-stool','ing-butterfly-wing'];
const fairy=['ing-nightshade','ing-daedra-heart','ing-dragon-s-tongue'];
const fresh=()=>stageFromClassic({...newClassicState(),hp:40,mp:10,bag:{...newClassicState().bag,...Object.fromEntries([...health,...weak,...mana,...inactive,...fairy].map(id=>[id,10]))}},c);
const brew=(s,ingredients)=>applyTransaction(s,{type:ingredients.length===2?'brewPair':'brewMix',ingredients},c);
const use=(s,id)=>applyTransaction(s,{type:'usePreparation',id,context:'exploration'},c);
const load=s=>validatePhaserBackup(JSON.stringify(s),c);
test('DG29: all 31 unordered intensity profiles match DG17 marginal formula and are permutation invariant',()=>{
 let count=0;
 function walk(a,min,n){
  if(a.length===n){
   const desc=[...a].sort((x,y)=>y-x),expected=2*(desc[0]+desc[1])+desc.slice(2).reduce((s,x)=>s+x,0);
   const origins=a.map((intensidade,i)=>({ingrediente:'source-'+i,intensidade}));
   assert.equal(marginalPowerEighths(origins),expected);assert.equal(marginalPowerEighths([...origins].reverse()),expected);
   for(const [id,base] of [['restaurar_saude',24],['restaurar_magia',12]])assert.deepEqual(buildPotency([{id,origens:origins}]),{model:POTENCY_MODEL,restorations:[{id,powerEighths:expected,amount:Math.floor((base*expected+4)/8)}]});
   count++;return;
  }
  for(let i=min;i<=3;i++)walk([...a,i],i,n);
 }
 for(let n=2;n<=4;n++)walk([],1,n);
 assert.equal(count,31);
 for(const bad of [[],[{ingrediente:'a',intensidade:1},{ingrediente:'a',intensidade:2}],[{ingrediente:'a',intensidade:0},{ingrediente:'b',intensidade:3}]])assert.throws(()=>marginalPowerEighths(bad));
});
test('DG29: real health mixtures restore 18/24/30/36 PV; unrelated source does not add power',()=>{
 for(const [ids,expected] of [[weak,18],[health.slice(0,2),24],[health.slice(0,3),30],[health,36],[inactive,24]]){
  const s=fresh(),q=brew(s,ids),p=q.result.preparation;
  assert.deepEqual(p.effects.map(e=>e.id),['restaurar_saude']);
  assert.equal(restorationAmount(p,'restaurar_saude'),expected);
  assert.match(potencyLabel(p),new RegExp('\\+'+expected+' PV'));
  assert.deepEqual(q.next.preparationRegistry.records[p.id].source,p);
  const restored=load(q.next),used=use(restored,p.id);
  assert.equal(used.next.character.hp,Math.min(restored.character.hp+expected,maxClassicHp(restored.character,c)));
  assert.equal(used.next.character.mp,restored.character.mp);
  assert.equal(use(used.next,p.id).applied,false);
 }
});
test('DG29: real magic sources restore 15/18/21 PM in shared battle and exploration executor',()=>{
 for(const [n,expected] of [[2,15],[3,18],[4,21]]){
  const q=brew(fresh(),mana.slice(0,n)),p=q.result.preparation,s=q.next;
  assert.deepEqual(p.effects.map(e=>e.id),['restaurar_magia']);
  assert.equal(restorationAmount(p,'restaurar_magia'),expected);
  const b=newBattle({type:'mob-ettercap',name:'Ettercap'},toCombatProfile(s,c),'murin::potency-'+n);
  const spent=stepBattle(b,'prepared:'+p.id,()=>.1);assert.equal(spent.error,undefined);
  assert.equal(spent.state.playerMp,Math.min(b.playerMp+expected,b.playerMaxMp));
  const finished=applyTransaction(s,{type:'escape',battle:{...spent.state,status:'fled'}},c);
  assert.equal(finished.next.preparationRegistry.records[p.id].settlement.domain,'battle');
  const out=use(s,p.id);assert.equal(out.next.character.mp,Math.min(s.character.mp+expected,maxClassicMp(s.character)));
 }
});
test('DG29: DG28 pairs and DG27 advanced legacy retain fixed amounts, without retroactive rewriting',()=>{
 for(const ids of [weak,health]){
  const q=brew(fresh(),ids),s=copy(q.next),p=s.character.alchemy.preparations[0];
  p.provenance=ids.length===2?'dg28-pair-v1':'dg27-preview-v1';delete p.potency;
  s.preparationRegistry.records[p.id].source=copy(p);
  const loaded=load(s);assert.equal(restorationAmount(loaded.character.alchemy.preparations[0],'restaurar_saude'),24);
  assert.equal(use(loaded,p.id).next.character.hp,loaded.character.hp+24);
 }
});
test('DG29: reject missing/altered model or amount even if both registered copies edited; no partial application',()=>{
 const q=brew(fresh(),health),s=q.next,id=q.result.preparation.id;
 for(const mutate of [p=>delete p.potency,p=>p.potency.model='aditivo',p=>p.potency.restorations[0].amount=999,p=>p.potency.restorations[0].powerEighths=1,p=>p.potency.duration=60]){
  const bad=copy(s),p=bad.character.alchemy.preparations[0];mutate(p);bad.preparationRegistry.records[id].source=copy(p);
  assert.throws(()=>load(bad),/Potência/);assert.equal(inspectBattlePreparation(p).ok,false);
 }
 const legacy={...copy(q.result.preparation),provenance:'dg27-preview-v1'};assert.throws(()=>validatePotency(legacy),/Potência inesperada/);
 const full=copy(s);full.character.hp=maxClassicHp(full.character,c);full.character.mp=maxClassicMp(full.character);
 assert.throws(()=>use(full,id),/máximo/);assert.equal(full.character.alchemy.preparations.length,1);
});
test('DG29: no new effect executor or arbitrary duration; unsupported whole mixture remains unavailable',()=>{
 const q=brew(fresh(),fairy),p=q.result.preparation;
 assert.equal(p.classification.name,'Poção da Fada');assert.deepEqual(p.potency.restorations,[]);
 assert.equal(potencyLabel(p),'');assert.equal(inspectBattlePreparation(p).ok,false);
 const b={playerHp:30,playerMp:10,playerMaxHp:120,playerMaxMp:70,preparations:[p]};
 assert.equal(applyBattlePreparation(b,p.id).state,b);
 assert.equal(p.potency.duration,undefined);
});
