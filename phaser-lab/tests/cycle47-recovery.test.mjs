import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,CLASSIC_KEY} from '../src/progress.js';
import {recoverPreviewSave} from '../src/save-recovery.js';
import {journalViewModel,journalMarkdown} from '../src/ui-journal.js';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const keys=['peren_phaser_save_m1hf_preview_v1',...['peren_phaser_save_worlds_prealpha_v2','peren_phaser_save_m1hf_worlds_prealpha_v2'].flatMap(k=>[k,k+'-calibrated-playtest'])];
const backup=JSON.stringify(stageFromClassic(newClassicState(),c));
function fixture(){
 const m=new Map([...keys.map(k=>[k,'corrupted:'+k]),[CLASSIC_KEY,'classic untouched'],['other','other untouched']]);
 const storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 return {m,storage};
}
for(const key of keys)test('restore/reset only exact save '+key,()=>{
 for(const action of ['restore','reset']){
  const {m,storage}=fixture(),before=new Map(m);
  const result=recoverPreviewSave({storage,key,expectedRaw:m.get(key),action,backupText:backup,confirmed:true,downloaded:true,validate:t=>validatePhaserBackup(t,c)});
  assert.equal(result.action,action);
  if(action==='restore'){const saved=validatePhaserBackup(m.get(key),c);assert.equal(saved.character.gold,180);assert.equal(saved.revision,JSON.parse(backup).revision+1);}
  else assert.equal(m.has(key),false);
  before.delete(key);m.delete(key);assert.deepEqual(m,before);
 }
});
test('recovery refuses unknown keys, missing download/consent, stale bytes and malformed backup',()=>{
 const {m,storage}=fixture(),before=new Map(m),key=keys[2];
 const base={storage,key,expectedRaw:m.get(key),action:'restore',backupText:backup,confirmed:true,downloaded:true,validate:t=>validatePhaserBackup(t,c)};
 for(const changes of [{key:CLASSIC_KEY},{key:'peren_phaser_save_m1hf_preview_fake'},{key:'other'},{expectedRaw:null},{downloaded:false},{confirmed:false},{expectedRaw:'stale'},{backupText:'not JSON'},{backupText:'x'.repeat(2_000_001)}]){
  assert.throws(()=>recoverPreviewSave({...base,...changes}));assert.deepEqual(m,before);
 }
});
test('journal lists actual recorded activities and exports without mutation',()=>{
 let e=stageFromClassic(newClassicState(),c);
 e=applyTransaction(e,{type:'buy',id:'mat-agua-purificada',quantity:1},c).next;
 const before=JSON.stringify(e);
 const trade=journalViewModel(e,c,{category:'trade',query:'compra'});
 assert.ok(trade.entries.some(x=>x.rawType==='buy'));
 assert.equal(journalViewModel(e,c,{category:'trade',query:'not-present-xyz'}).entries.length,0);
 assert.match(journalMarkdown(e,c),/Compra/);assert.equal(JSON.stringify(e),before);
});
