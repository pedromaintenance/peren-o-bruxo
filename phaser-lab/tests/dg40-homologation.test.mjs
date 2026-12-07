import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup} from '../src/progress.js';
import {resolveAlchemyPair} from '../src/alchemy.js';
import {buildPotency,RESTORATION_BASE} from '../src/alchemy-potency.js';
import {inspectBattlePreparation} from '../src/prepared-use.js';
import {regenerationPlan} from '../src/alchemy-regeneration.js';
import {modifierPlan,RULES} from '../src/alchemy-modifiers.js';
import {inspectHostilePreparation,HOSTILE_RULES} from '../src/hostile-preparations.js';
import {balmPlan} from '../src/armor-treatments.js';
import {evolutionPlan} from '../src/alchemy-evolution.js';
import {auditProduction} from '../src/production-planning.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const matrix=JSON.parse(readFileSync(new URL('../../docs/dg40-matriz-alquimica.json',import.meta.url)));
const rows=new Map(matrix.propriedades.map(x=>[x.id,x])),cur=c.curadoria_ingredientes,ids=Object.keys(cur.itens).sort();
const supported=new Set([...Object.keys(RESTORATION_BASE),'regenerar_saude','regenerar_magia',...Object.keys(RULES),...Object.keys(HOSTILE_RULES),'vampirismo']);
const check=fn=>{try{return Boolean(fn());}catch{return false;}};
const available=p=>[inspectBattlePreparation(p).ok,check(()=>regenerationPlan(p)),check(()=>modifierPlan(p)),inspectHostilePreparation(p).ok,check(()=>balmPlan(p)),check(()=>evolutionPlan(p))].some(Boolean);
function prepared(q){return {id:'preparo-audit',family:q.effects[0].familia,ingredients:q.ingredientIds,effects:q.effects,provenance:'dg29-pair-v1',potency:buildPotency(q.effects)};}
test('DG40: exact 53 canonical properties and 23 executable IDs, 30 explicit dependencies',()=>{
 const all=new Set(Object.values(cur.itens).flatMap(x=>x.atributos.map(a=>a.id)));
 assert.equal(rows.size,53);assert.deepEqual([...rows.keys()].sort(),[...all].sort());
 assert.equal(supported.size,23);
 assert.deepEqual(matrix.propriedades.filter(x=>x.status==='experimental').map(x=>x.id).sort(),[...supported].sort());
 assert.equal(matrix.propriedades.filter(x=>x.status==='bloqueado').length,30);
 assert.ok(matrix.propriedades.every(x=>x.aprovacao_autoral_numerica===false&&(x.status==='experimental'?x.via&&x.ciclo:x.dependencia)));
});
test('DG40: exhaust all 6105 pairs, confirm exclusive recipe counts and no partial application of blocked properties',()=>{
 const count=new Map();let pairs=0,valid=0;
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  pairs++;const q=resolveAlchemyPair(cur,[ids[i],ids[j]]);
  if(!q.valid)continue;
  valid++;
  if(q.effects.length===1){const id=q.effects[0].id;count.set(id,(count.get(id)||0)+1);assert.equal(available(prepared(q)),supported.has(id),id);}
  if(q.effects.some(e=>!supported.has(e.id)))assert.equal(available(prepared(q)),false,q.ingredientIds.join('+'));
 }
 assert.equal(pairs,6105);assert.equal(valid,1365);
 for(const row of rows.values())assert.equal(row.pares_exclusivos,count.get(row.id)||0,row.id);
});
test('DG40: each implemented property has a real canonical brew, valid backup and at least one reachable executor',()=>{
 for(const id of supported){
  const row=rows.get(id),raw=newClassicState();assert.ok(row.exemplo_fontes,id);
  for(const ingredient of row.exemplo_fontes)raw.bag[ingredient]=2;
  const env=stageFromClassic(raw,c),tx=applyTransaction(env,{type:'brewPair',ingredients:row.exemplo_fontes},c),p=tx.result.preparation;
  assert.equal(tx.result.valid,true,id);assert.deepEqual(p.effects.map(e=>e.id),[id]);
  assert.equal(available(p),true,id);
  const restored=validatePhaserBackup(JSON.stringify(tx.next),c);
  assert.deepEqual(restored.character.alchemy.preparations,[p],id);
  assert.equal(restored.preparationRegistry.records[p.id].status,'available');
 }
});
test('DG40: production dependencies and catalog quantities remain exact, no invented substitutions',()=>{
 const a=auditProduction(c);
 assert.equal(c.itens.length,2785);assert.equal(c.receitas.length,2316);
 assert.equal(a.dependencies.length,0);assert.equal(a.shared.length,35);
 assert.equal(a.ingotCandidates.length,5);assert.ok(a.ingotCandidates.every(x=>!x.approved));
});
