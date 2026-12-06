import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {DG22_SCHEMA,REVERSAL_POLICIES,createDG22,previewDG22,exposeDG22,advanceDG22,reverseDG22,viewDG22} from '../src/alchemy-transformation-dg22.js';
import {createDG21,previewElixirDG21,applyElixirDG21,visibleDG21} from '../src/alchemy-permanence-dg21.js';
import {createDG20} from '../src/equipment-treatments-dg20.js';
import {createDG19} from '../src/alchemy-delivery-dg19.js';
import {createDG18} from '../src/alchemy-conditions-dg18.js';
import {createDG16Bench,brewDG16} from '../src/alchemy-bench-dg16.js';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup} from '../src/progress.js';
import {clockPosition} from '../src/carcaca-time.js';
const ref='e651f0aaa1e6881cc0123435e59de24717ae200d';
const gitJSON=p=>JSON.parse(execFileSync('git',['show',ref+':'+p],{maxBuffer:20*1024*1024}));
const equipment=gitJSON('data/contratos-identidade-equipamentos-v1.json'),combos=gitJSON('data/catalogo-combos-alquimicos.json'),contracts=gitJSON('data/contratos-persistencia-alquimica-v1.json');
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)]));
const c=buildCatalogs(data),copy=x=>JSON.parse(JSON.stringify(x));
const vamp=['ing-briar-heart','ing-vampire-dust'],strength=['ing-bear-claws','ing-fly-amanita'];
const lab=s=>s.permanence.equipment.delivery.lab;
function setup(pairs=[vamp],catalog=c){
 const raw=newClassicState();raw.hp=50;raw.bag={...raw.bag,...Object.fromEntries(pairs.flat().map(id=>[id,4]))};
 let b=createDG16Bench(stageFromClassic(raw,catalog));
 pairs.forEach((ingredients,i)=>{b=brewDG16(b,catalog,combos,{txId:'flask-'+i,ingredients}).next;});
 return createDG22(createDG21(createDG20(createDG19(createDG18(b)),equipment,[]),equipment),equipment);
}
const cmd=(p={})=>({txId:'one',preparation:'preparo-dg16-flask-0',vehicle:'transformacao_qa',target:'peren',context:'exploration',thresholds:[10,20,30],model:'marginal',reversalPolicy:'before_terminal_qa',resistance:'pass',...p});
const preview=(s,p={},catalog=c)=>previewDG22(s,equipment,catalog.curadoria_ingredientes,combos,contracts,cmd(p));
const expose=(s,p={},catalog=c)=>exposeDG22(s,equipment,catalog.curadoria_ingredientes,combos,contracts,cmd(p));
const confirmed=(s,p={},catalog=c)=>{const q=preview(s,p,catalog);assert.equal(q.ready,true);return {...p,confirmation:q.confirmation};};
const view=s=>viewDG22(s,equipment);
const tick=(s,minutes,txId='tick')=>advanceDG22(s,equipment,c,{minutes,txId});
const deny=(s,fn,pattern)=>{const old=JSON.stringify(s);assert.throws(fn,pattern);assert.equal(JSON.stringify(s),old);};
test('Canonical sources, explicit exposure, no actor mutation, source preserved',()=>{
 const s=setup(),p=lab(s).bench.preparations[0],before=JSON.stringify(s);
 assert.deepEqual(p.effects.map(e=>e.id),['vampirismo']);
 assert.deepEqual(p.effects[0].origens.map(o=>o.intensidade).sort(),[2,3]);
 const q=confirmed(s),x=expose(s,q);
 assert.deepEqual(x.receipt,{consumed:1,progressive:true});
 assert.equal(x.next.schema,DG22_SCHEMA);assert.throws(()=>validatePhaserBackup(JSON.stringify(x.next),c));
 assert.deepEqual(x.next.episodes[0].source,p);
 assert.equal(x.next.episodes[0].powerEighths,10);
 assert.equal(x.next.episodes[0].end,null);
 assert.equal(lab(x.next).bench.preparations.length,0);
 assert.deepEqual(lab(x.next).bench.envelope,lab(s).bench.envelope);
 assert.deepEqual(view(x.next),{state:'progressao_qa',stage:0,transformedQA:false});
 assert.equal(JSON.stringify(s),before);
});
test('Consent and resistance gate every exposure; no hidden effect disclosure or mixed batch',()=>{
 const s=setup(),q=confirmed(s);
 deny(s,()=>expose(s),/Confirmação/);
 for(const p of [{thresholds:[1,2,3]},{model:'aditivo'},{reversalPolicy:'any_stage_qa'}])deny(s,()=>expose(s,{...q,...p}),/Confirmação/);
 for(const thresholds of [[0,10,20],[10,10,20],[30,20,10],[10,20],[10,20,525601]])assert.equal(preview(s,{thresholds}).ready,false);
 for(const resistance of ['resisted','unresolved'])deny(s,()=>expose(s,confirmed(s,{resistance})),/Resistência/);
 for(const p of [{target:'qa-target'},{context:'combat'},{vehicle:'tonico'}])assert.equal(preview(s,p).ready,false);
 const h=copy(s);lab(h).bench.envelope.character.alchemy.known={};
 assert.deepEqual(preview(h),{ready:false,message:'Transformação indisponível no laboratório.'});
 deny(h,()=>expose(h,q),/Identificação/);
 const bad=copy(s);lab(bad).bench.preparations[0].effects[0].origens[0].intensidade=99;deny(bad,()=>expose(bad,q),/divergente/);
 const wrong=setup([strength]);assert.equal(preview(wrong).ready,false);
 const [a,b]=vamp,synthetic={itens:{[a]:{atributos:[{id:'vampirismo',intensidade:2},{id:'aumentar_forca',intensidade:2}]},[b]:{atributos:[{id:'vampirismo',intensidade:3},{id:'aumentar_forca',intensidade:1}]}}};
 const cat=buildCatalogs({...data,curadoria_ingredientes:synthetic}),mixed=setup([vamp],cat);
 assert.equal(lab(mixed).bench.preparations[0].effects.length,2);assert.equal(preview(mixed,{},cat).ready,false);
});
test('Exact thresholds, large pulse equivalence, terminal persistence and replay',()=>{
 const s=setup(),q=confirmed(s),x=expose(s,q).next,start=x.episodes[0].start;
 const before=tick(x,9,'nine').next;assert.equal(view(before).stage,0);
 const first=tick(before,1,'first');assert.equal(view(first.next).stage,1);
 assert.deepEqual(first.receipt.crossed,[{episode:'trans-one',stage:1,at:start+10}]);
 const second=tick(first.next,10,'second').next;assert.equal(view(second).stage,2);
 const third=tick(second,10,'third').next;assert.deepEqual(view(third),{state:'vampiro_qa',stage:3,transformedQA:true});
 const bulk=tick(x,30,'bulk');assert.deepEqual(bulk.next.episodes,third.episodes);
 assert.deepEqual(bulk.receipt.crossed,[1,2,3].map(i=>({episode:'trans-one',stage:i,at:start+10*i})));
 const later=tick(copy(third),60,'later');assert.deepEqual(later.receipt.crossed,[]);assert.deepEqual(view(later.next),view(third));
 assert.equal(tick(copy(later.next),60,'later').applied,false);
 deny(later.next,()=>tick(later.next,59,'later'),/Colisão/);
 assert.equal(expose(copy(later.next),q).applied,false);
 deny(later.next,()=>expose(later.next,{...q,model:'aditivo'}),/Colisão/);
});
test('Calendar rollover, historical flag, frozen dimension and shared time',()=>{
 for(const dimension of ['carcaca','shadowfade']){
  const s=setup();lab(s).bench.envelope.worlds.clock={year:982,day:365,minute:1430,dimension};
  const x=expose(s,confirmed(s)).next,at=clockPosition(lab(x).bench.envelope.worlds.clock),out=tick(x,30);
  assert.equal(out.receipt.elapsed,dimension==='carcaca'?30:0);
  assert.equal(clockPosition(lab(out.next).bench.envelope.worlds.clock)-at,out.receipt.elapsed);
  assert.equal(view(out.next).stage,dimension==='carcaca'?3:0);
  if(dimension==='carcaca')assert.equal(lab(out.next).bench.envelope.worlds.historicalFlags.abismo_invadido_por_demonios,true);
 }
});
test('Three explicit reversal scenarios, historical cutoff, no source refund or duplicate exposure',()=>{
 for(const reversalPolicy of REVERSAL_POLICIES){
  const s=setup([vamp,vamp]),p=confirmed(s,{reversalPolicy}),x=expose(s,p).next;
  const next={txId:'two',preparation:'preparo-dg16-flask-1'};
  assert.equal(preview(x,next).ready,false);
  const early=tick(x,20,'early').next,terminal=tick(early,10,'terminal').next;
  const rev={txId:'reverse',episode:'trans-one',qaAuthorized:true};
  deny(early,()=>reverseDG22(early,equipment,{...rev,qaAuthorized:false}),/explícita/);
  if(reversalPolicy==='locked_qa'){deny(early,()=>reverseDG22(early,equipment,rev),/indisponível/);continue;}
  if(reversalPolicy==='before_terminal_qa')deny(terminal,()=>reverseDG22(terminal,equipment,rev),/indisponível/);
  const before=reversalPolicy==='any_stage_qa'?terminal:early,r=reverseDG22(before,equipment,rev);
  assert.deepEqual(r.receipt,{reversed:true,returned:0});
  assert.deepEqual(view(r.next),{state:'sem_transformacao_ativa',stage:null,transformedQA:false});
  assert.equal(lab(r.next).bench.preparations.length,1);
  assert.deepEqual(lab(r.next).bench.envelope,lab(before).bench.envelope);
  assert.equal(reverseDG22(copy(r.next),equipment,rev).applied,false);
  const later=tick(r.next,60,'after-reversal').next;
  assert.deepEqual(later.episodes[0].transitions,before.episodes[0].transitions);
  assert.equal(expose(later,confirmed(later,next)).next.episodes.length,2);
 }
});
test('Permanent effects remain separate from transformation and cannot be erased by reversal',()=>{
 const s=setup([vamp,strength]);
 const p={txId:'elixir',preparation:'preparo-dg16-flask-1',vehicle:'elixir_qa',context:'exploration',target:'peren',model:'marginal',reversalPolicy:'locked_qa'};
 const q=previewElixirDG21(s.permanence,equipment,c.curadoria_ingredientes,combos,contracts,p);
 assert.equal(q.ready,true);
 s.permanence=applyElixirDG21(s.permanence,equipment,c.curadoria_ingredientes,combos,contracts,{...p,confirmation:q.confirmation}).next;
 const a=expose(s,confirmed(s,{reversalPolicy:'any_stage_qa'})).next;
 const t=tick(a,30).next,r=reverseDG22(t,equipment,{txId:'reverse',episode:'trans-one',qaAuthorized:true});
 assert.deepEqual(visibleDG21(r.next.permanence,equipment),[{effect:'aumentar_forca',permanent:true,remaining:null}]);
 assert.equal(lab(r.next).bench.preparations.length,0);
});
