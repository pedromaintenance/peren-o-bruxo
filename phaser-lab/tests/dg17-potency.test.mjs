import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {MODELS,DG17_SCHEMA,sourceProfile,compareModels,estimateRestorationQA,estimateTemporaryQA,diagnoseDG17} from '../src/alchemy-potency-dg17.js';
import {resolveDG16,createDG16Bench,brewDG16} from '../src/alchemy-bench-dg16.js';
import {buildCatalogs,newClassicState,stageFromClassic} from '../src/progress.js';
import {inspectDG15} from '../src/alchemy-adapter-dg15.js';
const ref='e651f0aaa1e6881cc0123435e59de24717ae200d';
const gitJSON=path=>JSON.parse(execFileSync('git',['show',ref+':'+path],{maxBuffer:20*1024*1024}));
const combos=gitJSON('data/catalogo-combos-alquimicos.json'),contracts=gitJSON('data/contratos-semanticos-alquimia-53-v1.json');
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)]));
const cur=data.curadoria_ingredientes,ids=Object.keys(cur.itens).sort();
const origins=values=>values.map((intensidade,i)=>({ingrediente:'source-'+i,intensidade}));
const profiles=[];
function enumerate(n,values=[]){
 if(values.length===n){profiles.push(values);return;}
 for(let i=values.at(-1)??3;i>=1;i--)enumerate(n,[...values,i]);
}
for(let n=2;n<=4;n++)enumerate(n);
test('All 31 unordered intensity profiles: exact bounds, same baseline, permutation, monotonicity',()=>{
 assert.equal(profiles.length,31);
 const maxima=Object.fromEntries(MODELS.map(m=>[m,0]));
 for(const values of profiles){
  const input=origins(values),before=JSON.stringify(input);
  const q=compareModels(input,'temporario_qa');
  assert.equal(q.approved,false);assert.equal(q.schema,DG17_SCHEMA);
  assert.deepEqual(q,compareModels([...input].reverse(),'temporario_qa'));
  assert.equal(JSON.stringify(input),before);
  const C=values[0]+values[1],E=values.slice(2).reduce((a,b)=>a+b,0);
  assert.equal(q.profile.core,C);assert.equal(q.profile.extra,E);assert.equal(q.profile.total,C+E);
  assert.deepEqual(MODELS.map(m=>q.models[m].powerEighths),[2*C,2*(C+E),2*C+E,2*C]);
  assert.deepEqual(MODELS.map(m=>q.models[m].durationEighths),[8,8,8,8+2*E]);
  for(const m of MODELS){
   maxima[m]=Math.max(maxima[m],q.models[m].powerEighths);
   for(let j=0;j<input.length;j++)if(input[j].intensidade<3){
    const upgraded=input.map((o,k)=>k===j?{...o,intensidade:o.intensidade+1}:o);
    const next=compareModels(upgraded,'temporario_qa').models[m];
    assert.ok(next.powerEighths>=q.models[m].powerEighths);
    assert.ok(next.durationEighths>=q.models[m].durationEighths);
   }
   if(input.length<4)for(let k=1;k<=3;k++){
    const next=compareModels([...input,{ingrediente:'new',intensidade:k}],'temporario_qa').models[m];
    assert.ok(next.powerEighths>=q.models[m].powerEighths);
    assert.ok(next.durationEighths>=q.models[m].durationEighths);
   }
  }
 }
 assert.deepEqual(maxima,{nucleo:12,aditivo:24,marginal:18,duracao:12});
 const ref=compareModels(origins([2,2]),'temporario_qa');
 for(const m of MODELS){assert.equal(ref.models[m].powerEighths,8);assert.equal(ref.models[m].durationEighths,8);}
});
test('Instantaneous restoration example uses existing 24/12 reference; no time or actor mutation',()=>{
 for(const m of MODELS){
  assert.equal(estimateRestorationQA('restaurar_saude',origins([2,2]),m).amountQA,24);
  assert.equal(estimateRestorationQA('restaurar_magia',origins([2,2]),m).amountQA,12);
  assert.equal(estimateRestorationQA('restaurar_saude',origins([3,3,3,3]),m).durationMinutes,null);
 }
 assert.deepEqual(MODELS.map(m=>estimateRestorationQA('restaurar_saude',origins([3,3,3,3]),m).amountQA),[36,72,54,36]);
 assert.deepEqual(MODELS.map(m=>estimateRestorationQA('restaurar_magia',origins([3,3,3,3]),m).amountQA),[18,36,27,18]);
 assert.equal(estimateRestorationQA('restaurar_magia',origins([2,2,1]),'marginal').amountQA,14);
 assert.deepEqual(MODELS.map(m=>estimateTemporaryQA(origins([3,3,3,3]),m,60).durationMinutesQA),[60,60,60,150]);
 for(const context of ['indefinido','instantaneo_qa'])for(const m of MODELS)
  assert.equal(compareModels(origins([3,3,3]),context).models[m].durationEighths,null);
 assert.throws(()=>estimateRestorationQA('vampirismo',origins([3,3]),'aditivo'));
 assert.throws(()=>estimateTemporaryQA(origins([3,3]),'marginal',0));
 assert.throws(()=>compareModels(origins([3,3]),'permanente'));
});
test('Reject invalid or duplicated origins, invalid model and missing contracts',()=>{
 for(const x of [[],origins([1]),origins([1,1,1,1,1]),origins([0,3]),origins([4,3]),origins([1.5,3]),[{ingrediente:'x',intensidade:2},{ingrediente:'x',intensidade:3}],origins(['3',2])])
  assert.throws(()=>sourceProfile(x));
 assert.throws(()=>estimateRestorationQA('restaurar_saude',origins([2,2]),'bad'));
 assert.throws(()=>diagnoseDG17(cur,combos,{schema:'wrong'},ids.slice(0,2)));
 assert.throws(()=>diagnoseDG17(cur,combos,{...contracts,efeitos:[...contracts.efeitos,contracts.efeitos[0]]},ids.slice(0,2)));
});
test('Audit every canonical pair: all 53 contract IDs, exact source distribution, no numeric promotion',()=>{
 const dist={},rest={},seen=new Set();let valid=0,occurrences=0;
 assert.equal(contracts.efeitos.length,53);
 assert.ok(contracts.efeitos.every(e=>e.aprovacao_numerica===false));
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const d=diagnoseDG17(cur,combos,contracts,[ids[i],ids[j]]);
  if(d.effects.length)valid++;
  assert.equal(d.executable,false);assert.equal(d.approved,false);assert.equal(d.finalDominantEffect,null);assert.equal(d.quality,null);
  for(const e of d.effects){
   seen.add(e.id);occurrences++;
   const k=e.comparison.profile.core;dist[k]=(dist[k]||0)+1;
   assert.equal(e.finalPower,null);assert.equal(e.finalDuration,null);assert.equal(e.unit,null);
   if(e.restorationEstimatesQA){rest[e.id]??={};rest[e.id][k]=(rest[e.id][k]||0)+1;}
   else assert.equal(e.comparison.scenario,'indefinido');
   assert.ok(MODELS.every(m=>e.comparison.models[m].durationEighths===null));
  }
 }
 assert.equal(valid,1365);assert.equal(occurrences,1477);assert.equal(seen.size,53);
 assert.deepEqual(dist,{2:311,3:451,4:549,5:148,6:18});
 assert.deepEqual(rest,{restaurar_saude:{3:8,4:28},restaurar_magia:{3:12,4:67,5:12}});
 console.log('DG17: 6105 pares; 1365 válidos; 1477 ocorrências; distribuição 311/451/549/148/18.');
});
test('DG16 real brew stays sealed; diagnostics cannot create power, final dominance or timer',()=>{
 const c=buildCatalogs(data),base=newClassicState();
 const pair=['ing-blue-mountain-flower','ing-butterfly-wing'];
 const s=createDG16Bench(stageFromClassic(base,c));
 const tx=brewDG16(s,c,combos,{txId:'dg17',ingredients:pair});
 assert.equal(tx.receipt.valid,true);
 const p=tx.next.preparations[0],before=JSON.stringify(tx.next);
 const result=diagnoseDG17(cur,combos,contracts,p.ingredients);
 assert.equal(result.effects[0].id,'restaurar_saude');
 assert.equal(result.executable,false);
 assert.equal(p.potency,null);assert.equal(p.duration,null);
 assert.equal(inspectDG15([p],p.id,cur,'combat').ready,false);
 assert.equal(JSON.stringify(tx.next),before);
 for(let i=0;i<ids.length;i++){
  const ingredients=[ids[i],ids[(i+1)%ids.length],ids[(i+17)%ids.length],ids[(i+41)%ids.length]];
  for(const list of [ingredients.slice(0,3),ingredients]){
   const q=diagnoseDG17(cur,combos,contracts,list),mix=resolveDG16(cur,combos,list);
   assert.deepEqual(q.classification,mix.classification);
   assert.deepEqual(q.effects.map(e=>e.id),mix.effects.map(e=>e.id));
   assert.deepEqual(q,diagnoseDG17(cur,combos,contracts,[...list].reverse()));
  }
 }
});
