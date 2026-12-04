import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {newState,apply,advance,internalConditions,visibleConditions,inspectRectification,classifyRemaining,QA_ROUTES} from '../prototipos/estados-alquimicos-dg07.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const dg=read('data/contratos-semanticos-alquimia-53-v1.json'),matrix=read('data/contratos-persistencia-alquimica-v1.json'),combos=read('data/catalogo-combos-alquimicos.json');
assert.equal(matrix.records.length,53);assert.equal(new Set(matrix.records.map(e=>e.id)).size,53);
for(const e of dg.efeitos){const row=matrix.records.find(x=>x.id===e.id);assert.equal(row.grupo,e.grupo);assert.equal(row.estado_dg03,e.estado);assert.equal(row.aprovacao_autoral,false);assert.equal(row.politica_persistencia,null)}
const p=(id,family,effects,known=effects,impure=false)=>({id,family,effects,known,impure,provenance:'qa-dg07-fixture'});
const temporary=(family,effect,targetType='actor',duration=10)=>({family,effect,targetType,duration,magnitude:2,mode:'temporary'});
const policy={schema:'peren.dg07.QA_ONLY',rules:[
 temporary('pocao','aumentar_forca'),temporary('pocao','resistencia_fogo'),
 temporary('veneno','diminuir_forca'),temporary('tonico','invisibilidade'),
 {...temporary('balsamo','aumentar_defesa','item'),itemKinds:['armor']},
 {family:'elixir',effect:'aumentar_constituicao',targetType:'actor',magnitude:1,mode:'permanent',explicitPermanence:true},
 {family:'tonico',effect:'vampirismo',targetType:'actor',magnitude:1,mode:'progressive',duration:30,thresholds:[10,20,30],explicitProgression:true}
 ],resistance:{enemy:{diminuir_forca:'pass'}},confirmPermanent:true};
const s=newState({actors:[{id:'peren',alive:true},{id:'enemy',alive:true},{id:'dead',alive:false}],items:[{id:'armor',owner:'peren',kind:'armor',enchanted:false},{id:'enchanted',owner:'peren',kind:'armor',enchanted:true},{id:'foreign',owner:'enemy',kind:'armor'}],preparations:[
 p('p1','pocao',['aumentar_forca','resistencia_fogo'],['aumentar_forca']),p('p2','pocao',['aumentar_forca']),
 p('poison','veneno',['diminuir_forca']),p('tonic','tonico',['invisibilidade']),p('balm','balsamo',['aumentar_defesa']),
 p('elixir','elixir',['aumentar_constituicao']),p('vamp','tonico',['vampirismo']),p('vamp2','tonico',['vampirismo']),
 p('mixed','pocao',['aumentar_forca','voar']),p('impure','pocao',['aumentar_carisma','diminuir_forca'],['aumentar_carisma'],true)
 ]});
