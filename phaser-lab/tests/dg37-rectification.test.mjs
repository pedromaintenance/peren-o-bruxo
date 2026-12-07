import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,toCombatProfile,createProgressBridge,skillLevel,marketQuote} from '../src/progress.js';
import {previewRectification,RECTIFICATION_LEVEL,RECTIFICATION_COST,RECTIFICATION_MINUTES} from '../src/alchemy-rectification.js';
import {inspectHostilePreparation} from '../src/hostile-preparations.js';
import {inspectBattlePreparation} from '../src/prepared-use.js';
import {newBattle,stepBattle} from '../src/combat.js';
import {clockPosition} from '../src/carcaca-time.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const pure=['ing-blisterwort','ing-canis-root','ing-daedra-heart','ing-dragon-s-tongue'],triple=['ing-blisterwort','ing-butterfly-wing','ing-daedra-heart','ing-dragon-s-tongue'];
const copy=x=>JSON.parse(JSON.stringify(x)),fresh=(points=1400)=>stageFromClassic({...newClassicState(),skills:{...newClassicState().skills,alquimia:points},hp:70,gold:180,bag:{...newClassicState().bag,...Object.fromEntries([...pure,...triple].map(id=>[id,10]))}},c);
const apply=(s,cmd)=>applyTransaction(s,cmd,c),load=s=>validatePhaserBackup(JSON.stringify(s),c),tick=(s,minutes)=>apply(s,{type:'passTime',minutes}).next;
const brew=(s,ingredients=pure)=>{const tx=apply(s,{type:'brewMix',ingredients});return {s:tx.next,p:tx.result.preparation};};
const preview=(s,p,preserve='diminuir_forca',remove='aumentar_carisma')=>previewRectification(s,c,skillLevel(s.character.skills.alquimia),p.id,preserve,remove);
const command=(s,p,preserve='diminuir_forca',remove='aumentar_carisma')=>({type:'rectifyPreparation',id:p.id,preserve,remove,context:'exploration',confirmed:true,confirmation:preview(s,p,preserve,remove).confirmation});
test('DG37: real Impure quartet becomes a new usable poison; source, cost, potency and residue conserved',()=>{
 const q=brew(fresh()),cmd=command(q.s,q.p),before=JSON.stringify(q.s),out=apply(q.s,cmd),s=load(out.next),p=out.result.preparation;
 assert.equal(q.p.classification.kind,'impuro');assert.equal(q.p.effects.length,2);
 assert.notEqual(p.id,q.p.id);assert.equal(p.family,'veneno');assert.equal(p.classification.kind,'comum');
 assert.deepEqual(p.effects,q.p.effects.filter(e=>e.id==='diminuir_forca'));
 assert.deepEqual(out.result.rectification.residue,q.p.effects.find(e=>e.id==='aumentar_carisma'));
 assert.deepEqual(p.ingredients,q.p.ingredients);assert.equal(inspectHostilePreparation(p).plan[0].amount,15);
 assert.equal(s.character.gold,q.s.character.gold-RECTIFICATION_COST);assert.equal(clockPosition(s.worlds.clock)-clockPosition(q.s.worlds.clock),RECTIFICATION_MINUTES);
 assert.deepEqual(s.character.bag,q.s.character.bag);assert.deepEqual(s.character.skills,q.s.character.skills);
 assert.equal(s.preparationRegistry.records[q.p.id].settlement.domain,'rectification');assert.deepEqual(s.character.alchemy.preparations,[p]);
 assert.equal(JSON.stringify(q.s),before);assert.equal(apply(s,cmd).applied,false);
 assert.throws(()=>apply(s,{...cmd,remove:'diminuir_forca'}),/divergente/);
 assert.throws(()=>marketQuote(s,c,{type:'sellPreparation',id:p.id}),/retificados/);
});
test('DG37: remove only one effect and conserve third property exactly, without inventing family or partial executor',()=>{
 const q=brew(fresh(),triple),tx=apply(q.s,command(q.s,q.p)),p=tx.result.preparation;
 assert.equal(q.p.effects.length,3);assert.deepEqual(p.effects,q.p.effects.filter(e=>e.id!=='aumentar_carisma'));
 assert.equal(p.family,'indefinido');assert.equal(p.potency.restorations[0].amount,24);
 assert.equal(inspectBattlePreparation(p).ok,false);assert.equal(inspectHostilePreparation(p).ok,false);
 assert.throws(()=>apply(tx.next,{type:'usePreparation',id:p.id,context:'exploration'}));
 assert.throws(()=>preview(q.s,q.p,'aumentar_carisma','restaurar_saude'),/não resolve/);
 const alternate=apply(q.s,command(q.s,q.p,'aumentar_carisma','diminuir_forca')).result.preparation;
 assert.deepEqual(alternate.effects,q.p.effects.filter(e=>e.id!=='diminuir_forca'));assert.equal(alternate.family,'pocao');
 assert.equal(inspectBattlePreparation(alternate).ok,false);
});
test('DG37: actual hostile combat uses derived preparation and settles original lineage through reload',()=>{
 const q=brew(fresh()),tx=apply(q.s,command(q.s,q.p)),s=tx.next,p=tx.result.preparation;
 const b=newBattle({type:'mob-ettercap',name:'Ettercap'},toCombatProfile(s,c),'murin::dg37'),rolls=[.1,.5,0];
 const hit=stepBattle(b,'hostile:'+p.id,()=>rolls.shift()??0);
 assert.equal(hit.error,undefined);assert.equal(hit.state.hostileReceipts[0].outcome,'hit');
 assert.equal(hit.state.hostileConditions[0].amount,15);
 const done=apply(s,{type:'escape',battle:{...hit.state,status:'fled'}}),loaded=load(done.next);
 assert.equal(loaded.character.alchemy.preparations.length,0);assert.equal(loaded.preparationRegistry.records[p.id].settlement.domain,'battle');
 assert.equal(loaded.preparationRegistry.records[q.p.id].settlement.domain,'rectification');
});
test('DG37: level (not XP), station, gold, knowledge, context, and confirmation required',()=>{
 const low=brew(fresh(20));assert.ok(skillLevel(low.s.character.skills.alquimia)<RECTIFICATION_LEVEL);assert.throws(()=>preview(low.s,low.p),/nível 75/);
 const q=brew(fresh()),cmd=command(q.s,q.p),before=JSON.stringify(q.s);
 for(const [mutate,pattern] of [[x=>x.character.city='thargrid',/Bancada/],[x=>x.character.gold=19,/Ouro/],[x=>x.character.alchemy.known={},/Identificação/],[x=>x.worlds.clock.dimension='shadowfade',/condição/]]){const s=copy(q.s);mutate(s);assert.throws(()=>preview(s,q.p),pattern);}
 assert.throws(()=>apply(q.s,{...cmd,confirmed:false}));assert.throws(()=>apply(q.s,{...cmd,context:'combat'}));
 assert.throws(()=>apply(tick(q.s,1),cmd),/desatualizada/);assert.throws(()=>preview(q.s,q.p,'diminuir_forca','diminuir_forca'));
 assert.equal(JSON.stringify(q.s),before);
});
test('DG37: cannot rectify ordinary/derived preparations, nor duplicate source or create orphan',()=>{
 const q=brew(fresh()),tx=apply(q.s,command(q.s,q.p)),p=tx.result.preparation;
 assert.throws(()=>preview(tx.next,p));assert.throws(()=>preview(tx.next,q.p));
 const bad=copy(tx.next);delete bad.ledger['prepared-use:'+q.p.id];assert.throws(()=>load(bad));
 const orphan=copy(q.s);orphan.character.alchemy.preparations=[p];delete orphan.preparationRegistry;assert.throws(()=>load(orphan));
});
test('DG37: reject altered residue, lineage, output snapshot, potency, amount or time even in both copies',()=>{
 const q=brew(fresh()),tx=apply(q.s,command(q.s,q.p)),s=tx.next,p=tx.result.preparation,key='prepared-use:'+q.p.id;
 const edits=[x=>x.ledger[key].rectification.residue.id='fake',x=>x.ledger[key].rectification.gold++,x=>x.ledger[key].rectification.end++,x=>x.ledger[key].preparation.family='pocao',x=>delete x.preparationRegistry.records[q.p.id],x=>{x.character.alchemy.preparations[0].effects[0].origens[0].intensidade=3;x.preparationRegistry.records[p.id].source=copy(x.character.alchemy.preparations[0]);},x=>{x.character.alchemy.preparations[0].rectification.parent='preparo-999';x.preparationRegistry.records[p.id].source=copy(x.character.alchemy.preparations[0]);}];
 for(const edit of edits){const bad=copy(s);edit(bad);assert.throws(()=>load(bad));}
});
test('DG37: storage failure is atomic; restore invalidates preview and does not reuse output serial',()=>{
 class Store{constructor(){this.m=new Map();this.fail=false;}getItem(k){return this.m.get(k)??null;}setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.m.set(k,String(v));}}
 const q=brew(fresh()),store=new Store(),bridge=createProgressBridge(store,c);
 bridge.restore(JSON.stringify(q.s));const old=bridge.export(),cmd={...command(q.s,q.p),confirmation:bridge.previewRectification(q.p.id,'diminuir_forca','aumentar_carisma').confirmation};
 store.fail=true;assert.throws(()=>bridge.execute(cmd),/QuotaExceededError/);assert.equal(bridge.export(),old);
 store.fail=false;const first=bridge.execute(cmd).result.preparation.id;
 const reopened=createProgressBridge(store,c);assert.equal(reopened.state.alchemy.preparations[0].id,first);
 reopened.restore(old);assert.throws(()=>reopened.execute(cmd),/desatualizada/);
 const second=reopened.execute({...cmd,confirmation:reopened.previewRectification(q.p.id,'diminuir_forca','aumentar_carisma').confirmation}).result.preparation.id;
 assert.notEqual(first,second);
});
