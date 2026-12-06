import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {indexMetadata,dependencyGraph,inspectInteraction,inspectHandoff,inspectTransfer} from '../ferramentas/integracao-dg12.mjs';
import {createBench,brew,inspectDG06Use} from '../prototipos/bancada-alquimia-dg06.mjs';
import {newState as states,apply} from '../prototipos/estados-alquimicos-dg07.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const matrix=read('data/contratos-metadados-sinergias-v1.json'),manifest=read('data/plano-integracao-dg13-v1.json'),items=read('data/itens.json'),recipes=read('data/receitas.json'),eq=read('data/contratos-identidade-equipamentos-v1.json'),log=read('data/contratos-logistica-sobrevivencia-v1.json'),write=read('data/contratos-escrita-conhecimento-v1.json'),relic=read('data/contratos-reliquias-artefatos-v1.json'),eco=read('data/contratos-ecologia-cosmologia-v1.json'),sem=read('data/contratos-semanticos-alquimia-53-v1.json'),pers=read('data/contratos-persistencia-alquimica-v1.json'),comb=read('data/catalogo-combos-alquimicos.json'),econ=read('data/contratos-economia-mercados-v1.json'),legacy=read('data/auditoria-legado-alquimico-1744-v1.json'),cur=read('data/curadoria_ingredientes.json');
const index=indexMetadata(matrix);
assert.equal(index.size,2785);assert.equal(recipes.length,2316);
const domains={DG04:eq.records,DG05:log.records,DG08:[...write.books,...write.support,...write.relics],DG09:relic.records,DG10:eco.resources};
const sets=Object.fromEntries(Object.entries(domains).map(([k,v])=>[k,new Set(v.map(x=>x.id))]));
for(const s of Object.values(sets))for(const id of s)assert.ok(index.has(id),id);
const producers=new Map(),consumers=new Map();
for(const r of recipes){
 assert.ok(index.has(r.resultado));if(!producers.has(r.resultado))producers.set(r.resultado,[]);producers.get(r.resultado).push(r.id);
 for(const i of r.ingredientes){assert.ok(index.has(i.item));assert.ok(Number.isSafeInteger(i.quantidade)&&i.quantidade>0);if(!consumers.has(i.item))consumers.set(i.item,{});const row=consumers.get(i.item);row[r.estacao]=(row[r.estacao]||0)+1}
}
const edges={};let shared=0,withDomain=0,multi=0,missingWeight=0;
for(const it of items){
 const row=index.get(it.id),tags=Object.entries(sets).filter(([k,v])=>v.has(it.id)).map(([k])=>k);
 assert.deepEqual(row,{id:it.id,categoria:it.categoria,tipo:it.tipo??null,origem:it.origem??null,nivel:it.nivel??null,raridade:it.raridade??null,valor:it.valor??null,peso:it.peso??null,zona:it.zona??null,contratos:tags,receitas_produtoras:producers.get(it.id)??[],consumo_por_oficio:consumers.get(it.id)??{},estado:'indice_sem_autorizacao_de_runtime'});
 if(tags.length)withDomain++;if(tags.length>1)multi++;if(row.peso===null)missingWeight++;
 const keys=Object.keys(row.consumo_por_oficio).sort();if(keys.length>1)shared++;
 for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){const k=keys[i]+'+'+keys[j];(edges[k]??=[]).push(it.id)}
}
assert.equal(shared,35);assert.equal(withDomain,1031);assert.equal(multi,323);assert.equal(missingWeight,803);
assert.equal(consumers.size,129);assert.equal(producers.size,2316);
assert.deepEqual(edges,matrix.sharedInputEdges);
assert.deepEqual(matrix.productLinks,[]);assert.equal(matrix.materialOutputs.length,5);assert.ok(matrix.materialOutputs.every(x=>Object.keys(x.consumo).length===0));
const g=dependencyGraph(recipes);assert.equal(g.links,0);assert.equal(g.hasCycle,false);assert.equal(g.order.length,2316);
const rec=(id,result,input)=>({id,resultado:result,ingredientes:input.map(item=>({item,quantidade:1}))});
const chain=dependencyGraph([rec('a','bar',['ore']),rec('b','sword',['bar']),rec('c','enchanted',['sword'])]);assert.equal(chain.links,2);assert.deepEqual(chain.order,['a','b','c']);assert.equal(chain.hasCycle,false);
const cycle=dependencyGraph([rec('a','a',['b']),rec('b','b',['a']),rec('c','c',['b'])]);assert.equal(cycle.hasCycle,true);assert.equal(cycle.unresolved.length,3);
assert.equal(dependencyGraph([rec('a','a',['a'])]).hasCycle,true);
assert.equal(matrix.effects.length,53);
for(const x of sem.efeitos){const row=matrix.effects.find(r=>r.id===x.id);assert.equal(row.estado_dg03,x.estado);assert.equal(row.aprovacao_dg07,pers.records.find(r=>r.id===x.id).aprovacao_autoral)}
const expectedInteractions=[...comb.sinergias.map(x=>({id:x.id,estado:x.estado,efeitos:x.efeitos_necessarios,tipo:'sinergia'})),...comb.incompatibilidades.map(x=>({id:x.id,estado:x.estado,efeitos:x.efeitos,tipo:'incompatibilidade'})),...comb.candidatos_sinergia.map(x=>({id:x.id,estado:x.estado,efeitos:x.efeitos_necessarios,tipo:'candidato'}))];
assert.deepEqual(matrix.interactions,expectedInteractions);
const fairy=inspectInteraction(matrix,['aumentar_carisma','aumentar_ilusao']);assert.equal(fairy.classification,'sinergia');assert.equal(fairy.bonus,null);assert.equal(fairy.ready,false);
const imp=inspectInteraction(matrix,['aumentar_carisma','aumentar_ilusao','diminuir_forca']);assert.equal(imp.classification,'impuro');assert.equal(imp.effects.length,3);
for(const c of comb.candidatos_sinergia){const z=inspectInteraction(matrix,c.efeitos_necessarios);assert.ok(z.candidates.includes(c.id));assert.ok(!z.approved.includes(c.id));assert.equal(z.ready,false)}
assert.throws(()=>inspectInteraction(matrix,['fake']));assert.throws(()=>inspectInteraction(matrix,['aumentar_carisma','aumentar_carisma']));
assert.equal(manifest.components.length,12);assert.equal(manifest.interfaces.length,8);
assert.equal(manifest.components.filter(x=>x.state==='candidate_data_patch').length,1);
for(const x of manifest.components){assert.equal(inspectHandoff(manifest,x.id).ready,false);assert.ok(x.pending.length)}
assert.equal(inspectHandoff(manifest,'DG01').code,'requer_portar_fonte_e_revalidar');
assert.equal(manifest.state,'no_publication_authorized');
assert.equal(econ.recipes.length,recipes.length);assert.deepEqual(new Set(econ.recipes.map(x=>x.id)),new Set(recipes.map(x=>x.id)));
assert.equal(legacy.rows.length,1744);
const pair=Object.keys(cur.itens).flatMap((id,i,arr)=>arr.slice(i+1).filter(j=>cur.itens[id].atributos.some(a=>cur.itens[j].atributos.some(b=>a.id===b.id))).slice(0,1).map(j=>[id,j]))[0];
const tx=brew(createBench(Object.fromEntries(pair.map(x=>[x,1]))),cur,comb,{txId:'handoff',ingredientIds:pair});
const prep=tx.next.preparations[0];assert.ok(prep);assert.equal(inspectDG06Use(prep,sem,'combat').ready,false);
assert.equal(inspectTransfer(prep,'DG07').ready,false);
assert.equal(inspectTransfer(matrix.records[0],'runtime').ready,false);
assert.equal(inspectTransfer({provenance:'qa-dg09-fixture'},'DG07').ready,false);
assert.equal(inspectTransfer({schema:'peren.dg11.QA_ONLY'},'runtime').ready,false);
assert.deepEqual(JSON.parse(JSON.stringify(manifest)),manifest);
for(const source of matrix.sources)assert.equal(execFileSync('git',['rev-parse','HEAD:'+source.path],{encoding:'utf8'}).trim(),source.sha);
execFileSync('git',['diff','--exit-code','c3a40620931088216de3f1b33be0c2c9a7207840','HEAD','--','game.js','prealfa/','phaser-lab/','phaser-demo/','phaser-demo-m1hf/','ferramentas/build_data.py']);
console.log('DG-12: 2785 IDs, 2316 receitas, 129 insumos, 35 compartilhados, zero encadeamentos reais, 53 efeitos e 12 gates; nenhum runtime promovido');
