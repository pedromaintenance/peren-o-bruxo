import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,createProgressBridge,validatePhaserBackup,PHASER_KEY,CLASSIC_KEY} from '../src/progress.js';
import {recoverPreviewSave} from '../src/save-recovery.js';
import {utf8Bytes,MAX_BACKUP_BYTES,WARN_BACKUP_BYTES,backupBudget,assertBackupText,storagePayload} from '../src/save-budget.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
class Store{constructor(){this.m=new Map();this.fail=false;}getItem(k){return this.m.get(k)??null;}setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.m.set(k,String(v));}}
const step={type:'passTime',minutes:1};
function padded(bytes){
 const b=createProgressBridge(new Store(),c);b.execute(step);const e=b.read();
 e.worlds.dg42SyntheticPadding='';
 e.worlds.dg42SyntheticPadding='x'.repeat(bytes-utf8Bytes(JSON.stringify(e)));
 assert.equal(utf8Bytes(JSON.stringify(e)),bytes);return e;
}
test('DG42: compact JSON preserves every field; bytes are UTF-8, not characters',()=>{
 const b=createProgressBridge(new Store(),c);b.execute(step);
 assert.deepEqual(JSON.parse(b.exportCompact()),JSON.parse(b.export()));
 assert.ok(utf8Bytes(b.exportCompact())<utf8Bytes(b.export()));
 assert.equal(utf8Bytes('ação'),6);
 assert.equal(b.saveBudget.bytes,utf8Bytes(b.exportCompact()));
 assert.deepEqual(validatePhaserBackup(b.exportCompact(),c),b.read());
});
test('DG42: exact boundary and warning thresholds, including non-ASCII',()=>{
 assert.equal(backupBudget(padded(WARN_BACKUP_BYTES-1)).status,'ok');
 assert.equal(backupBudget(padded(WARN_BACKUP_BYTES)).status,'warning');
 const e=padded(MAX_BACKUP_BYTES);assert.equal(utf8Bytes(storagePayload(e)),MAX_BACKUP_BYTES);
 assert.throws(()=>storagePayload(padded(MAX_BACKUP_BYTES+1)),/2 MB/);
 assert.throws(()=>assertBackupText('á'.repeat(1000001)),/2 MB/);
});
test('DG42: write beyond budget leaves previous exact bytes and state; no history deleted',()=>{
 const e=padded(MAX_BACKUP_BYTES),store=new Store(),raw=JSON.stringify(e);store.setItem(PHASER_KEY,raw);
 const b=createProgressBridge(store,c),before=b.exportCompact();assert.equal(b.saveBudget.bytes,MAX_BACKUP_BYTES);
 assert.throws(()=>b.execute(step),/limite de 2 MB/);
 assert.equal(store.getItem(PHASER_KEY),raw);assert.equal(b.exportCompact(),before);
 assert.equal(b.saveBudget.remaining,0);
});
test('DG42: oversized legacy save is readable/exportable, not silently reset; restore older valid backup',()=>{
 const store=new Store(),original=createProgressBridge(new Store(),c).exportCompact();
 const raw=JSON.stringify(padded(MAX_BACKUP_BYTES+1));store.setItem(PHASER_KEY,raw);store.setItem(CLASSIC_KEY,'CANARY');
 const b=createProgressBridge(store,c);assert.equal(b.saveBudget.status,'oversize');
 assert.equal(b.exportCompact(),raw);assert.throws(()=>b.restore(raw),/2 MB/);assert.equal(store.getItem(PHASER_KEY),raw);
 b.restore(original);assert.equal(b.saveBudget.status,'ok');assert.equal(store.getItem(CLASSIC_KEY),'CANARY');
});
test('DG42: import and damaged-save recovery enforce post-normalization budget atomically',()=>{
 const store=new Store(),b=createProgressBridge(store,c);b.execute(step);const before=store.getItem(PHASER_KEY);
 const e=padded(MAX_BACKUP_BYTES);const raw=JSON.stringify(e);
 assert.throws(()=>b.restore(raw),/2 MB/);assert.equal(store.getItem(PHASER_KEY),before);
 const key='peren_phaser_save_m1hf_preview_v1';store.setItem(key,'damaged');
 const oversized='x'.repeat(MAX_BACKUP_BYTES+1);
 const opts={storage:store,key,expectedRaw:'damaged',action:'restore',confirmed:true,downloaded:true,validate:t=>validatePhaserBackup(t,c)};
 assert.throws(()=>recoverPreviewSave({...opts,backupText:oversized}),/2 MB/);assert.equal(store.getItem(key),'damaged');
 recoverPreviewSave({...opts,backupText:before});assert.equal(JSON.parse(store.getItem(key)).revision,JSON.parse(before).revision+1);
});
