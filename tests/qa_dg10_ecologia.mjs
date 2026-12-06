import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {inspectResource,inspectMonster,newState,collect,advance,inspectSoulMaterial,visibleLore} from '../prototipos/ecologia-cosmologia-dg10.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const matrix=read('data/contratos-ecologia-cosmologia-v1.json'),items=read('data/itens.json'),cur=read('data/curadoria_ingredientes.json'),recipes=read('data/receitas.json'),monsters=read('data/monstros.json'),cities=read('data/cidades.json'),exp=read('data/expedicoes.json');
const by=new Map(items.map(x=>[x.id,x]));
const src=p=>execFileSync('git',['show','a802756e43b8a4254588aaa34365fa8d6c87be62:'+p],{encoding:'utf8'});
const regionText=src('phaser-lab/src/regions.js').split('export const REGION_BY_ID')[0],ecoText=src('phaser-lab/src/ecology.js').split('const fishRegions')[0];
const regions=[...regionText.matchAll(/\{id:'([^']+)',name:'([^']+)',city:'([^']+)'[\s\S]*?resources:\[([\s\S]*?)\]\}/g)].map(x=>({id:x[1],nome:x[2],city:x[3],baseResources:[...x[4].matchAll(/herb\('([^']+)'/g)].map(y=>y[1])}));
for(const reg of regions){const line=ecoText.split('\n').find(l=>new RegExp("^\\s*['\"]?"+reg.id+"['\"]?:").test(l));reg.extraMaterials=[...(line??'').matchAll(/\['(mat-[^']+)'/g)].map(x=>x[1]);reg.fishing=['costa-sul','drakport','boca-abismo'].includes(reg.id)}
assert.deepEqual(regions,matrix.regions);assert.equal(regions.length,10);
assert.equal(matrix.resources.length,152);assert.equal(matrix.monsters.length,222);assert.equal(cities.length,9);assert.equal(exp.length,10);
assert.deepEqual(new Set(matrix.resources.map(x=>x.id)),new Set(items.filter(x=>['ingrediente','material'].includes(x.categoria)).map(x=>x.id)));
assert.deepEqual(new Set(matrix.resources.filter(x=>x.categoria==='ingrediente').map(x=>x.id)),new Set(Object.keys(cur.itens)));
assert.equal(matrix.resources.filter(x=>x.categoria==='material').length,41);
for(const reg of regions){assert.ok(cities.some(c=>c.id===reg.city));for(const id of [...reg.baseResources,...reg.extraMaterials])assert.ok(by.has(id))}
let field=0,checks=0;
for(const row of matrix.resources){
 const x=by.get(row.id),p=cur.itens[row.id];assert.equal(row.zona_catalogo,x.zona??null);assert.equal(row.zona_curadoria,p?.zona??null);assert.equal(row.exclusividade,p?.zona_exclusiva??x.zona_exclusiva??null);
 assert.equal(row.descricao_curadoria,p?.descricao??null);
 assert.deepEqual(row.receitas_produtoras,recipes.filter(y=>y.resultado===x.id).map(y=>y.id));
 assert.equal(row.receitas_consumidoras,recipes.filter(y=>y.ingredientes.some(i=>i.item===x.id)).length);
 assert.deepEqual(row.regioes_fonte_paralela,regions.filter(y=>y.baseResources.includes(x.id)||y.extraMaterials.includes(x.id)||(x.id==='ing-river-betty'&&y.fishing)).map(y=>y.id));
 assert.equal(row.habitat_homologado,null);assert.equal(row.origem_biologica_homologada,null);
 if(row.regioes_fonte_paralela.length)field++;
 for(const reg of regions){const d=inspectResource(row,reg);assert.equal(d.fieldEvidence,row.regioes_fonte_paralela.includes(reg.id));assert.equal(d.ready,false);checks++}
}
assert.equal(field,32);assert.equal(checks,1520);
assert.equal(matrix.resources.filter(x=>x.exclusividade).length,1);
const feather=matrix.resources.find(x=>x.id==='ing-felsaad-tern-feathers');assert.equal(feather.exclusividade,'portomonte');assert.equal(inspectResource(feather,regions.find(x=>x.id==='garganta')).code,'fora_da_zona_exclusiva');
assert.equal(matrix.resources.filter(x=>x.receitas_produtoras.length).length,5);
const mb=new Map(monsters.map(x=>[x.id,x]));
assert.deepEqual(new Set(matrix.monsters.map(x=>x.id)),new Set(mb.keys()));
for(const row of matrix.monsters){assert.equal(row.tipo_dnd,mb.get(row.id).categoria);assert.equal(row.tipo_carcaca,null);assert.deepEqual(row.loot_homologado,[]);assert.equal(inspectMonster(row).ready,false);for(const id of row.candidatos_nome_exato)assert.ok(matrix.carcacaCreatures.some(c=>c.id===id))}
assert.equal(matrix.carcacaCreatures.length,7);assert.equal(matrix.taxonomy.types.length,14);
const fixture=(id,resource,region,remaining)=>({id,resource,region,remaining,provenance:'qa-dg10-fixture'});
const rule=(resource,region,method,extra={})=>({resource,region,method,minutes:12,sourceKind:'mineral',access:true,approvedForQA:true,provenance:'qa-dg10-fixture',...extra});
const env={schema:'peren.dg10.QA_ONLY',rules:[rule('qa-ore','qa-coast','extract',{tool:'qa-pick'}),rule('qa-feather','qa-coast','trace',{sourceKind:'fauna'}),rule('qa-gift','qa-coast','gift',{sourceKind:'sapient',consent:true}),rule('qa-forbidden','qa-coast','extract',{sourceKind:'sapient',consent:false}),rule('qa-unknown','qa-coast','trace',{sourceKind:'unknown'}),rule('qa-closed','qa-coast','extract',{access:false})]};
let s=newState({tools:['qa-pick'],nodes:[fixture('ore','qa-ore','qa-coast',3),fixture('feather','qa-feather','qa-coast',1),fixture('gift','qa-gift','qa-coast',1),fixture('forbidden','qa-forbidden','qa-coast',1),fixture('unknown','qa-unknown','qa-coast',1),fixture('closed','qa-closed','qa-coast',1),fixture('other','qa-ore','qa-mountain',5),fixture('real','mat-cristal-de-alma-menor','qa-coast',1)]});
const c=(nodeId,quantity,txId)=>({nodeId,quantity,txId});
const reject=(state,cmd,e=env)=>{const before=JSON.stringify(state);assert.throws(()=>collect(state,cmd,e));assert.equal(JSON.stringify(state),before)};
reject({...s,tools:[]},c('ore',1,'bad'));for(const id of ['forbidden','unknown','closed','other','real'])reject(s,c(id,1,'bad'));
reject(s,c('ore',4,'bad'));reject(s,c('ore',0,'bad'));
const tx=c('ore',2,'ore1'),initial=s;s=collect(s,tx,env).next;assert.equal(s.bag['qa-ore'],2);assert.equal(s.nodes[0].remaining,1);assert.equal(initial.nodes[0].remaining,3);assert.equal(s.clock,12);
assert.equal(collect(s,tx,env).applied,false);reject(s,c('ore',1,'ore1'));
s=collect(s,c('ore',1,'ore2'),env).next;assert.equal(s.nodes[0].remaining,0);
s=advance(s,1440);reject(s,c('ore',1,'ore3'));assert.equal(s.nodes[0].remaining,0);
s=collect(s,c('feather',1,'trace'),env).next;s=collect(s,c('gift',1,'gift'),env).next;
assert.equal(s.bag['qa-feather'],1);assert.equal(s.bag['qa-gift'],1);assert.equal(s.records.length,4);
s=JSON.parse(JSON.stringify(s));assert.equal(collect(s,tx,env).applied,false);
assert.equal(inspectSoulMaterial('mat-cristal-de-alma-menor').ready,false);assert.equal(inspectSoulMaterial('mat-cristal-de-alma-maior').ready,false);
const secret={id:'qa-secret',visibility:'master',text:'fixture'},publicLore={id:'qa-note',visibility:'character',text:'fixture'};
assert.equal(visibleLore(secret,['qa-secret']),null);assert.equal(visibleLore(publicLore,[]),null);assert.deepEqual(visibleLore(publicLore,['qa-note']),{id:'qa-note',text:'fixture'});
for(const f of ['data/itens.json','data/receitas.json','data/monstros.json','data/cidades.json','data/expedicoes.json','data/curadoria_ingredientes.json','game.js','prealfa/VERSION.txt'])assert.deepEqual(readFileSync(f),execFileSync('git',['show','483ef1645a7dd8663322b85e9bcd5d475d9793c9:'+f],{maxBuffer:20*1024*1024}),f);
execFileSync('git',['diff','--exit-code','483ef1645a7dd8663322b85e9bcd5d475d9793c9','HEAD','--','phaser-lab/','prealfa/']);
console.log('DG-10: 152 recursos, 222 monstros, 1520 gates regionais, 32 IDs de campo; conservação, agência, sigilo e catálogos preservados');
