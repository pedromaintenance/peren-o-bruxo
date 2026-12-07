import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,createProgressBridge,toCombatProfile,PHASER_KEY} from '../src/progress.js';
import {newBattle,stepBattle} from '../src/combat.js';
import {inspectBattlePreparation} from '../src/prepared-use.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)))]));
const c=buildCatalogs(data);
const pair=['ing-blue-mountain-flower','ing-butterfly-wing'],trio=['ing-felsaad-tern-feathers','ing-imp-stool','ing-butterfly-wing'],impure=['ing-blisterwort','ing-canis-root','ing-daedra-heart','ing-dragon-s-tongue'];
const copy=x=>JSON.parse(JSON.stringify(x));
const fresh=()=>stageFromClassic({...newClassicState(),hp:50,mp:30,bag:{...newClassicState().bag,...Object.fromEntries([...pair,...trio,...impure].map(id=>[id,10]))}},c);
const apply=(s,command)=>applyTransaction(s,command,c);
const brew=(s,ingredients=pair)=>apply(s,{type:ingredients.length===2?'brewPair':'brewMix',ingredients});
const use=id=>({type:'usePreparation',id,context:'exploration'});
const sale=id=>({type:'sellPreparation',id,merchantId:'portomonte-sofia-do-porto-seguro'});
const load=s=>validatePhaserBackup(JSON.stringify(s),c);
const begin=(s,key='murin::dg28')=>newBattle({type:'mob-ettercap',name:'Ettercap'},toCombatProfile(s,c),key);
const deny=(s,fn,pattern)=>{const before=JSON.stringify(s);assert.throws(fn,pattern);assert.equal(JSON.stringify(s),before);};
class Store{constructor(){this.map=new Map();this.fail=false;}getItem(k){return this.map.get(k)??null;}setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.map.set(k,String(v));}}
test('DG28: two identical recipes mint different instances; provenance and origins survive consumption',()=>{
 const a=brew(fresh()),b=brew(a.next),p=a.result.preparation,q=b.result.preparation;
 assert.notEqual(p.id,q.id);assert.deepEqual(p.effects,q.effects);assert.equal(p.provenance,'dg29-pair-v1');
 assert.deepEqual(b.next.preparationRegistry.records[p.id],{status:'available',source:p,settlement:null});
 const spent=apply(b.next,use(p.id)),s=load(spent.next);
 assert.deepEqual(s.character.alchemy.preparations,[q]);assert.equal(s.preparationRegistry.records[p.id].status,'settled');
 assert.deepEqual(s.preparationRegistry.records[p.id].source,p);
 assert.deepEqual(s.preparationRegistry.records[p.id].settlement,{domain:'exploration',reference:'prepared-use:'+p.id});
 assert.equal(apply(s,use(p.id)).applied,false);
 deny(s,()=>apply(s,sale(p.id)),/indisponível/);
});
test('DG28: sale settles once, retains other instance, never reissues a sold serial',()=>{
 const a=brew(fresh()),b=brew(a.next),p=a.result.preparation,q=b.result.preparation;
 const sold=apply(b.next,sale(p.id)),s=load(sold.next);
 assert.deepEqual(s.character.alchemy.preparations,[q]);assert.equal(s.preparationRegistry.records[p.id].settlement.domain,'sale');
 assert.equal(s.ledger['prepared-sale:'+p.id].item,p.id);
 deny(s,()=>apply(s,sale(p.id)),/indisponível/);
 deny(s,()=>apply(s,use(p.id)),/indisponível/);
 const third=brew(s);assert.notEqual(third.result.preparation.id,p.id);assert.equal(third.next.preparationRegistry.records[p.id].status,'settled');
});
test('DG28: combat tracks exact consumption in victory, escape and defeat; no deletion of blocked frasks',()=>{
 for(const status of ['won','fled','lost']){
  const a=brew(fresh(),trio),b=brew(a.next,impure),s=b.next,id=a.result.preparation.id,blocked=b.result.preparation.id;
  const battle=begin(s,'murin::'+status);
  assert.equal(inspectBattlePreparation(b.result.preparation).ok,false);
  const refused=stepBattle(battle,'prepared:'+blocked,()=>.1);assert.equal(refused.state,battle);
  const used=stepBattle(battle,'prepared:'+id,()=>.1).state;
  assert.deepEqual(used.preparedSpent,[id]);
  const end={...used,status,...(status==='won'?{hp:0}:status==='lost'?{playerHp:0}:{})};
  const tx=apply(s,{type:status==='won'?'victory':'escape',battle:end}),loaded=load(tx.next);
  assert.deepEqual(loaded.character.alchemy.preparations,[b.result.preparation]);
  assert.deepEqual(loaded.preparationRegistry.records[id].settlement,{domain:'battle',reference:'battle:'+end.key});
  assert.deepEqual(tx.result.preparedSpent,[id]);
  assert.equal(apply(loaded,{type:status==='won'?'victory':'escape',battle:end}).applied,false);
 }
});
test('DG28: reject stale battle, missing or duplicate consumption evidence and mutated surviving metadata',()=>{
 const a=brew(fresh()),b=brew(a.next,impure),s=b.next,p=a.result.preparation,q=b.result.preparation;
 const battle=begin(s),cmd=battle=>({type:'escape',battle:{...battle,status:'fled'}});
 const missing=copy(battle);missing.preparations.shift();deny(s,()=>apply(s,cmd(missing)),/Consumo.*divergente/);
 const blocked=copy(battle);blocked.preparations.pop();blocked.preparedSpent=[q.id];deny(s,()=>apply(s,cmd(blocked)),/Consumo.*divergente/);
 const forged=copy(battle);forged.preparations[0].effects[0].origens[0].intensidade=99;deny(s,()=>apply(s,cmd(forged)),/Composição.*divergente/);
 const duplicate=stepBattle(battle,'prepared:'+p.id,()=>.1).state;duplicate.preparedSpent.push(p.id);deny(s,()=>apply(s,cmd(duplicate)),/Consumo.*divergente/);
 const after=brew(s).next;deny(after,()=>apply(after,cmd(battle)),/Snapshot.*divergente/);
});
test('DG28: backup rejects duplicate, malformed, oversized, missing, altered, resurrected and unmatched records',()=>{
 const a=brew(fresh()),p=a.result.preparation,s=a.next;
 for(const mutate of [
  x=>x.character.alchemy.preparations.push(copy(p)),
  x=>x.character.alchemy.preparations.push(null),
  x=>x.character.alchemy.preparations=Array.from({length:401},(_,i)=>({...p,id:'preparo-extra-'+i})),
  x=>x.character.alchemy.preparations=[],
  x=>x.character.alchemy.preparations[0].effects[0].origens[0].intensidade=99,
  x=>delete x.preparationRegistry.records[p.id],
  x=>x.preparationRegistry.nextSerial=1,
  x=>x.preparationRegistry.records[p.id].source.ingredients.reverse()
 ]){const bad=copy(s);mutate(bad);assert.throws(()=>load(bad));}
 const spent=apply(s,use(p.id)).next;
 const resurrected=copy(spent);resurrected.character.alchemy.preparations.push(p);assert.throws(()=>load(resurrected),/divergente/);
 const noReceipt=copy(spent);delete noReceipt.ledger['prepared-use:'+p.id];assert.throws(()=>load(noReceipt),/Recibo/);
});
test('DG28: older v2 backups migrate without dropping stock, with tombstones for legacy usage',()=>{
 const s=fresh(),p={id:'preparo-9',family:'pocao',ingredients:pair,effects:[{id:'restaurar_saude',nome:'Restaurar Saúde'}],createdDay:1};
 s.character.alchemy.preparations=[p];s.ledger['prepared-use:preparo-12']={type:'usePreparation',id:'preparo-12'};
 assert.deepEqual(load(s).character.alchemy.preparations,[p]);
 const tx=brew(s),r=tx.next.preparationRegistry;
 assert.equal(tx.result.preparation.id,'preparo-13');assert.deepEqual(r.records[p.id].source,p);assert.equal(r.records['preparo-12'].settlement.domain,'legacy-use');
 const invalid=copy(s);invalid.character.alchemy.preparations.push({...p,id:'preparo-12'});assert.throws(()=>load(invalid),/já consta/);
});
test('DG28: restore deliberately rolls back stock but preserves serial high-water and invalidates old battle; storage failure is atomic',()=>{
 const storage=new Store(),bridge=createProgressBridge(storage,c);
 bridge.restore(JSON.stringify(fresh()));const initial=bridge.export();
 const a=bridge.execute({type:'brewPair',ingredients:pair}),p=a.result.preparation;
 const old=begin(bridge.read(),'murin::old-timeline');
 const oldBackup=bridge.export();bridge.execute(use(p.id));const spent=bridge.read();
 bridge.restore(initial);
 const q=bridge.execute({type:'brewPair',ingredients:pair}).result.preparation;
 assert.notEqual(q.id,p.id);assert.ok(bridge.read().preparationRegistry.nextSerial>spent.preparationRegistry.nextSerial);
 bridge.restore(oldBackup);
 assert.deepEqual(bridge.state.alchemy.preparations,[p]);assert.throws(()=>bridge.finishBattle({...old,status:'fled'}),/Snapshot/);
 const before=bridge.export();storage.fail=true;
 assert.throws(()=>bridge.execute(use(p.id)),/QuotaExceededError/);assert.equal(bridge.export(),before);
 storage.fail=false;const loaded=createProgressBridge(storage,c);assert.equal(loaded.state.alchemy.preparations[0].id,p.id);
 assert.equal(JSON.parse(storage.getItem(PHASER_KEY)).preparationRegistry.records[p.id].status,'available');
});
