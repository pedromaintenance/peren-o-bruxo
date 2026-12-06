import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createDG25,dispatchDG25,validateDG25,previewDG25,viewDG25,publicDG25,DG25_SCHEMA} from '../src/homologation-dg25.js';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup,skillLevel} from '../src/progress.js';
import {clockPosition} from '../src/carcaca-time.js';
const ref='e651f0aaa1e6881cc0123435e59de24717ae200d';
const gitJSON=p=>JSON.parse(execFileSync('git',['show',ref+':'+p],{maxBuffer:20*1024*1024}));
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)]));
const d={data,catalogs:buildCatalogs(data),equipment:gitJSON('data/contratos-identidade-equipamentos-v1.json'),combos:gitJSON('data/catalogo-combos-alquimicos.json'),contracts:gitJSON('data/contratos-persistencia-alquimica-v1.json')};
const copy=x=>JSON.parse(JSON.stringify(x));
const strength=['ing-bear-claws','ing-fly-amanita'],vamp=['ing-briar-heart','ing-vampire-dust'],defense=['ing-bleeding-crown','ing-slaughterfish-scales'],poison=['ing-jarrin-root','ing-butterfly-wing'],impure=['ing-blisterwort','ing-canis-root','ing-daedra-heart','ing-dragon-s-tongue'];
const lab=s=>s.alchemy.transformation.permanence.equipment.delivery.lab;
const id=x=>'preparo-dg16-g25-'+x;
const clock=s=>clockPosition(lab(s).bench.envelope.worlds.clock);
function setup({xp=1600,full=false,dimension='carcaca'}={}){
 const raw=newClassicState();raw.skills.alquimia=xp;
 raw.bag={...raw.bag,...Object.fromEntries([...strength,...vamp,...defense,...poison,...impure].map(i=>[i,10]))};
 const envelope=stageFromClassic(raw,d.catalogs);envelope.worlds.clock.dimension=dimension;
 if(full)envelope.character.alchemy.preparations=Array.from({length:400},(_,i)=>({id:'preparo-old-'+i,family:'pocao',ingredients:strength,effects:[{id:'aumentar_forca'}]}));
 return createDG25({envelope,equipment:[{id:'armor-a',modelId:'eq-peitoral-de-ferrugem',enchantment:'clear_qa',coating:'clear_qa'}],credits:10,crafting:{stock:[{id:'iron',item:'mat-ferro-bruto',city:'thargrid',quantity:2}],projects:['rec-adaga-de-ferrugem'],levels:{alquimia:100,forja:100,joalheria:100,curtume:100,cozinha:100,escrita:100,encantamento:100}}},d);
}
const go=(s,c)=>dispatchDG25(s,d,c);
const brew=(s,txId,ingredients)=>go(s,{type:'brew',txId,ingredients}).next;
const confirm=(s,c)=>{const p=previewDG25(s,d,c);assert.equal(p.ready,true);return {...c,confirmation:p.confirmation};};
const deny=(s,c,pattern)=>{const before=JSON.stringify(s);assert.throws(()=>go(s,c),pattern);assert.equal(JSON.stringify(s),before);};
const elixir=(txId,p)=>({type:'elixir',txId,preparation:id(p),vehicle:'elixir_qa',context:'exploration',target:'peren',model:'marginal',reversalPolicy:'intervention_qa'});
const temp=(txId,p)=>({type:'temporary',txId,preparation:id(p),target:'peren',model:'marginal',referenceMinutes:30,resistance:'pass'});
const expose=(txId,p)=>({type:'expose',txId,preparation:id(p),vehicle:'transformacao_qa',context:'exploration',target:'peren',model:'marginal',thresholds:[10,20,30],reversalPolicy:'any_stage_qa',resistance:'pass'});
const rectify=(txId,p)=>({type:'rectify',txId,preparation:id(p),context:'exploration',threshold:75,learned:true,instrument:true,scores:{aumentar_carisma:12,diminuir_forca:8},dominant:'aumentar_carisma',secondary:'diminuir_forca',cost:3,minutes:15,outcome:'success'});
test('One global source, one transaction identity, serialized replay and tamper detection',()=>{
 const s=setup(),a={type:'brew',txId:'b1',ingredients:strength},q=go(s,a);
 assert.equal(q.next.schema,DG25_SCHEMA);assert.equal(q.next.sources[id('b1')].status,'available');
 assert.equal(go(copy(q.next),a).applied,false);
 deny(q.next,{...a,ingredients:defense},/Colisão global/);
 deny(q.next,{type:'time',txId:'b1',minutes:1},/Colisão global/);
 const x=go(q.next,temp('t1','b1'));
 assert.deepEqual(x.receipt.settled,[id('b1')]);assert.equal(x.next.sources[id('b1')].domain,'temporary');
 deny(x.next,temp('t2','b1'),/Instância/);
 assert.equal(validateDG25(copy(x.next),d),true);
 assert.equal(go(copy(x.next),temp('t1','b1')).applied,false);
 assert.throws(()=>validatePhaserBackup(JSON.stringify(x.next),d.catalogs));
 const altered=copy(x.next);altered.sources[id('b1')].status='available';
 assert.throws(()=>validateDG25(altered,d),/diverge/);
 const forged=copy(x.next);forged.journal[1].receipt.consumed=0;
 assert.throws(()=>validateDG25(forged,d),/Recibo/);
 assert.deepEqual(publicDG25(x),{applied:true,message:'Operação QA registrada.'});
});
test('Bidirectional conflict: permanent vs temporary; reversal preserves unrelated state',()=>{
 let s=brew(brew(setup(),'a',strength),'b',strength);
 const e=confirm(s,elixir('e','a'));s=go(s,e).next;
 deny(s,temp('t','b'),/permanente/);
 s=go(s,{type:'reverseElixir',txId:'rev',change:'perm-g25-e',qaAuthorized:true}).next;
 s=go(s,temp('t','b')).next;assert.equal(viewDG25(s,d).temporary.length,1);
 const z=brew(brew(setup(),'a',strength),'b',strength);
 const active=go(z,temp('t','a')).next;
 assert.equal(previewDG25(active,d,elixir('e','b')).ready,false);
 deny(active,{...elixir('e','b'),confirmation:'invalid'},/temporária/);
});
test('Brew during transformation charges time once and records all crossed thresholds; frozen clock stays frozen',()=>{
 for(const dimension of ['carcaca','shadowfade']){
  let s=brew(setup({dimension}),'v',vamp);s=go(s,confirm(s,expose('ex','v'))).next;
  const start=clock(s),q=go(s,{type:'brew',txId:'b',ingredients:defense});
  const elapsed=dimension==='carcaca'?50:0;
  assert.equal(clock(q.next)-start,elapsed);
  assert.equal(q.receipt.minutes,elapsed);
  assert.deepEqual(q.receipt.crossed,dimension==='carcaca'?[1,2,3].map(i=>({episode:'trans-g25-ex',stage:i,at:start+10*i})):[]);
  assert.equal(viewDG25(q.next,d).transformation.stage,dimension==='carcaca'?3:0);
  assert.equal(validateDG25(copy(q.next),d),true);
 }
});
test('Integrated scenario: balm, elixir, transformation, poison failure, rectification and plan retain independent records',()=>{
 let s=setup();for(const [k,p] of [['a',strength],['b',defense],['v',vamp],['p',poison],['i',impure]])s=brew(s,k,p);
 s=go(s,confirm(s,elixir('e','a'))).next;
 s=go(s,{type:'equip',txId:'eq',slot:'torso',item:'armor-a',context:'exploration'}).next;
 s=go(s,{type:'balm',txId:'balm',target:'armor-a',preparation:id('b'),vehicle:'balsamo_qa',context:'exploration',model:'marginal',referenceMinutes:30}).next;
 s=go(s,confirm(s,expose('ex','v'))).next;
 const fail=go(s,{type:'delivery',txId:'poison',preparation:id('p'),family:'veneno',route:'thrown_flask',context:'combat',target:'qa-target',model:'marginal',referenceMinutes:30,failurePolicy:'consume_resolved',delivery:'miss',resistance:'not_applicable',consent:'not_applicable'});
 assert.equal(fail.receipt.consumed,1);assert.equal(fail.next.sources[id('p')].status,'settled');
 assert.equal(lab(fail.next).conditions.length,0);s=fail.next;
 s=go(s,confirm(s,rectify('r','i'))).next;
 assert.equal(viewDG25(s,d).transformation.stage,1);
 const before=clock(s),plan=go(s,{type:'plan',txId:'plan',steps:[{id:'dagger',recipe:'rec-adaga-de-ferrugem',city:'thargrid',batches:1}]});
 assert.equal(clock(plan.next),before);
 s=go(plan.next,{type:'time',txId:'tick',minutes:15}).next;
 const v=viewDG25(s,d);assert.equal(v.available,0);assert.equal(v.settled,5);assert.equal(v.transformation.stage,3);assert.equal(v.permanent.length,1);assert.equal(v.equipment[0].visibleTreatments.length,0);assert.equal(v.planned,1);
 assert.equal(s.alchemy.operations[0].residue.executable,false);
 assert.equal(validateDG25(copy(s),d),true);
});
test('Capacity guard is composition-independent; no valid/invalid leak or eviction',()=>{
 const s=setup({full:true});assert.equal(lab(s).bench.envelope.character.alchemy.preparations.length,400);
 for(const ingredients of [strength,['ing-vampire-dust','ing-daedra-heart']])deny(s,{type:'brew',txId:'full',ingredients},/Capacidade de preparados/);
});
test('Rectification requires effective skill level rather than raw XP',()=>{
 const s=brew(setup({xp:85}),'i',impure);
 assert.ok(lab(s).bench.envelope.character.skills.alquimia>=75);
 assert.ok(skillLevel(lab(s).bench.envelope.character.skills.alquimia)<75);
 assert.equal(previewDG25(s,d,rectify('r','i')).ready,false);
 deny(s,{...rectify('r','i'),confirmation:'invalid'},/Requisitos/);
});
