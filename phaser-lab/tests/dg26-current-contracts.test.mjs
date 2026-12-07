import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCatalogs,createProgressBridge,validatePhaserBackup,PHASER_SCHEMA,PHASER_KEY} from '../src/progress.js';
import {recoverPreviewSave} from '../src/save-recovery.js';
import {clockPosition} from '../src/carcaca-time.js';
import {GUIDE_SECTIONS} from '../src/ui-guide.js';
import {buildExpedition} from '../src/regions.js';
import {TILE} from '../src/world.js';
import {trailOrientation} from '../src/trail-orientation.js';
const data=Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)))]));
const c=buildCatalogs(data);
class Store{
 constructor(entries={}){this.map=new Map(Object.entries(entries));}
 getItem(k){return this.map.get(k)??null;}
 setItem(k,v){this.map.set(k,String(v));}
 removeItem(k){this.map.delete(k);}
}
test('DG26: eight hours of sleep, calendar and recovery preserve the actual preview snapshot',()=>{
 const source=new Store(),bridge=createProgressBridge(source,c);
 const before=bridge.read();
 bridge.execute({type:'endDay'});
 const after=bridge.read(),backup=bridge.export();
 assert.equal(clockPosition(after.worlds.clock)-clockPosition(before.worlds.clock),480);
 assert.equal(after.character.day,before.character.day);
 const raw='[broken',storage=new Store({[PHASER_KEY]:raw,peren_carcaca_save_v1:'CLASSIC',peren_phaser_save_worlds_prealpha_v2:'STABLE'});
 const out=recoverPreviewSave({storage,key:PHASER_KEY,expectedRaw:raw,action:'restore',backupText:backup,downloaded:true,confirmed:true,validate:t=>validatePhaserBackup(t,c)});
 const saved=JSON.parse(storage.getItem(PHASER_KEY));
 assert.equal(saved.schema,PHASER_SCHEMA);assert.equal(saved.revision,after.revision+1);assert.equal(out.revision,saved.revision);
 assert.equal(saved.character.day,after.character.day);assert.deepEqual(saved.worlds.clock,after.worlds.clock);
 assert.equal(storage.getItem('peren_carcaca_save_v1'),'CLASSIC');assert.equal(storage.getItem('peren_phaser_save_worlds_prealpha_v2'),'STABLE');
});
test('DG26: current guide has four sections, including six city instructions and calendar/survival',()=>{
 assert.deepEqual(GUIDE_SECTIONS.map(x=>x.id),['explorar','combate','cidade','seguranca']);
 assert.deepEqual(GUIDE_SECTIONS.map(x=>x.lines.length),[4,4,6,4]);
 assert.ok(GUIDE_SECTIONS.every(s=>s.lines.every(l=>l.length===2&&l.every(Boolean))));
 const city=GUIDE_SECTIONS.find(s=>s.id==='cidade');assert.ok(city.lines.some(l=>l[0]==='Calendário da Carcaça'));assert.ok(city.lines.some(l=>l[0]==='Fome e sono'));
 const src=readFileSync(new URL('../src/ui-guide.js',import.meta.url),'utf8');assert.doesNotMatch(src,/(?:localStorage|sessionStorage|indexedDB)\b|\bfetch\(|sendBeacon|XMLHttpRequest/);
});
test('DG26: expedition wrapper supplies region identity to the real return signs',()=>{
 for(const id of ['murin','thargrid','ironwood','boca-abismo']){
  const w=buildExpedition(id+'-001'),x=(w.exit.x+.5)*TILE,y=(w.exit.y+.5)*TILE;
  const result=trailOrientation(w,x,y);
  assert.equal(w.regionId,id);assert.equal(result.phase,'exit');
  if(id==='murin')assert.match(result.hint,/PORTOMONTE/);else assert.match(result.hint,/retorne ao assentamento/);
  assert.notEqual(trailOrientation(w,x+40,y)?.phase,'exit');
 }
});