const cmd=(txId,preparation,target='peren',route='self')=>({txId,preparation,target,route,actor:'peren'});
const reject=(state,command,pol=policy)=>{const snapshot=JSON.stringify(state);assert.throws(()=>apply(state,command,pol));assert.equal(JSON.stringify(state),snapshot)};
reject(s,cmd('bad','balm'));reject(s,cmd('bad','balm','enchanted','item'));reject(s,cmd('bad','balm','foreign','item'));
reject(s,cmd('bad','elixir'),{...policy,confirmPermanent:false});reject(s,cmd('bad','mixed'));reject(s,cmd('bad','impure'));reject(s,cmd('bad','poison','enemy','other'),{...policy,resistance:{}});
reject(s,cmd('bad','poison','dead','other'));reject(s,cmd('bad','poison','enemy','other'),{...policy,resistance:{enemy:{diminuir_forca:'resisted'}}});
let tx=apply(s,cmd('one','p1'),policy);let n=tx.next;assert.deepEqual(tx.receipt.visibleEffects,['aumentar_forca']);
assert.equal(internalConditions(n,'actor','peren').length,2);assert.equal(visibleConditions(n,'actor','peren').length,1);
assert.equal(n.preparations.length,s.preparations.length-1);assert.equal(apply(n,cmd('one','p1'),policy).applied,false);
reject(n,cmd('one','p2'));reject(n,cmd('two','p2'));
n=advance(n,9);assert.equal(visibleConditions(n,'actor','peren')[0].remaining,1);
n=advance(n,0);assert.equal(n.clock,9);n=advance(n,1);assert.equal(internalConditions(n,'actor','peren').length,0);
n=apply(n,cmd('two','p2'),policy).next;
n=apply(n,cmd('three','poison','enemy','other'),policy).next;assert.equal(visibleConditions(n,'actor','enemy')[0].effect,'diminuir_forca');
n=apply(n,cmd('four','tonic'),policy).next;
n=apply(n,cmd('five','balm','armor','item'),policy).next;assert.equal(visibleConditions(n,'item','armor')[0].effect,'aumentar_defesa');
n=apply(n,cmd('six','elixir'),policy).next;n=apply(n,cmd('seven','vamp'),policy).next;
n=advance(n,10);assert.equal(visibleConditions(n,'actor','peren').find(c=>c.effect==='vampirismo').stage,1);
n=JSON.parse(JSON.stringify(n));assert.equal(visibleConditions(n,'actor','peren').find(c=>c.effect==='vampirismo').stage,1);
n=advance(n,20);assert.equal(visibleConditions(n,'actor','peren').find(c=>c.effect==='vampirismo').stage,3);
assert.equal(visibleConditions(n,'actor','peren').find(c=>c.effect==='aumentar_constituicao').remaining,null);
assert.equal(visibleConditions(n,'item','armor').length,0);reject(n,cmd('eight','vamp2'));
assert.deepEqual(advance(n,50),advance(advance(n,20),30));assert.throws(()=>advance(n,-1));
const imp=p('ret','pocao',['aumentar_carisma','aumentar_ilusao','diminuir_forca'],undefined,true);
const scores={aumentar_carisma:3,aumentar_ilusao:2,diminuir_forca:1};
for(const threshold of [65,75,85]){
 const sc={threshold,skill:threshold,learned:true,instrument:true,scores};
 assert.equal(inspectRectification(imp,{...sc,skill:threshold-1}).code,'requisitos_insuficientes');
 assert.equal(inspectRectification(imp,{...sc,learned:false}).code,'requisitos_insuficientes');
 assert.equal(inspectRectification(imp,{...sc,instrument:false}).code,'requisitos_insuficientes');
 assert.equal(inspectRectification({...imp,known:['aumentar_carisma']},sc).code,'diagnostico_incompleto');
 assert.equal(inspectRectification(imp,{...sc,scores:{}}).code,'dominancia_indefinida');
 assert.equal(inspectRectification(imp,{...sc,scores:{...scores,aumentar_ilusao:3}}).code,'empate_pendente');
 const ret=inspectRectification(imp,sc);assert.equal(ret.ready,false);assert.deepEqual(ret.candidateSecondary,['aumentar_ilusao','diminuir_forca']);
}
assert.equal(classifyRemaining(imp.effects,combos),'impuro');
assert.equal(classifyRemaining(['aumentar_carisma','aumentar_ilusao'],combos),'sinergia');
assert.equal(classifyRemaining(['aumentar_forca','resistencia_eletricidade'],combos),'comum');
assert.equal(Object.keys(QA_ROUTES).length,5);
for(const f of ['data/itens.json','data/receitas.json','data/curadoria_ingredientes.json','data/catalogo-combos-alquimicos.json','game.js','prealfa/VERSION.txt','prealfa/data/receitas.json'])assert.deepEqual(readFileSync(f),execFileSync('git',['show','00503195137faef204fda84afceecde197bfa455:'+f],{maxBuffer:20*1024*1024}),f);
execFileSync('git',['diff','--exit-code','00503195137faef204fda84afceecde197bfa455','HEAD','--','phaser-lab/','prealfa/']);
console.log('DG-07: 53 contratos, cinco vias de QA, persistência, resistência, retificação bloqueada, sigilo e integridade OK');
