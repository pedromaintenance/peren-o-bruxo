import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {buildCatalogs,newClassicState,stageFromClassic,validatePhaserBackup} from '../src/progress.js';
import {packArchive,unpackArchive,EXPANSION_LIMIT,TRANSPORT_LIMIT} from '../scripts/dg43-portable-archive.mjs';
const read=n=>JSON.parse(readFileSync(new URL('../../data/'+n+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(n=>[n,read(n)])));
const raw=JSON.stringify(stageFromClassic(newClassicState(),c));
test('DG43: archive is byte-exact and interoperates with the existing v2 validator',()=>{
 const original=JSON.stringify(JSON.parse(raw),null,2),archive=packArchive(original);
 assert.equal(unpackArchive(archive),original);
 assert.deepEqual(validatePhaserBackup(unpackArchive(archive),c),validatePhaserBackup(original,c));
});
test('DG43: malformed schema, digest, size and base64 rejected',()=>{
 const archive=JSON.parse(packArchive(raw));
 for(const edit of [a=>a.sha256='0'.repeat(64),a=>a.bytes++,a=>a.bytes--,a=>a.payload+='=',a=>a.schema='fake',a=>a.codec='raw',a=>a.extra=true,a=>a.payload='abc!',a=>a.payload=Buffer.from('not gzip').toString('base64')]){
  const bad={...archive};edit(bad);assert.throws(()=>unpackArchive(JSON.stringify(bad)));
 }
 assert.throws(()=>packArchive('{}'));assert.throws(()=>packArchive('x'.repeat(EXPANSION_LIMIT+1)));
 assert.throws(()=>unpackArchive('x'.repeat(TRANSPORT_LIMIT+1)));
});
test('DG43: expansion is bounded by declared bytes, including compressed bomb and over-limit header',()=>{
 const a=JSON.parse(packArchive(raw));
 a.payload=gzipSync(Buffer.alloc(5000000,65)).toString('base64');
 assert.throws(()=>unpackArchive(JSON.stringify(a)));
 a.bytes=EXPANSION_LIMIT+1;assert.throws(()=>unpackArchive(JSON.stringify(a)),/Limite/);
});
test('DG43: cold archive above 2 MB remains recoverable byte for byte but does not bypass live v2 limit',()=>{
 const big=JSON.parse(raw);big.worlds.qaPadding='á'.repeat(1100000);
 const original=JSON.stringify(big),archive=packArchive(original);
 assert.ok(Buffer.byteLength(original)>2000000);assert.ok(Buffer.byteLength(archive)<2000000);
 assert.equal(unpackArchive(archive),original);
 assert.throws(()=>validatePhaserBackup(unpackArchive(archive),c),/2 MB/);
});
