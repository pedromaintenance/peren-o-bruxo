import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,createProgressBridge,newClassicState,stageFromClassic,CLASSIC_KEY,validatePhaserBackup} from '../src/progress.js';
import {recoverPreviewSave} from '../src/save-recovery.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const key='peren_phaser_save_reforged_v1',old='peren_phaser_save_m1hf_worlds_prealpha_v2';
const raw=JSON.stringify(stageFromClassic(newClassicState(),c));
function fixture(){const m=new Map([[key,raw],[CLASSIC_KEY,'classic'],[old,'old']]);return {m,storage:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};}
test('C60 rejects same-revision external replacement for transactions and restores',()=>{
 const {m,storage}=fixture(),b=createProgressBridge(storage,c,{reforged:true}),other=JSON.parse(raw);other.character.gold++;
 m.set(key,JSON.stringify(other));const replaced=m.get(key),before=b.export();
 assert.throws(()=>b.execute({type:'passTime',minutes:30}),/outra aba/);
 assert.throws(()=>b.restore(raw),/outra aba/);assert.equal(m.get(key),replaced);assert.equal(b.export(),before);
});
test('C60 rejects external removal at revision zero, including originally loaded save',()=>{
 const {m,storage}=fixture(),b=createProgressBridge(storage,c,{reforged:true});
 m.delete(key);assert.throws(()=>b.execute({type:'passTime',minutes:30}),/outra aba/);assert.equal(m.has(key),false);
});
test('C60 repeated writes and restore remain valid with untouched other editions',()=>{
 const {m,storage}=fixture(),b=createProgressBridge(storage,c,{reforged:true});
 b.execute({type:'passTime',minutes:30});b.execute({type:'passTime',minutes:30});b.restore(raw);
 assert.equal(b.clock.minute,480);assert.deepEqual(createProgressBridge(storage,c,{reforged:true}).read(),b.read());
 assert.equal(m.get(CLASSIC_KEY),'classic');assert.equal(m.get(old),'old');
});
test('C60 explicit Reforged recovery is isolated in both difficulty modes',()=>{
 for(const k of [key,key+'-calibrated-playtest']){
  const {m,storage}=fixture();m.set(k,'corrupt');const before=new Map(m);
  recoverPreviewSave({storage,key:k,expectedRaw:'corrupt',action:'restore',backupText:raw,confirmed:true,downloaded:true,validate:t=>validatePhaserBackup(t,c)});
  assert.equal(validatePhaserBackup(m.get(k),c).character.gold,180);
  m.delete(k);before.delete(k);assert.deepEqual(m,before);
 }
});
