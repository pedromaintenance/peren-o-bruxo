import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,createProgressBridge,PHASER_KEY,CLASSIC_KEY} from '../src/progress.js';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
class Store{
 constructor(){this.map=new Map();this.fail=false;this.reads=0;this.intercept=null;}
 getItem(k){if(this.intercept&&k===PHASER_KEY)this.intercept(++this.reads,this);return this.map.get(k)??null;}
 setItem(k,v){if(this.fail)throw Error('QuotaExceededError');this.map.set(k,String(v));}
 removeItem(k){this.map.delete(k);}
}
const step={type:'passTime',minutes:1};
test('DG41: same revision but changed contents blocks execute and restore without overwriting',()=>{
 const store=new Store(),a=createProgressBridge(store,c);a.execute(step);
 const b=createProgressBridge(store,c),original=b.export(),edited=JSON.parse(store.getItem(PHASER_KEY));
 edited.character.gold++;store.setItem(PHASER_KEY,JSON.stringify(edited));const raw=store.getItem(PHASER_KEY);
 assert.throws(()=>b.execute(step),/outra aba/);assert.throws(()=>b.restore(original),/outra aba/);
 assert.equal(store.getItem(PHASER_KEY),raw);assert.equal(b.export(),original);
});
test('DG41: absent save versus externally created revision zero is a conflict',()=>{
 const store=new Store(),a=createProgressBridge(store,c);store.setItem(PHASER_KEY,JSON.stringify(a.read()));
 assert.throws(()=>a.execute(step),/outra aba/);
 const b=createProgressBridge(store,c);store.removeItem(PHASER_KEY);assert.throws(()=>b.execute(step),/outra aba/);
 assert.equal(store.getItem(PHASER_KEY),null);
});
test('DG41: recheck just before write; external change between checks preserved',()=>{
 const store=new Store(),a=createProgressBridge(store,c);a.execute(step);const raw=a.export();
 store.intercept=(n,s)=>{if(n===2)s.map.set(PHASER_KEY,'external change');};
 assert.throws(()=>a.execute(step),/outra aba/);assert.equal(a.export(),raw);assert.equal(store.map.get(PHASER_KEY),'external change');
});
test('DG41: external mutation of state, read and successful result cannot modify committed save',()=>{
 const store=new Store(),b=createProgressBridge(store,c),tx=b.execute(step),before=b.export();
 tx.next.character.gold=999999;tx.next.character.bag['mat-ferro-bruto']=999;
 const state=b.state;state.gold=0;state.bag['mat-ferro-bruto']=999;state.alchemy.preparations.push({id:'fake'});
 const copy=b.read();copy.worlds.clock.minute=0;
 assert.equal(b.export(),before);assert.deepEqual(JSON.parse(store.getItem(PHASER_KEY)),JSON.parse(before));
 b.execute(step);assert.equal(b.state.gold,JSON.parse(before).character.gold);
});
test('DG41: failure leaves exact raw snapshot retryable; other save key never modified',()=>{
 const store=new Store();store.setItem(CLASSIC_KEY,'original classic');const b=createProgressBridge(store,c);b.execute(step);
 const original=store.getItem(PHASER_KEY),before=b.export();store.fail=true;
 assert.throws(()=>b.execute(step),/QuotaExceededError/);assert.equal(b.export(),before);assert.equal(store.getItem(PHASER_KEY),original);
 store.fail=false;b.execute(step);assert.equal(store.getItem(CLASSIC_KEY),'original classic');
 const reopened=createProgressBridge(store,c);assert.equal(reopened.export(),b.export());
});
