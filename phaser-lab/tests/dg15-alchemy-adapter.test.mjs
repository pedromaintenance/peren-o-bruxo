import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectDG15,simulateDG15,publicDG15Receipt} from '../src/alchemy-adapter-dg15.js';
import {resolveAlchemyPair} from '../src/alchemy.js';
import {applyBattlePreparation,applyExplorationPreparation} from '../src/prepared-use.js';
import {newWorldClock,clockPosition} from '../src/carcaca-time.js';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,createProgressBridge,maxClassicHp,maxClassicMp,validatePhaserBackup} from '../src/progress.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const cur=c.curadoria_ingredientes,worldClock=newWorldClock();
const health=['ing-blue-mountain-flower','ing-butterfly-wing'],mana=['ing-red-mountain-flower','ing-white-cap'];
const copy=x=>JSON.parse(JSON.stringify(x));
function real(ids=health,id='preparo-10',source=cur){
 const m=resolveAlchemyPair(source,ids);
 return {id,family:m.effects[0].familia,ingredients:m.ingredientIds,effects:m.effects,createdDay:1};
}
const fixture={itens:{a:{atributos:[{id:'restaurar_saude',intensidade:1},{id:'restaurar_magia',intensidade:2}]},b:{atributos:[{id:'restaurar_saude',intensidade:3},{id:'restaurar_magia',intensidade:1}]},x:{atributos:[{id:'restaurar_saude',intensidade:1},{id:'dano_magia',intensidade:2}]},y:{atributos:[{id:'restaurar_saude',intensidade:2},{id:'dano_magia',intensidade:3}]}}};
const battle=(preparations)=>({playerHp:50,playerMp:10,playerMaxHp:100,playerMaxMp:60,preparations});
const character=preparations=>({hp:50,mp:10,survival:{alive:true},alchemy:{known:{},preparations,failed:0}});
const inspect=(p,source=cur,context='combat')=>inspectDG15([p],p.id,source,context);
const fight=(p,source=cur,b=battle([p]))=>simulateDG15({context:'combat',battle:b,id:p.id,curadoria:source,worldClock});
const explore=(p,source=cur,ch=character([p]))=>simulateDG15({context:'exploration',character:ch,id:p.id,curadoria:source,maximumHp:100,maximumMp:60,worldClock});
test('Real crafted preparations use the existing restoration amounts and exact existing executor',()=>{
 for(const ids of [health,mana]){
  const p=real(ids),b=battle([p]),ch=character([p]);
  assert.equal(inspect(p).ready,true);
  const before=JSON.stringify({b,ch,worldClock});
  const x=fight(p,cur,b),y=explore(p,cur,ch);
  assert.equal(x.applied,true);assert.equal(y.applied,true);
  assert.deepEqual(x.next,applyBattlePreparation(b,p.id).state);
  assert.deepEqual(y.next,applyExplorationPreparation(ch,p.id,100,60).character);
  assert.equal(x.clockPosition,clockPosition(worldClock));assert.equal(y.clockPosition,x.clockPosition);
  assert.equal(x.next.playerHp,ids===health?74:50);
  assert.equal(x.next.playerMp,ids===mana?22:10);
  assert.equal(JSON.stringify({b,ch,worldClock}),before);
  assert.equal(fight(p,cur,x.next).applied,false);
 }
});
test('Both effects execute together; no partial execution for mixed or tampered lots',()=>{
 const p=real(['a','b'],'preparo-dual',fixture),x=fight(p,fixture);
 assert.equal(x.applied,true);assert.equal(x.next.playerHp,74);assert.equal(x.next.playerMp,22);
 assert.equal(x.next.preparations.length,0);
 const mixed=real(['x','y'],'preparo-mixed',fixture);mixed.family='pocao';
 assert.equal(inspect(mixed,fixture).ready,false);
 const b=battle([mixed]),before=JSON.stringify(b);
 assert.equal(fight(mixed,fixture,b).applied,false);
 assert.equal(JSON.stringify(b),before);
 const truncated={...mixed,effects:mixed.effects.filter(e=>e.id==='restaurar_saude')};
 assert.equal(inspect(truncated,fixture).code,'lote_divergente');
});
test('Reject experimental provenance, legacy origins, malformed and duplicated identities',()=>{
 const p=real();
 for(const patch of [{provenance:'qa-dg06-v1'},{provenance:'qa-dg07-fixture'},{classification:{kind:'impuro'}},{impure:true},{potency:null},{duration:null},{knownEffectIds:[]},{known:[]},{id:'preparo-dg06-10'}])
  assert.equal(inspect({...p,...patch}).code,'instancia_experimental');
 assert.equal(inspect({...p,effects:[{id:'restaurar_saude'}]}).code,'legado_sem_origens');
 assert.equal(inspect({...p,ingredients:[...p.ingredients,'third']}).ready,false);
 assert.equal(inspect({...p,effects:[...p.effects,...p.effects]}).ready,false);
 assert.equal(inspect({...p,family:'elixir'}).ready,false);
 assert.equal(inspectDG15([p,copy(p)],p.id,cur,'combat').code,'identidade_duplicada');
 assert.equal(inspectDG15([p],'preparo-missing',cur,'combat').ready,false);
 assert.equal(inspectDG15([p],p.id,cur,'invalid').ready,false);
 for(const field of ['ingrediente','intensidade']){
  const bad=copy(p);bad.effects[0].origens[0][field]=field==='ingrediente'?'unknown':99;
  assert.equal(inspect(bad).ready,false);
 }
});
test('Hidden errors are not exposed; full exploration, dead actor and invalid resource do not spend',()=>{
 const p=real(),full={...character([p]),hp:100,mp:60},dead={...character([p]),survival:{alive:false}};
 for(const x of [explore(p,cur,full),explore(p,cur,dead),fight(p,cur,{...battle([p]),playerHp:0}),fight(p,cur,{...battle([p]),playerHp:NaN}),fight(p,cur,battle([]))]){
  assert.equal(x.applied,false);assert.equal(x.next,undefined);
  assert.deepEqual(publicDG15Receipt(x),{applied:false,message:'Preparo indisponível para uso.'});
 }
 assert.deepEqual(publicDG15Receipt(fight(p)),{applied:true,message:'Peren utilizou um preparado alquímico.'});
});
test('Real transaction, backup JSON, existing storage idempotence and rollback remain authoritative',()=>{
 const raw=newClassicState();raw.hp=50;raw.mp=10;
 const env=stageFromClassic(raw,c),brewed=applyTransaction(env,{type:'brewPair',ingredients:health},c);
 assert.equal(brewed.result.valid,true);
 const p=brewed.result.preparation,save=brewed.next,serialized=JSON.stringify(save);
 const restored=validatePhaserBackup(serialized,c);
 // validatePhaserBackup may return a summary; JSON round trip preserves the real preparation independently.
 assert.ok(restored);
 const round=JSON.parse(serialized);
 assert.deepEqual(round.character.alchemy.preparations,save.character.alchemy.preparations);
 const sim=simulateDG15({context:'exploration',character:round.character,id:p.id,curadoria:cur,maximumHp:maxClassicHp(round.character,c),maximumMp:maxClassicMp(round.character),worldClock:round.worlds.clock});
 assert.equal(sim.applied,true);
 const cmd={type:'usePreparation',id:p.id,context:'exploration'};
 const actual=applyTransaction(round,cmd,c);
 assert.equal(actual.next.character.hp,sim.next.hp);assert.equal(actual.next.character.mp,sim.next.mp);
 assert.deepEqual(actual.next.character.alchemy,sim.next.alchemy);
 assert.equal(applyTransaction(actual.next,cmd,c).applied,false);
 assert.equal(JSON.stringify(round),serialized);
 class Storage{constructor(){this.map=new Map();this.fail=false}getItem(k){return this.map.get(k)??null}setItem(k,v){if(this.fail)throw Error('quota');this.map.set(k,String(v))}}
 const storage=new Storage(),bridge=createProgressBridge(storage,c);
 bridge.restore(serialized);const previous=bridge.read();
 storage.fail=true;assert.throws(()=>bridge.execute(cmd),/quota/);
 assert.deepEqual(bridge.read(),previous);
 storage.fail=false;const committed=bridge.execute(cmd);assert.equal(committed.applied,true);
 const reload=createProgressBridge(storage,c);assert.equal(reload.execute(cmd).applied,false);
});
