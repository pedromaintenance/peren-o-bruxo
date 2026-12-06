import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {newState,makeIndex,inspectWriting,inspectLearning,inspectCasting,transact,visibleDocument} from '../prototipos/escrita-conhecimento-dg08.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const matrix=read('data/contratos-escrita-conhecimento-v1.json'),items=read('data/itens.json'),recipes=read('data/receitas.json'),spells=read('data/magias.json'),cities=read('data/cidades.json'),dg04=read('data/contratos-identidade-equipamentos-v1.json');
const books=makeIndex(matrix),catalog=new Map(items.map(x=>[x.id,x])),spellBy=new Map(spells.map(x=>[x.id,x])),recipeBy=new Map(recipes.filter(x=>x.estacao==='escrita').map(x=>[x.resultado,x]));
const src=execFileSync('git',['show','b4361599ed47e5a3d537143dc620277157d5d152:phaser-lab/src/magic.js'],{encoding:'utf8'});
const runtime=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
assert.equal(books.size,354);assert.equal(recipeBy.size,320);assert.equal(runtime.SPELLS.length,8);
assert.equal(matrix.books.filter(b=>!b.receita).length,34);
assert.equal(matrix.books.filter(b=>b.executor_fonte_paralela).length,8);
assert.equal(matrix.support.length,14);assert.equal(matrix.relics.length,8);
assert.equal(new Set([...matrix.books,...matrix.support,...matrix.relics].map(x=>x.id)).size,376);
assert.deepEqual(new Set(matrix.books.map(b=>b.id)),new Set(items.filter(x=>x.categoria==='grimorio').map(x=>x.id)));
assert.deepEqual(new Set(matrix.relics.map(b=>b.id)),new Set(dg04.records.filter(x=>x.origem==='encantamento'&&x.papel_proposto==='conhecimento').map(x=>x.id)));
assert.deepEqual(new Set(matrix.support.map(b=>b.id)),new Set([...dg04.records.filter(x=>x.origem==='phb'&&x.papel_proposto==='escrita').map(x=>x.id),'mat-linho-de-demeter','mat-tinta-runica','ger-pergaminho-vazio','ger-pergaminho-de-mapa','phb-porta-mapas-ou-pergaminhos']));
const totals={};let checks=0,allowed=0,crafts=0,learned=0;
const env={schema:'peren.dg08.QA_ONLY',books,cities,documents:[]};
for(const b of matrix.books){
 const sp=spellBy.get(b.magia),rec=recipeBy.get(b.id),exe=runtime.SPELLS.find(s=>s.id===b.magia);
 assert.equal(catalog.get(b.id).magia,b.magia);assert.equal(b.nivel_dnd,sp.nivel_dnd);assert.equal(b.arcanismo,sp.poder_requerido);
 assert.deepEqual(b.executor_fonte_paralela,exe?{modo:exe.mode,em_campo:exe.field}:null);
 if(rec){
  assert.deepEqual(b.receita,{id:rec.id,nivel_escrita:rec.nivel,ingredientes:rec.ingredientes,quantidade:rec.quantidade});
  for(const i of rec.ingredientes)totals[i.item]=(totals[i.item]||0)+i.quantidade;
  const stock=Object.fromEntries(rec.ingredientes.map(i=>[i.item,i.quantidade]));
  for(const city of cities){
   const s=newState({city:city.id,bag:stock,writing:rec.nivel,arcana:100});
   const expected=city.estacoes.includes('escrita');assert.equal(inspectWriting(s,b,city).ready,expected);checks++;if(expected)allowed++;
  }
  const s=newState({bag:stock,writing:rec.nivel,arcana:100});
  assert.equal(inspectWriting(s,b,cities.find(c=>c.id==='ironwood'),{mode:'copy'}).code,'fonte_desconhecida');
  const tx=transact(s,{type:'craft',id:b.id,txId:'craft'},env);
  assert.deepEqual(tx.next.bag,{[b.id]:rec.quantidade});assert.equal(tx.next.elapsed,90);assert.deepEqual(tx.next.learned,[]);assert.deepEqual(s.bag,stock);crafts++;
  assert.equal(transact(tx.next,{type:'craft',id:b.id,txId:'craft'},env).applied,false);
 }else{assert.equal(b.receita,null);assert.ok(b.nivel_dnd>=8);assert.equal(inspectWriting(newState(),b,cities[0]).code,'sem_receita')}
 const s=newState({bag:{[b.id]:2},arcana:100});
 assert.equal(inspectLearning(s,b).ready,Boolean(exe));
 if(exe){const tx=transact(s,{type:'learn',id:b.id,txId:'learn'},env);assert.equal(tx.next.bag[b.id],1);assert.deepEqual(tx.next.learned,[b.magia]);assert.equal(tx.next.elapsed,runtime.LEARN_MINUTES);assert.equal(inspectLearning(tx.next,b).code,'ja_conhecida');assert.equal(inspectCasting(tx.next,b).ready,false);learned++}
 else assert.throws(()=>transact(s,{type:'learn',id:b.id,txId:'learn'},env));
}
assert.deepEqual(totals,{'mat-tinta-runica':608,'mat-linho-de-demeter':640});
assert.equal(checks,2880);assert.equal(allowed,1600);assert.equal(crafts,320);assert.equal(learned,8);
const book=books.get('scroll-bola-de-fogo'),city=cities.find(x=>x.id==='ironwood');
const bag=Object.fromEntries(book.receita.ingredientes.map(i=>[i.item,i.quantidade]));
const s=newState({bag,writing:book.receita.nivel_escrita,arcana:100,learned:[book.magia]});
assert.equal(inspectWriting(newState({bag,writing:book.receita.nivel_escrita-1}),book,city).code,'escrita_insuficiente');
assert.equal(inspectWriting(newState({writing:100}),book,city).code,'insumos_insuficientes');
assert.equal(inspectLearning(newState({bag:{[book.id]:1},arcana:1}),book).code,'arcanismo_insuficiente');
assert.equal(inspectWriting(s,book,city,{mode:'copy',sourceKnown:true}).ready,true);
const t=transact(s,{type:'craft',id:book.id,mode:'copy',txId:'copy-book'},env);assert.deepEqual(t.next.learned,[book.magia]);
const doc={id:'qa-registro',itemId:'phb-livro',language:'qa-idioma',content:'Registro fictício de QA, não canônico.',provenance:'qa-dg08'};
env.documents=[doc];
const initial=newState({bag:{'phb-livro':1,'phb-caneta-tinteiro':1,'ger-pergaminho-vazio':2,'phb-tinta-frasco-de-30ml':2},languages:['qa-idioma']});
const reject=(s,c)=>{const before=JSON.stringify(s);assert.throws(()=>transact(s,c,env));assert.equal(JSON.stringify(s),before)};
const cmd=(type,txId,id=doc.id)=>({type,id,txId});
assert.equal(visibleDocument(initial,doc),null);
reject(initial,cmd('copyDocument','early'));reject({...initial,languages:[]},cmd('read','lang'));
reject({...initial,bag:{}},cmd('read','missing'));reject({...initial,alive:false},cmd('read','dead'));
let readTx=transact(initial,cmd('read','read'),env),n=readTx.next;assert.equal(n.bag['phb-livro'],1);assert.deepEqual(n.notes,[doc.id]);assert.equal(visibleDocument(n,doc).content,doc.content);
assert.equal(transact(n,cmd('read','read'),env).applied,false);reject(n,cmd('read','again'));reject(n,cmd('copyDocument','read'));
reject({...n,city:'portomonte'},cmd('copyDocument','no-workshop'));
reject({...n,bag:{...n.bag,'phb-caneta-tinteiro':0}},cmd('copyDocument','no-tool'));
n=transact(n,cmd('copyDocument','copy'),env).next;
assert.equal(n.bag['ger-pergaminho-vazio'],1);assert.equal(n.bag['phb-tinta-frasco-de-30ml'],1);assert.equal(n.bag['phb-caneta-tinteiro'],1);
assert.deepEqual(n.learned,[]);assert.equal(n.documents[0].source,doc.id);assert.equal(visibleDocument(n,n.documents[0]).content,doc.content);
assert.equal(visibleDocument({...n,languages:[]},n.documents[0]),null);assert.equal(visibleDocument(n,{...n.documents[0],content:'fake'}),null);
assert.equal(transact(n,cmd('copyDocument','copy'),env).applied,false);assert.deepEqual(JSON.parse(JSON.stringify(n)),n);
for(const f of ['data/itens.json','data/receitas.json','data/magias.json','data/cidades.json','data/curadoria_ingredientes.json','game.js','prealfa/VERSION.txt','prealfa/data/receitas.json'])assert.deepEqual(readFileSync(f),execFileSync('git',['show','0abb89cbd96920a704e3a8a040fe6b3738f35538:'+f],{maxBuffer:20*1024*1024}),f);
execFileSync('git',['diff','--exit-code','0abb89cbd96920a704e3a8a040fe6b3738f35538','HEAD','--','phaser-lab/','prealfa/']);
console.log('DG-08: 376 IDs; 320 receitas, 2880 cruzamentos cidade/receita, 8 aprendizagens; escrita, sigilo, idempotência, documentos e catálogo preservado');
