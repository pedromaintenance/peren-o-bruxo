import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {newState,execute,materialTotal,moneyTotal,estimateMargin} from '../prototipos/economia-mercados-dg11.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const matrix=read('data/contratos-economia-mercados-v1.json'),items=read('data/itens.json'),recipes=read('data/receitas.json'),cities=read('data/cidades.json'),eco=read('data/contratos-ecologia-cosmologia-v1.json');
const by=Object.fromEntries(items.map(x=>[x.id,x])),catalogs={itensById:by};
const classic=readFileSync('game.js','utf8');
const classicCode=classic.slice(classic.indexOf('function stockHash('),classic.indexOf('function actionSpend('));
const legacy=Function('DB','S','skl',classicCode+';return {vendorStock,cost,sellprice}')({itens:items},{day:1},()=>9);
const src=p=>execFileSync('git',['show','0810c57ffa03dfcc3ed90a6ea4de2b83ecbdbfa9:'+p],{encoding:'utf8'});
const marketCode=src('phaser-lab/src/economy.js').replace(/^import .*;$/m,'const clockPosition=()=>0;');
const market=await import('data:text/javascript;base64,'+Buffer.from(marketCode).toString('base64'));
const progress=src('phaser-lab/src/progress.js');
const priceCode=progress.slice(progress.indexOf('export function purchasePrice('),progress.indexOf('/**',progress.indexOf('export function salePrice('))).replaceAll('export function','function');
const phaser=Function('skillLevel',priceCode+';return {purchasePrice,salePrice}')(()=>9);
const state={skills:{comercio:16}};
assert.equal(items.length,2785);assert.equal(recipes.length,2316);assert.equal(cities.length,9);assert.equal(matrix.merchants.length,27);
assert.equal(items.filter(x=>!Number.isFinite(x.valor)).length,0);
assert.deepEqual(matrix.cityOrder,cities.map(c=>c.id));
const allStock=new Set(),cityMarkets=new Map();
for(const c of cities){
 const rows=matrix.merchants.filter(x=>x.city===c.id);assert.equal(rows.length,c.mercadores.length);
 for(const m of c.mercadores){
  const row=rows.find(x=>x.id===m.id),ids=market.merchantStockIds(c,m,catalogs);
  assert.equal(row.profile,m.perfil);
  assert.deepEqual(row.classicDay1,[...new Set(legacy.vendorStock(c,m).map(x=>x.id))].sort());
  assert.deepEqual(row.phaserStock,ids.map(id=>[id,market.stockCapacity(by[id])]));
  assert.equal(row.acceptedCount,items.filter(x=>market.merchantAccepts(m,x)||ids.includes(x.id)).length);
  ids.forEach(id=>allStock.add(id));
 }
 cityMarkets.set(c.id,{classic:new Set(rows.flatMap(x=>x.classicDay1)),phaser:new Set(rows.flatMap(x=>x.phaserStock.map(y=>y[0]))),rows});
}
assert.equal(allStock.size,36);assert.equal(eco.resources.filter(x=>allStock.has(x.id)).length,28);
for(const c of cities){
 const m=cityMarkets.get(c.id),row=matrix.summary.byCity.find(x=>x.id===c.id);
 assert.equal(row.classicIds,m.classic.size);assert.equal(row.phaserIds,m.phaser.size);
 assert.equal(row.phaserResources,eco.resources.filter(x=>m.phaser.has(x.id)).length);
 assert.equal(row.localFieldResources,eco.resources.filter(x=>x.regioes_fonte_paralela.some(id=>eco.regions.find(y=>y.id===id)?.city===c.id)).length);
}
const audit=new Map(matrix.recipes.map(x=>[x.id,x]));assert.equal(audit.size,recipes.length);
let cases=0,clCount=0,phCount=0,eligible=0;const stats={};
for(const rec of recipes){
 const row=audit.get(rec.id),out=by[rec.resultado],expected=[];
 assert.equal(row.station,rec.estacao);assert.equal(row.output,rec.resultado);
 const st=stats[rec.estacao]??={recipes:0,cityCases:0,classicPositive:0,phaserPositive:0,classicAllInputs:0,phaserAllInputs:0,phaserExecutableQuote:0,phaserPositiveAvailable:0};st.recipes++;
 for(const [ci,c] of cities.entries()){
  if(!c.estacoes.includes(rec.estacao))continue;
  const m=cityMarkets.get(c.id);
  const clCost=rec.ingredientes.reduce((n,i)=>n+legacy.cost(by[i.item],c)*i.quantidade,0),clRev=legacy.sellprice(out,c)*rec.quantidade;
  const phCost=rec.ingredientes.reduce((n,i)=>n+phaser.purchasePrice(state,by[i.item],c)*i.quantidade,0),phRev=phaser.salePrice(state,out,c)*rec.quantidade;
  const cl=rec.ingredientes.every(i=>m.classic.has(i.item)),ph=rec.ingredientes.every(i=>m.phaser.has(i.item));
  const sufficient=rec.ingredientes.every(i=>m.rows.reduce((n,x)=>n+(x.phaserStock.find(y=>y[0]===i.item)?.[1]||0),0)>=i.quantidade);
  const buyer=c.mercadores.some(v=>market.merchantAccepts(v,out)||market.merchantStockIds(c,v,catalogs).includes(out.id));
  expected.push([ci,clCost,clRev,Number(cl),0,1,phCost,phRev,Number(ph),Number(sufficient),Number(buyer)]);
  cases++;st.cityCases++;if(clRev>clCost)st.classicPositive++;if(phRev>phCost)st.phaserPositive++;
  if(cl){clCount++;st.classicAllInputs++}if(ph){phCount++;st.phaserAllInputs++}
  if(sufficient&&buyer&&rec.quantidade<=30){eligible++;st.phaserExecutableQuote++;if(phRev>phCost)st.phaserPositiveAvailable++}
 }
 assert.deepEqual(row.cases,expected,rec.id);
}
assert.equal(cases,11284);assert.equal(clCount,585);assert.equal(phCount,39);assert.equal(eligible,30);
assert.deepEqual(stats,matrix.summary.byStation);
const account=(id,region,gold,stock={},reserve={},demand={})=>({id,region,gold,stock,reserve,demand});
const env={schema:'peren.dg11.QA_ONLY',offers:[{from:'producer',to:'merchant',item:'qa-ore',price:5,authorized:true},{from:'destination',to:'buyer',item:'qa-ore',price:9,authorized:true}],routes:[{id:'qa-route',from:'qa-a',to:'qa-b',minutes:20,capacity:4,fee:3,authorized:true}],recipes:[{id:'qa-smelt',region:'qa-a',authorized:true,provenance:'qa-dg11-fixture',inputs:[{item:'qa-ore',quantity:2}],output:{item:'qa-bar',quantity:1},minutes:10}]};
let s=newState([account('producer','qa-a',0,{'qa-ore':10},{'qa-ore':3}),account('merchant','qa-a',40,{}, {},{'qa-ore':6}),account('destination','qa-b',0),account('buyer','qa-b',20,{}, {},{'qa-ore':2})]);
const run=cmd=>{const result=execute(s,cmd,env);s=result.next;return result};
const reject=cmd=>{const before=JSON.stringify(s);assert.throws(()=>execute(s,cmd,env));assert.equal(JSON.stringify(s),before)};
const trade={type:'trade',txId:'sale',from:'producer',to:'merchant',item:'qa-ore',quantity:4};
reject({...trade,quantity:8});run(trade);assert.equal(materialTotal(s,'qa-ore'),10);assert.equal(moneyTotal(s),60);assert.equal(s.accounts[0].gold,20);
assert.equal(run(trade).applied,false);reject({...trade,quantity:1});reject({...trade,txId:'more',quantity:3});
const dispatch={type:'dispatch',txId:'send',from:'merchant',to:'destination',item:'qa-ore',quantity:3,route:'qa-route'};
reject({...dispatch,route:'unknown'});run(dispatch);assert.equal(materialTotal(s,'qa-ore'),10);assert.equal(moneyTotal(s),60);assert.equal(s.burned,3);
reject({type:'deliver',txId:'early',shipment:'ship-send'});
reject({...dispatch,txId:'more-cargo',from:'producer',quantity:2});
run({type:'advance',txId:'time',minutes:20});assert.equal(s.shipments[0].status,'transit');
run({type:'deliver',txId:'deliver',shipment:'ship-send'});assert.equal(materialTotal(s,'qa-ore'),10);
reject({type:'deliver',txId:'duplicate',shipment:'ship-send'});
run({type:'trade',txId:'resale',from:'destination',to:'buyer',item:'qa-ore',quantity:2});
assert.equal(moneyTotal(s),60);assert.equal(materialTotal(s,'qa-ore'),10);
reject({type:'trade',txId:'no-demand',from:'destination',to:'buyer',item:'qa-ore',quantity:1});
run({type:'produce',txId:'smelt',from:'producer',recipe:'qa-smelt'});assert.equal(materialTotal(s,'qa-ore'),8);assert.equal(materialTotal(s,'qa-bar'),1);
reject({type:'produce',txId:'again-smelt',from:'producer',recipe:'qa-smelt'});
reject({type:'produce',txId:'legacy',from:'producer',recipe:recipes[0].id});
s=JSON.parse(JSON.stringify(s));assert.equal(run(trade).applied,false);
assert.deepEqual(estimateMargin({inputs:80,revenue:100,labor:12,transport:9,fees:2}),{gross:20,net:-3,total:103});
for(const f of ['data/itens.json','data/receitas.json','data/cidades.json','data/contratos-ecologia-cosmologia-v1.json','game.js','prealfa/VERSION.txt'])assert.deepEqual(readFileSync(f),execFileSync('git',['show','bc2ed91191a0a61f6acc1775501ceb8638ba03a0:'+f],{maxBuffer:20*1024*1024}),f);
execFileSync('git',['diff','--exit-code','bc2ed91191a0a61f6acc1775501ceb8638ba03a0','HEAD','--','phaser-lab/','prealfa/']);
console.log('DG-11: 2785 itens, 2316 receitas, 11284 casos; preços e oferta reconciliados com fontes; estoque, caixa, transporte, reserva e produção OK');
