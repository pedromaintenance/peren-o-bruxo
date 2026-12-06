import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {DG21_SCHEMA,REVERSAL_POLICIES,createDG21,previewElixirDG21,applyElixirDG21,reverseElixirDG21,advanceDG21,visibleDG21} from '../src/alchemy-permanence-dg21.js';
import {createDG20,applyBalmDG20} from '../src/equipment-treatments-dg20.js';
import {createDG19} from '../src/alchemy-delivery-dg19.js';
import {createDG18,applyDG18} from '../src/alchemy-conditions-dg18.js';
import {createDG16Bench,brewDG16} from '../src/alchemy-bench-dg16.js';
import {compareModels} from '../src/alchemy-potency-dg17.js';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup} from '../src/progress.js';
import {clockPosition} from '../src/carcaca-time.js';
const ref='e651f0aaa1e6881cc0123435e59de24717ae200d';
const gitJSON=p=>JSON.parse(execFileSync('git',['show',ref+':'+p],{maxBuffer:20*1024*1024}));
const equipment=gitJSON('data/contratos-identidade-equipamentos-v1.json'),combos=gitJSON('data/catalogo-combos-alquimicos.json'),contracts=gitJSON('data/contratos-persistencia-alquimica-v1.json');
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)]));
const c=buildCatalogs(data),copy=x=>JSON.parse(JSON.stringify(x));
const strength=['ing-bear-claws','ing-fly-amanita'],constitution=['ing-bear-claws','ing-blue-mountain-flower'],health=['ing-blue-mountain-flower','ing-butterfly-wing'],vampire=['ing-briar-heart','ing-vampire-dust'],defense=['ing-bleeding-crown','ing-slaughterfish-scales'];
const lab=s=>s.equipment.delivery.lab;
const fixture={id:'armor-a',modelId:'eq-peitoral-de-ferrugem',enchantment:'clear_qa',coating:'clear_qa'};
function setup(pairs=[strength],catalog=c){
 const raw=newClassicState();raw.hp=50;raw.bag={...raw.bag,...Object.fromEntries(pairs.flat().map(id=>[id,4]))};
 let b=createDG16Bench(stageFromClassic(raw,catalog));
 pairs.forEach((ingredients,i)=>{b=brewDG16(b,catalog,combos,{txId:'flask-'+i,ingredients}).next;});
 return createDG21(createDG20(createDG19(createDG18(b)),equipment,[fixture]),equipment);
}
const cmd=(p={})=>({txId:'one',preparation:'preparo-dg16-flask-0',vehicle:'elixir_qa',context:'exploration',target:'peren',model:'marginal',reversalPolicy:'intervention_qa',...p});
const preview=(s,p={},catalog=c)=>previewElixirDG21(s,equipment,catalog.curadoria_ingredientes,combos,contracts,cmd(p));
const apply=(s,p={},catalog=c)=>applyElixirDG21(s,equipment,catalog.curadoria_ingredientes,combos,contracts,cmd(p));
const confirmed=(s,p={},catalog=c)=>{const q=preview(s,p,catalog);assert.equal(q.ready,true);return {...p,confirmation:q.confirmation};};
const view=s=>visibleDG21(s,equipment);
const tick=(s,minutes,txId='tick')=>advanceDG21(s,equipment,c,{minutes,txId});
const deny=(s,fn,pattern)=>{const old=JSON.stringify(s);assert.throws(fn,pattern);assert.equal(JSON.stringify(s),old);};
test('Two real ingredient pairs become explicit permanent QA records, not live stats',()=>{
 assert.equal(contracts.records.length,53);assert.ok(contracts.records.every(r=>r.aprovacao_autoral===false));
 for(const [pair,id] of [[strength,'aumentar_forca'],[constitution,'aumentar_constituicao']]){
  const s=setup([pair]),p=lab(s).bench.preparations[0],before=JSON.stringify(s);
  assert.deepEqual(p.effects.map(e=>e.id),[id]);
  const q=preview(s);assert.equal(q.permanent,true);assert.deepEqual(q.effects,[id]);
  const out=apply(s,{confirmation:q.confirmation}),x=out.next.changes[0];
  assert.deepEqual(out.receipt,{consumed:1,permanent:true});
  assert.equal(x.end,null);assert.equal(x.reversedAt,null);
  assert.equal(x.effects[0].powerEighths,compareModels(p.effects[0].origens,'indefinido').models.marginal.powerEighths);
  assert.deepEqual(x.source,p);assert.equal(lab(out.next).bench.preparations.length,0);
  assert.deepEqual(lab(out.next).bench.envelope,lab(s).bench.envelope);
  assert.deepEqual(view(out.next),[{effect:id,permanent:true,remaining:null}]);
  assert.equal(out.next.schema,DG21_SCHEMA);assert.throws(()=>validatePhaserBackup(JSON.stringify(out.next),c));
  assert.equal(JSON.stringify(s),before);
 }
});
test('Explicit consent binds source, model and reversibility; generic preview blocks hidden or unsupported effects',()=>{
 const s=setup([strength,strength]),p=confirmed(s);
 deny(s,()=>apply(s),/Confirmação/);
 for(const patch of [{preparation:'preparo-dg16-flask-1'},{model:'aditivo'},{reversalPolicy:'locked_qa'}])
  deny(s,()=>apply(s,{...p,...patch}),/Confirmação/);
 for(const patch of [{target:'qa-target'},{vehicle:'tonico'},{context:'combat'}]){
  assert.deepEqual(preview(s,patch),{ready:false,message:'Elixir indisponível para aplicação.'});
  deny(s,()=>apply(s,{...p,...patch}),/Cenário/);
 }
 const hidden=copy(s);lab(hidden).bench.envelope.character.alchemy.known={};
 assert.deepEqual(preview(hidden),{ready:false,message:'Elixir indisponível para aplicação.'});
 deny(hidden,()=>apply(hidden,p),/Identificação/);
 const dead=copy(s);lab(dead).bench.envelope.character.survival.alive=false;
 deny(dead,()=>apply(dead,p),/indisponível/);
 for(const pair of [health,vampire]){
  const bad=setup([pair]);assert.equal(preview(bad).ready,false);
  deny(bad,()=>apply(bad,{confirmation:'anything'}),/recorte/);
 }
});
test('No duplicate permanence or overlapping temporary effect; canonical batch is never silently altered',()=>{
 const s=setup([strength,strength]),p=confirmed(s),x=apply(s,p).next;
 const second={txId:'two',preparation:'preparo-dg16-flask-1'};
 assert.equal(preview(x,second).ready,false);
 deny(x,()=>apply(x,{...second,confirmation:'anything'}),/Permanência/);
 const temp=copy(s);
 temp.equipment.delivery.lab=applyDG18(lab(temp),c.curadoria_ingredientes,combos,contracts,{txId:'temporary',preparation:'preparo-dg16-flask-0',target:'peren',model:'marginal',referenceMinutes:30,resistance:'pass'}).next;
 deny(temp,()=>apply(temp,{...second,confirmation:'anything'}),/temporária/);
 const tampered=copy(s);lab(tampered).bench.preparations[0].effects[0].origens[0].intensidade=99;
 deny(tampered,()=>apply(tampered,p),/divergente/);
 const [a,b]=strength,synthetic={itens:{[a]:{atributos:[{id:'aumentar_forca',intensidade:2},{id:'restaurar_saude',intensidade:2}]},[b]:{atributos:[{id:'aumentar_forca',intensidade:3},{id:'restaurar_saude',intensidade:1}]}}};
 const cat=buildCatalogs({...data,curadoria_ingredientes:synthetic}),mixed=setup([strength],cat);
 assert.equal(lab(mixed).bench.preparations[0].effects.length,2);
 deny(mixed,()=>apply(mixed,{confirmation:'anything'},cat),/recorte/);
});
test('Permanent effects survive time, calendar rollover, frozen dimensions and serialization',()=>{
 for(const dimension of ['carcaca','shadowfade']){
  const s=setup();lab(s).bench.envelope.worlds.clock={year:982,day:365,minute:1430,dimension};
  const x=apply(s,confirmed(s)).next,before=clockPosition(lab(x).bench.envelope.worlds.clock);
  const t=tick(copy(x),60);
  assert.equal(t.receipt.elapsed,dimension==='carcaca'?60:0);
  assert.equal(clockPosition(lab(t.next).bench.envelope.worlds.clock)-before,t.receipt.elapsed);
  assert.deepEqual(view(t.next),view(x));assert.equal(t.next.changes[0].end,null);
  if(dimension==='carcaca')assert.equal(lab(t.next).bench.envelope.worlds.historicalFlags.abismo_invadido_por_demonios,true);
  assert.equal(tick(copy(t.next),60).applied,false);
  deny(t.next,()=>tick(t.next,59),/Colisão/);
 }
});
test('Reversal policies are explicit; intervention is atomic, no flask return, replay and reapplication',()=>{
 for(const reversalPolicy of REVERSAL_POLICIES){
  const s=setup([strength,strength]),p=confirmed(s,{reversalPolicy}),out=apply(s,p),round=copy(out.next);
  assert.equal(apply(round,p).applied,false);
  deny(round,()=>apply(round,{...p,model:'aditivo'}),/Colisão/);
  const rev={txId:'reverse',change:round.changes[0].id,qaAuthorized:true};
  deny(round,()=>reverseElixirDG21(round,equipment,{...rev,qaAuthorized:false}),/explícita/);
  if(reversalPolicy==='locked_qa'){deny(round,()=>reverseElixirDG21(round,equipment,rev),/indisponível/);continue;}
  const r=reverseElixirDG21(round,equipment,rev);
  assert.deepEqual(r.receipt,{reversed:true,returned:0});assert.deepEqual(view(r.next),[]);
  assert.equal(lab(r.next).bench.preparations.length,1);assert.equal(r.next.changes.length,1);
  assert.deepEqual(lab(r.next).bench.envelope,lab(round).bench.envelope);
  assert.equal(reverseElixirDG21(copy(r.next),equipment,rev).applied,false);
  deny(r.next,()=>reverseElixirDG21(r.next,equipment,{...rev,txId:'again'}),/indisponível/);
  const p2=confirmed(r.next,{txId:'second',preparation:'preparo-dg16-flask-1'});
  assert.equal(apply(r.next,p2).next.changes.length,2);
 }
});
test('Equipment treatment coexists independently and expires without removing a permanent record',()=>{
 const s=setup([strength,defense]);
 s.equipment=applyBalmDG20(s.equipment,equipment,c.curadoria_ingredientes,combos,contracts,{txId:'balm',target:'armor-a',preparation:'preparo-dg16-flask-1',vehicle:'balsamo_qa',context:'exploration',model:'marginal',referenceMinutes:30}).next;
 const a=apply(s,confirmed(s)).next;
 const t=tick(a,30).next;
 assert.equal(t.equipment.treatments.length,1);
 assert.deepEqual(view(t),view(a));
 assert.equal(lab(t).bench.preparations.length,0);
});
