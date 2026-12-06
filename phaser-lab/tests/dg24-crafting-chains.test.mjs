import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DG24_SCHEMA,CRAFTS,auditDG24,createDG24,executePlanDG24,previewPlanDG24} from '../src/crafting-chains-dg24.js';
import {buildCatalogs,validatePhaserBackup} from '../src/progress.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)]));
const c=buildCatalogs(data),copy=x=>JSON.parse(JSON.stringify(x));
const levels=Object.fromEntries(CRAFTS.map(k=>[k,100]));
const select=(id,city,batches=1,op=id)=>({id:op,recipe:id,city,batches});
const recipes=new Map(data.receitas.map(r=>[r.id,r]));
const dagger='rec-adaga-de-ferrugem',ring='rec-anel-de-ferrugem',ingot='rec-lingote-de-ferrugem';
const steps=[
 select(dagger,'thargrid'),select(ring,'thargrid'),select('rec-traje-de-couro-curtido','thargrid'),
 select('rec-ensopado-de-rio','portomonte'),select('rec-grimorio-acalmar-emocoes','garganta'),select('rec-forjar-algemas-dimensionais','garganta')
];
const stockFor=steps=>{
 const m=new Map();
 for(const s of steps)for(const i of recipes.get(s.recipe).ingredientes){
  const k=s.city+':'+i.item,l=m.get(k)||{id:'stock-'+m.size,item:i.item,city:s.city,quantity:0};
  l.quantity+=i.quantidade*s.batches;m.set(k,l);
 }
 return [...m.values()];
};
const state=(steps,stock=stockFor(steps),patch={})=>createDG24(data,{stock,projects:[...new Set(steps.map(s=>s.recipe))],levels,...patch});
const exec=(s,steps,txId='one')=>executePlanDG24(s,data,{txId,steps});
const deny=(s,fn,pattern)=>{const before=JSON.stringify(s);assert.throws(fn,pattern);assert.equal(JSON.stringify(s),before);};
test('Complete candidate audit finds 2316 isolated recipe outputs, 35 shared inputs and 70 blocked ingot candidates',()=>{
 const a=auditDG24(data);
 assert.equal(a.recipeCount,2316);assert.equal(a.distinctOutputs,2316);assert.equal(a.distinctInputs,129);
 assert.deepEqual(a.counts,{alquimia:1744,forja:89,joalheria:14,curtume:20,cozinha:16,escrita:320,encantamento:113});
 assert.equal(a.shared.length,35);assert.deepEqual(a.dependencies,[]);
 assert.equal(a.ingotCandidates.length,5);
 assert.equal(a.ingotCandidates.reduce((n,r)=>n+r.consumers.length,0),70);
 assert.ok(a.ingotCandidates.every(r=>r.approved===false&&r.substitution===null&&r.ratio===null&&r.consumers.length===14));
 assert.deepEqual(a.shared.find(r=>r.item==='mat-tinta-runica').crafts,{escrita:320,encantamento:113});
});
test('Six traditional crafts reserve exact real recipe quantities, in local lots, without granting playable outputs',()=>{
 const s=state(steps),before=JSON.stringify(s),catalog=JSON.stringify(data);
 assert.equal(s.schema,DG24_SCHEMA);
 assert.throws(()=>validatePhaserBackup(JSON.stringify(s),c));
 const q=previewPlanDG24(s,data,{txId:'one',steps});assert.equal(q.ready,true);
 assert.equal(JSON.stringify(s),before);
 const out=exec(s,steps);
 assert.equal(out.receipt.executable,false);
 assert.equal(out.next.operations.length,6);
 assert.ok(out.next.lots.filter(x=>x.origin==='fixture').every(x=>x.remaining===0));
 for(const op of out.next.operations){
  const lot=out.next.lots.find(x=>x.id===op.output),r=recipes.get(op.recipe);
  assert.equal(lot.item,r.resultado);assert.equal(lot.quantity,r.quantidade);assert.equal(lot.city,op.city);assert.equal(lot.executable,false);
 }
 assert.deepEqual(q.operations,out.receipt.operations);
 assert.equal(JSON.stringify(s),before);assert.equal(JSON.stringify(data),catalog);
});
test('Shared stock competition rolls back whole multi-project plan; explicit locations are not teleportation',()=>{
 const pair=steps.slice(0,2),s=state(pair,[{id:'iron',item:'mat-ferro-bruto',city:'thargrid',quantity:1},{id:'gem',item:'mat-po-de-gema',city:'thargrid',quantity:1}]);
 deny(s,()=>exec(s,pair),/Estoque local/);
 assert.equal(previewPlanDG24(s,data,{txId:'one',steps:pair}).ready,false);
 const a=exec(s,[pair[0]]).next;
 deny(a,()=>exec(a,[pair[1]],'two'),/Estoque local/);
 const away=state([pair[0]],[{id:'iron',item:'mat-ferro-bruto',city:'garganta',quantity:1}]);
 deny(away,()=>exec(away,[pair[0]]),/Estoque local/);
});
test('Known project, skill level, station, legacy alchemy, identity and batches are explicit gates',()=>{
 const one=[steps[0]],s=state(one);
 deny(s,()=>exec(s,[{...one[0],city:'portomonte'}]),/Oficina/);
 deny(state(one,stockFor(one),{projects:[]}),()=>exec(state(one,stockFor(one),{projects:[]}),one),/Projeto/);
 const low=state(one,stockFor(one),{levels:{...levels,forja:11}});
 deny(low,()=>exec(low,one),/Proficiência/);
 const alchemy=data.receitas.find(r=>r.estacao==='alquimia'),a=[select(alchemy.id,'portomonte',1,'alch')],sa=state(a);
 deny(sa,()=>exec(sa,a),/Alquimia legada/);
 deny(s,()=>exec(s,[{...one[0],batches:0}]),/Comando/);
 deny(s,()=>exec(s,[...one,...one]),/Colisão/);
});
test('Ingot is not a substitute for ore; catalog does not invent an intercraft connection',()=>{
 const plan=[select(ingot,'thargrid'),select(dagger,'thargrid')],s=state(plan,stockFor(plan.slice(0,1)));
 deny(s,()=>exec(s,plan),/Estoque local/);
 const a=exec(s,plan.slice(0,1)).next;
 assert.equal(a.lots.find(x=>x.item==='mat-lingote-de-ferrugem').remaining,2);
 deny(a,()=>exec(a,plan.slice(1),'two'),/Estoque local/);
});
test('Multiple physical lots, batch quantities, replay after serialization and tamper detection',()=>{
 const one=[select(dagger,'thargrid',3,'daggers')],s=state(one,[{id:'a',item:'mat-ferro-bruto',city:'thargrid',quantity:1},{id:'b',item:'mat-ferro-bruto',city:'thargrid',quantity:3}]);
 const out=exec(s,one),round=copy(out.next);
 assert.deepEqual(out.receipt.operations[0].inputs,[{lot:'a',item:'mat-ferro-bruto',quantity:1},{lot:'b',item:'mat-ferro-bruto',quantity:2}]);
 assert.equal(round.lots.find(l=>l.id==='b').remaining,1);
 assert.equal(round.lots.find(l=>l.id==='out-daggers').quantity,3);
 assert.equal(exec(round,one).applied,false);deny(round,()=>exec(round,[{...one[0],batches:2}]),/Colisão/);
 const altered=copy(round);altered.lots.find(l=>l.id==='b').remaining=2;
 deny(altered,()=>exec(altered,one),/Saldo/);
});
test('Synthetic positive control only: exact producer output becomes another craft input with traceable lot',()=>{
 const qa={itens:[{id:'qa-raw'},{id:'qa-intermediate'},{id:'qa-product'}],receitas:[
  {id:'qa-producer',estacao:'forja',pericia:'forja',nivel:1,ingredientes:[{item:'qa-raw',quantidade:2}],resultado:'qa-intermediate',quantidade:2},
  {id:'qa-consumer',estacao:'joalheria',pericia:'joalheria',nivel:1,ingredientes:[{item:'qa-intermediate',quantidade:1}],resultado:'qa-product',quantidade:1}
 ],cidades:[{id:'qa-city',estacoes:['forja','joalheria']}]};
 const a=auditDG24(qa);
 assert.deepEqual(a.dependencies,[{item:'qa-intermediate',producer:'qa-producer',consumer:'qa-consumer',from:'forja',to:'joalheria'}]);
 const s=createDG24(qa,{stock:[{id:'raw',item:'qa-raw',city:'qa-city',quantity:2}],projects:['qa-producer','qa-consumer'],levels});
 const steps=[select('qa-producer','qa-city',1,'produce'),select('qa-consumer','qa-city',1,'consume')];
 const out=executePlanDG24(s,qa,{txId:'chain',steps});
 assert.deepEqual(out.receipt.operations[1].inputs,[{lot:'out-produce',item:'qa-intermediate',quantity:1}]);
 assert.equal(out.next.lots.find(l=>l.id==='out-produce').remaining,1);
 deny(s,()=>executePlanDG24(s,qa,{txId:'bad',steps:[...steps].reverse()}),/Estoque local/);
 assert.equal(data.receitas.some(r=>r.id==='qa-producer'),false);
});
