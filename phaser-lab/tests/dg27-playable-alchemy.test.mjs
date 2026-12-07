import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveAlchemyPair,resolveAlchemyMix,validateAdvancedPreparation} from '../src/alchemy.js';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,marketQuote} from '../src/progress.js';
import {inspectBattlePreparation} from '../src/prepared-use.js';
import {clockPosition} from '../src/carcaca-time.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)))]));
const c=buildCatalogs(data),cur=c.curadoria_ingredientes;
const health=['ing-felsaad-tern-feathers','ing-imp-stool','ing-butterfly-wing'],fairy=['ing-nightshade','ing-daedra-heart','ing-dragon-s-tongue'],impure=['ing-blisterwort','ing-canis-root','ing-daedra-heart','ing-dragon-s-tongue'],invalid=['ing-felsaad-tern-feathers','ing-vampire-dust','ing-charred-skeever-hide'];
const fresh=ids=>stageFromClassic({...newClassicState(),hp:50,bag:{...newClassicState().bag,...Object.fromEntries(ids.map(id=>[id,2]))}},c);
const brew=(s,ingredients)=>applyTransaction(s,{type:'brewMix',ingredients},c);
test('DG27: all 6105 pairs preserve exact legacy resolution',()=>{
 const ids=Object.keys(cur.itens);let count=0;
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const old=resolveAlchemyPair(cur,[ids[i],ids[j]]),next=resolveAlchemyMix(cur,[ids[j],ids[i]]);
  assert.deepEqual({valid:next.valid,ingredientIds:next.ingredientIds,effects:next.effects},old);count++;
 }
 assert.equal(count,6105);
});
test('DG27: three sources, source-specific knowledge, exact stock and one clock charge, saved playable restoration',()=>{
 const s=fresh(health),before=JSON.stringify(s),out=brew(s,health),p=out.result.preparation;
 assert.equal(out.result.cost.items,3);assert.equal(out.result.cost.minutes,50);assert.equal(clockPosition(out.next.worlds.clock)-clockPosition(s.worlds.clock),50);
 assert.equal(out.next.character.actions,s.character.actions);assert.equal(out.next.character.skills.alquimia,s.character.skills.alquimia+7);
 for(const id of health)assert.equal(out.next.character.bag[id],1);
 assert.deepEqual(p.effects.map(e=>e.id),['restaurar_saude']);
 assert.deepEqual(out.next.character.alchemy.known[health[1]],['restaurar_saude']);assert.equal(out.next.character.alchemy.known[health[0]],undefined);
 assert.deepEqual(p,validateAdvancedPreparation(p,cur));assert.equal(inspectBattlePreparation(p).ok,true);
 const loaded=validatePhaserBackup(JSON.stringify(out.next),c);
 const use=applyTransaction(loaded,{type:'usePreparation',id:p.id,context:'exploration'},c);
 assert.equal(use.next.character.hp,Math.min(loaded.character.hp+24,114));assert.equal(use.next.character.alchemy.preparations.length,0);
 assert.equal(applyTransaction(use.next,{type:'usePreparation',id:p.id,context:'exploration'},c).applied,false);
 assert.equal(JSON.stringify(s),before);
});
test('DG27: canonical fairy synergy and four-source impurity preserve all effects; sale and application blocked',()=>{
 for(const [ingredients,name,kind] of [[fairy,'Poção da Fada','sinergia'],[impure,'Impuro','impuro']]){
  const s=fresh(ingredients),out=brew(s,ingredients),p=out.result.preparation;
  assert.equal(p.classification.name,name);assert.equal(p.classification.kind,kind);
  assert.deepEqual(p.effects,resolveAlchemyMix(cur,[...ingredients].reverse()).effects);
  assert.equal(out.result.cost.items,ingredients.length);assert.equal(inspectBattlePreparation(p).ok,false);
  assert.throws(()=>marketQuote(out.next,c,{type:'sellPreparation',id:p.id}),/Comércio de preparados avançados/);
  const altered=JSON.parse(JSON.stringify(out.next));altered.character.alchemy.preparations[0].effects.pop();
  assert.throws(()=>validatePhaserBackup(JSON.stringify(altered),c),/Composição/);
 }
});
test('DG27: failed mixtures consume exact ingredients, invalid commands and full capacity never mutate',()=>{
 const s=fresh(invalid),o=brew(s,invalid);assert.equal(o.result.valid,false);assert.equal(o.result.cost.items,3);assert.equal(o.next.character.alchemy.failed,1);assert.equal(o.next.character.alchemy.preparations.length,0);
 const before=JSON.stringify(s);
 for(const ids of [[invalid[0],invalid[0],invalid[1]],[...invalid,'missing'],[...invalid,'x','y'],invalid.slice(0,2)])assert.throws(()=>brew(s,ids));
 assert.equal(JSON.stringify(s),before);
 const f=fresh(health);f.character.alchemy.preparations=Array.from({length:400},(_,i)=>({id:'preparo-old-'+i,family:'pocao',ingredients:health.slice(0,2),effects:[{id:'restaurar_saude'}]}));
 const full=JSON.stringify(f);assert.throws(()=>brew(f,health),/Capacidade/);assert.equal(JSON.stringify(f),full);
});
test('DG27: unique mint after restore-like revision mismatch and existing used ledger',()=>{
 const s=fresh(health);s.character.alchemy.preparations=[{id:'preparo-1',family:'pocao',ingredients:health.slice(0,2),effects:[{id:'restaurar_saude'}]}];
 s.ledger['prepared-use:preparo-2']={type:'usePreparation'};
 const o=brew(s,health);assert.equal(o.result.preparation.id,'preparo-3');assert.equal(o.next.character.alchemy.preparations.length,2);
});
