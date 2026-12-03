import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {inspectPreparationContract} from '../ferramentas/gate-semantico-alquimia.mjs';
import {examineMixture} from '../prototipos/estudo-fontes-adicionais.mjs';
import {simulateImmediate,simulateCapacity,simulateRegeneration} from '../prototipos/recursos-alquimicos-experimental.mjs';
import {exampleFixture,researchPolicy,commitUse,changeContextWithoutUse} from '../prototipos/aplicacao-contextual-alquimia.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8')),cur=read('data/curadoria_ingredientes.json'),combos=read('data/catalogo-combos-alquimicos.json'),doc=read('data/contratos-semanticos-alquimia-53-v1.json');
const src=execFileSync('git',['show','a802756e43b8a4254588aaa34365fa8d6c87be62:phaser-lab/src/prepared-use.js'],{encoding:'utf8'});
const runtime=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const canonical=new Map();
for(const [id,i] of Object.entries(cur.itens))for(const a of i.atributos){if(!canonical.has(a.id))canonical.set(a.id,[]);canonical.get(a.id).push({ingrediente:id,intensidade:a.intensidade,nome:a.nome})}
assert.equal(canonical.size,53);assert.equal(doc.efeitos.length,53);assert.equal(new Set(doc.efeitos.map(e=>e.id)).size,53);
const support=Object.keys(runtime.PREALPHA_RESTORATION).sort(), counts={executor:0,simulacao:0,bloqueado:0};
assert.deepEqual(support,['restaurar_magia','restaurar_saude']);
const p=(ids,family='pocao')=>({id:'qa',family,effects:ids.map(id=>({id}))});
const b=(prep)=>({playerHp:50,playerMp:20,playerMaxHp:100,playerMaxMp:80,preparations:[prep]});
for(const e of doc.efeitos){
 assert.deepEqual(e.fontes,canonical.get(e.id).sort((a,b)=>a.ingrediente.localeCompare(b.ingrediente)));
 assert.ok(e.criterio_aceite&&e.estado_alterado_proposto&&e.temporalidade_proposta&&e.limite&&e.alvo_proposto);
 assert.equal(e.aprovacao_numerica,false);assert.ok(Object.values(e.parametros_pendentes).every(v=>v===null));
 const expected=support.includes(e.id),prep=p([e.id]),state=b(prep),snapshot=JSON.stringify(state);
 for(const context of ['combat','exploration'])assert.equal(inspectPreparationContract(doc,prep,context).ready,expected,e.id);
 const result=runtime.applyBattlePreparation(state,'qa');
 assert.equal(!result.error,expected,e.id);assert.equal(JSON.stringify(state),snapshot);
 if(!expected){assert.strictEqual(result.state,state);const mixed=p(['restaurar_saude',e.id]);assert.equal(inspectPreparationContract(doc,mixed,'combat').ready,false);const m=b(mixed);assert.strictEqual(runtime.applyBattlePreparation(m,'qa').state,m)}
 else{assert.equal(result.state.preparations.length,0);assert.deepEqual(e.execucao_prealfa.amount,runtime.PREALPHA_RESTORATION[e.id].amount)}
 counts[e.estado==='executor_prealfa_provisorio'?'executor':e.estado==='simulacao_qa_sem_executor'?'simulacao':'bloqueado']++;
}
assert.deepEqual(counts,{executor:2,simulacao:8,bloqueado:43});
for(const bad of [p([]),p(['restaurar_saude','restaurar_saude']),p(['desconhecido']),p(['restaurar_saude'],'veneno')])assert.equal(inspectPreparationContract(doc,bad,'combat').ready,false);
assert.equal(inspectPreparationContract(doc,p(['restaurar_saude']),'rest').ready,false);
const both=p(support),start=b(both),applied=runtime.applyBattlePreparation(start,'qa');
assert.equal(applied.state.playerHp,74);assert.equal(applied.state.playerMp,32);assert.equal(applied.state.preparations.length,0);
assert.ok(runtime.applyBattlePreparation(applied.state,'qa').error);
assert.deepEqual(runtime.reconcileBattlePreparations([both],[]),[]);
const char={hp:50,mp:20,alchemy:{preparations:[both]}},ex=runtime.applyExplorationPreparation(char,'qa',100,80);
assert.equal(ex.quantityConsumed,1);assert.equal(ex.character.hp,74);assert.equal(ex.character.mp,32);assert.equal(char.alchemy.preparations.length,1);
assert.ok(runtime.applyExplorationPreparation({...char,hp:100,mp:80},'qa',100,80).error);
assert.ok(runtime.applyExplorationPreparation({...char,hp:0},'qa',100,80).error);
const ids=Object.keys(cur.itens).sort();let total=0,valid=0,yes=0,mixed=0,no=0;
for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){total++;const m=examineMixture(cur,combos,[ids[i],ids[j]]);if(!m.effects.length)continue;valid++;const n=m.effects.filter(e=>support.includes(e.id)).length;const prep=p(m.effects.map(e=>e.id));assert.equal(inspectPreparationContract(doc,prep,'combat').ready,n===m.effects.length);if(n===m.effects.length)yes++;else if(n)mixed++;else no++;}
assert.deepEqual(doc.estatisticas.pares,{total,validos:valid,apenas_efeitos_com_executor:yes,mistos_bloqueados:mixed,sem_executor:no});
const st={saude:{current:95,max:100,baseRate:0},magia:{current:30,max:80,baseRate:1}}, ev=[{effectId:'dano_saude',magnitude:40},{effectId:'restaurar_saude',magnitude:40}];
assert.equal(simulateImmediate(st,ev,'net_by_resource').state.saude.current,95);
assert.equal(simulateImmediate(st,ev,'restore_before_damage').state.saude.current,60);
assert.equal(simulateImmediate(st,ev,'damage_before_restore').state.saude.current,95);
assert.equal(simulateCapacity(st,{effectId:'aumentar_saude',magnitude:30},'preserve_current').state.saude.current,95);
assert.equal(simulateCapacity(st,{effectId:'diminuir_magia',magnitude:40},'efficacy_only_unresolved').applied,false);
assert.equal(simulateRegeneration(st,[{effectId:'regenerar_magia',magnitude:4},{effectId:'diminuir_regeneracao_magia',magnitude:2}],2).state.magia.current,36);
const fixture=exampleFixture(),policy=researchPolicy(),command={txId:'qa1',context:'exploration',action:'drink',prepId:'qa-pocao-oculta',targetId:'peren'};
const tx=commitUse(fixture,command,policy);assert.equal(tx.applied,true);assert.equal(tx.next.bag[command.prepId],0);assert.deepEqual(tx.receipt.visibleEffectIds,['restaurar_saude']);assert.equal(commitUse(tx.next,command,policy).applied,false);
assert.strictEqual(changeContextWithoutUse(fixture,'rest').next,fixture);
for(const f of ['data/curadoria_ingredientes.json','data/catalogo-combos-alquimicos.json','data/receitas.json','data/itens.json','game.js','prealfa/VERSION.txt','prealfa/data/receitas.json'])assert.deepEqual(readFileSync(f),execFileSync('git',['show','924a9d764a64696fbf52cadb28990b811d5856bd:'+f],{maxBuffer:20*1024*1024}),f);
console.log('DG-03: 53 contratos, 6105 pares, executor real, cenários QA de recursos e transações; catálogos intactos',counts,doc.estatisticas.pares);
