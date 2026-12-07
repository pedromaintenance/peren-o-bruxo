import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,writeFileSync,lstatSync,mkdtempSync,rmSync,cpSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
const dist=resolve(process.argv[3]||new URL('../dist/',import.meta.url).pathname);
const mode=process.argv[2]||'verify',manifestName='RELEASE-MANIFEST.json';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function scan(dir,prefix=''){
 const rows=[];
 for(const name of readdirSync(dir).sort()){
  const path=join(dir,name),rel=prefix+name,s=lstatSync(path);
  assert.ok(!s.isSymbolicLink(),'symlink: '+rel);
  if(s.isDirectory())rows.push(...scan(path,rel+'/'));
  else{assert.ok(s.isFile(),'not a regular file: '+rel);if(rel!==manifestName)rows.push({path:rel,bytes:s.size,sha256:hash(readFileSync(path))});}
 }
 return rows.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
function verify(dir,expected){
 const raw=readFileSync(join(dir,manifestName)),m=JSON.parse(raw);
 assert.equal(m.format,1);assert.equal(m.sourceCommit,expected);assert.match(m.sourceCommit,/^[0-9a-f]{40}$/);
 assert.equal(readFileSync(join(dir,'VERSION.txt'),'utf8'),'source_commit='+expected+'\n');
 assert.deepEqual(scan(dir),m.files,'package files or hashes differ');
 for(const p of ['index.html','demo-sw.js','manifest.webmanifest','VERSION.txt','data/itens.json','data/receitas.json','data/magias.json','data/monstros.json','data/cidades.json','data/curadoria_ingredientes.json'])assert.ok(m.files.some(f=>f.path===p),'missing '+p);
 return {sourceCommit:expected,manifestSha256:hash(raw),files:m.files.length,bytes:m.files.reduce((n,f)=>n+f.bytes,0)};
}
const sha=process.env.PEREN_CANDIDATE_SHA;
assert.match(sha||'',/^[0-9a-f]{40}$/);
if(mode==='create'){
 writeFileSync(join(dist,'VERSION.txt'),'source_commit='+sha+'\n');
 writeFileSync(join(dist,manifestName),JSON.stringify({format:1,sourceCommit:sha,files:scan(dist)},null,2)+'\n');
}
assert.ok(['create','verify','selftest'].includes(mode));
const result=verify(dist,sha);
if(mode==='selftest'){
 const tmp=mkdtempSync(join(tmpdir(),'peren-checksum-'));
 try{
  cpSync(dist,tmp,{recursive:true});
  const p=join(tmp,'VERSION.txt'),bytes=readFileSync(p);
  writeFileSync(p,Buffer.concat([bytes,Buffer.from('modified')]));assert.throws(()=>verify(tmp,sha));writeFileSync(p,bytes);
  writeFileSync(join(tmp,'unexpected.txt'),'test');assert.throws(()=>verify(tmp,sha));rmSync(join(tmp,'unexpected.txt'));
  const file=join(tmp,'index.html'),html=readFileSync(file);rmSync(file);assert.throws(()=>verify(tmp,sha));writeFileSync(file,html);
  assert.deepEqual(verify(tmp,sha),result);
 }finally{rmSync(tmp,{recursive:true,force:true});}
}
console.log(JSON.stringify({packageIntegrity:result,negativeChecks:mode==='selftest'?['modified','extra','missing']:[]}));
if(mode==='selftest'){const qa=resolve(import.meta.dirname,'../qa');mkdirSync(qa,{recursive:true});writeFileSync(join(qa,'cycle43-package.json'),JSON.stringify(result,null,2));}
