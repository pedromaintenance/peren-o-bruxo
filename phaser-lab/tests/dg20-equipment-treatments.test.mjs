import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {DG20_SCHEMA,SLOTS,createDG20,equipDG20,applyBalmDG20,advanceDG20,viewEquipmentDG20} from '../src/equipment-treatments-dg20.js';
import {createDG19} from '../src/alchemy-delivery-dg19.js';
import {createDG18} from '../src/alchemy-conditions-dg18.js';
import {createDG16Bench,brewDG16,resolveDG16} from '../src/alchemy-bench-dg16.js';
import {estimateTemporaryQA} from '../src/alchemy-potency-dg17.js';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup} from '../src/progress.js';
const ref='e651f0aaa1e6881cc0123435e59de24717ae200d';
const gitJSON=p=>JSON.parse(execFileSync('git',['show',ref+':'+p],{maxBuffer:20*1024*1024}));
const equipment=gitJSON('data/contratos-identidade-equipamentos-v1.json'),combos=gitJSON('data/catalogo-combos-alquimicos.json'),contracts=gitJSON('data/contratos-persistencia-alquimica-v1.json');
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)]));
const c=buildCatalogs(data),copy=x=>JSON.parse(JSON.stringify(x));
const defense=['ing-bleeding-crown','ing-slaughterfish-scales'],fire=['ing-ash-creep-cluster','ing-dragon-s-tongue'],health=['ing-blue-mountain-flower','ing-butterfly-wing'];
const armor='eq-peitoral-de-ferrugem';
const fixture=(id,modelId=armor,patch={})=>({id,modelId,enchantment:'clear_qa',coating:'clear_qa',...patch});
function setup(pairs=[defense],items=[fixture('armor-a'),fixture('armor-b')],catalog=c){
 const raw=newClassicState();raw.hp=50;raw.bag={...raw.bag,...Object.fromEntries(pairs.flat().map(id=>[id,4]))};
 let b=createDG16Bench(stageFromClassic(raw,catalog));
 pairs.forEach((ingredients,i)=>{b=brewDG16(b,catalog,combos,{txId:'flask-'+i,ingredients}).next;});
 return createDG20(createDG19(createDG18(b)),equipment,items);
}
const cmd=(p={})=>({txId:'one',target:'armor-a',preparation:'preparo-dg16-flask-0',vehicle:'balsamo_qa',context:'exploration',model:'marginal',referenceMinutes:30,...p});
const balm=(s,p={},catalog=c)=>applyBalmDG20(s,equipment,catalog.curadoria_ingredientes,combos,contracts,cmd(p));
const equip=(s,slot,item,txId='equip-one')=>equipDG20(s,equipment,{slot,item,txId,context:'exploration'});
const view=s=>viewEquipmentDG20(s,equipment);
const tick=(s,minutes,txId='tick')=>advanceDG20(s,equipment,c,{minutes,txId});
const deny=(s,fn,pattern)=>{const old=JSON.stringify(s);assert.throws(fn,pattern);assert.equal(JSON.stringify(s),old);};
test('Audit model contracts and instantiate only explicit DG04 equipment fixtures',()=>{
 assert.equal(equipment.records.length,506);assert.equal(equipment.records.filter(r=>r.slots_propostos.length>0).length,151);
 assert.equal(SLOTS.length,11);
 const s=setup(),before=JSON.stringify(s.delivery);
 for(const r of equipment.records.filter(r=>r.slots_propostos.length>0)){
  const v=createDG20(s.delivery,equipment,[fixture('unit',r.id)]);
  assert.equal(view(v)[0].modelId,r.id);
 }
 assert.equal(JSON.stringify(s.delivery),before);
 assert.throws(()=>createDG20(s.delivery,equipment,[fixture('x'),fixture('x')]),/duplicada/);
 assert.throws(()=>createDG20(s.delivery,equipment,[fixture('x','unknown')]),/equipável/);
 assert.throws(()=>createDG20(s.delivery,equipment,[{id:'x',modelId:armor}]),/explícito/);
 assert.equal(s.schema,DG20_SCHEMA);assert.throws(()=>validatePhaserBackup(JSON.stringify(s),c));
});
test('Two identical models are distinct instances; treatment follows item rather than slot',()=>{
 const s=setup(),e=equip(s,'torso','armor-a').next,before=JSON.stringify(e),p=e.delivery.lab.bench.preparations[0];
 assert.deepEqual(p.effects.map(e=>e.id),['aumentar_defesa']);
 const a=balm(e);
 assert.deepEqual(a.receipt,{sourceReserved:1,conditionApplied:true});
 assert.deepEqual(a.next.treatments[0].source,p);
 assert.equal(a.next.delivery.lab.bench.preparations.length,0);
 assert.deepEqual(a.next.delivery.lab.bench.envelope,e.delivery.lab.bench.envelope);
 assert.deepEqual(view(a.next)[0].visibleTreatments,[{effect:'aumentar_defesa',remaining:30}]);
 assert.deepEqual(view(a.next)[1].visibleTreatments,[]);
 assert.equal(a.next.treatments[0].effects[0].powerEighths,estimateTemporaryQA(p.effects[0].origens,'marginal',30).powerEighths);
 const swap=equip(a.next,'torso','armor-b','swap').next;
 assert.equal(view(swap)[0].slot,null);assert.equal(view(swap)[1].slot,'torso');
 assert.equal(view(swap)[0].visibleTreatments.length,1);assert.equal(view(swap)[1].visibleTreatments.length,0);
 assert.equal(JSON.stringify(e),before);
});
test('Eleven slots, separate ring units, hand conflicts and replay are validated',()=>{
 const ring='eq-anel-de-prata',s=setup([defense],[fixture('ring-a',ring),fixture('ring-b',ring),fixture('bow','eq-arco-de-ferrugem'),fixture('shield','eq-broquel-de-ferrugem')]);
 const a=equip(s,'ring_left','ring-a').next;
 deny(a,()=>equip(a,'ring_right','ring-a','bad'),/dois slots/);
 const b=equip(a,'ring_right','ring-b','ring-two').next;
 assert.equal(equip(copy(b),'ring_right','ring-b','ring-two').applied,false);
 deny(b,()=>equip(b,'ring_right','ring-a','ring-two'),/Colisão/);
 const h=equip(b,'offhand','shield','shield').next;
 deny(h,()=>equip(h,'weapon','bow','bow'),/mãos/);
 const free=equip(h,'offhand',null,'remove').next,w=equip(free,'weapon','bow','bow').next;
 deny(w,()=>equip(w,'offhand','shield','shield2'),/mãos/);
 deny(w,()=>equip(w,'torso','ring-a','bad-slot'),/dois slots|incompatível/);
 assert.equal(w.items.length,s.items.length);
});
test('Unresolved enchantment, coating, wrong target, wrong context, non-balm and unsupported effect are atomic blockers',()=>{
 for(const patch of [{enchantment:'unknown'},{enchantment:'enchanted_qa'},{coating:'unknown'},{coating:'coated_qa'}]){
  const s=setup([defense],[fixture('armor-a',armor,patch)]);
  deny(s,()=>balm(s),/Concorrência/);
 }
 const s=setup([defense],[fixture('armor-a','eq-adaga-de-ferrugem')]);
 deny(s,()=>balm(s),/recorte/);
 const base=setup();
 for(const p of [{target:'absent'},{context:'combat'},{vehicle:'pocao'}])deny(base,()=>balm(base,p));
 const unsupported=setup([health]);deny(unsupported,()=>balm(unsupported),/recorte/);
 const altered=copy(base);altered.delivery.lab.bench.preparations[0].effects[0].origens[0].intensidade=99;
 deny(altered,()=>balm(altered),/divergente/);
});
test('No repeat reservation, no auto return at expiry, reapplication and clock share DG19',()=>{
 const s=setup([defense,fire]),x=balm(s),round=copy(x.next);
 assert.equal(balm(round).applied,false);
 deny(round,()=>balm(round,{target:'armor-b'}),/Colisão/);
 deny(round,()=>balm(round,{txId:'new',target:'armor-b'}),/fora do laboratório/);
 const second={txId:'two',preparation:'preparo-dg16-flask-1'};
 deny(round,()=>balm(round,second),/empilhamento/);
 const almost=tick(round,29).next;assert.equal(view(almost)[0].visibleTreatments[0].remaining,1);
 const end=tick(almost,1,'last').next;assert.deepEqual(view(end)[0].visibleTreatments,[]);
 assert.equal(end.treatments.length,1);assert.equal(end.delivery.lab.bench.preparations.length,1);
 assert.equal(tick(copy(end),1,'last').applied,false);deny(end,()=>tick(end,2,'last'),/Colisão/);
 const re=balm(end,second).next;assert.equal(re.treatments.length,2);assert.equal(re.delivery.lab.bench.preparations.length,0);
});
test('Hidden treatment metadata stays internal; frozen dimension pauses expiration',()=>{
 const s=setup();s.delivery.lab.bench.envelope.character.alchemy.known={};
 s.delivery.lab.bench.envelope.worlds.clock.dimension='shadowfade';
 const x=balm(s),y=tick(x.next,60);
 assert.equal(y.receipt.elapsed,0);
 assert.deepEqual(view(y.next)[0].visibleTreatments,[]);
 assert.equal(y.next.treatments[0].end,x.next.treatments[0].end);
 assert.equal(JSON.stringify(view(y.next)).includes('aumentar_defesa'),false);
 assert.equal(y.next.treatments[0].effects[0].known,false);
});
test('Multieffect batch never silently drops an unsupported property',()=>{
 const [a,b]=defense;
 const synthetic={itens:{[a]:{atributos:[{id:'aumentar_defesa',intensidade:2},{id:'restaurar_saude',intensidade:2}]},[b]:{atributos:[{id:'aumentar_defesa',intensidade:3},{id:'restaurar_saude',intensidade:1}]}}};
 const catalog=buildCatalogs({...data,curadoria_ingredientes:synthetic}),s=setup([defense],undefined,catalog);
 assert.equal(s.delivery.lab.bench.preparations[0].effects.length,2);
 deny(s,()=>balm(s,{},catalog),/recorte/);
});
