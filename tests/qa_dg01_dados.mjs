import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
const base=process.env.DG01_BASE || 'aee5d3ba1e8ffc5720840eb90c3ffbaabaa252de';
const read=p=>readFileSync(p,'utf8');
const previous=p=>execFileSync('git',['show',base+':'+p],{encoding:'utf8',maxBuffer:20*1024*1024});
const major='mat-cristal-de-alma-maior';
const paths=['data','phaser-demo/data','phaser-demo-m1hf/data'];
const lab=read('laboratorio-itens/app.js').split('\n').find(l=>l.startsWith('function getIssues(r)'));
assert.ok(lab,'Função real do Laboratório localizada');
for(const dir of paths){
 const ip=dir+'/itens.json',rp=dir+'/receitas.json';
 const items=JSON.parse(read(ip)),old=JSON.parse(previous(rp)),now=JSON.parse(read(rp));
 assert.equal(read(ip),previous(ip),'Catálogo de itens intacto');
 assert.equal(items.length,2785);
 const DB={byId:new Map(items.map(i=>[i.id,i]))};
 const ctx=vm.createContext({DB});vm.runInContext(lab,ctx);
 const issues=ctx.getIssues;
 assert.equal(old.length,2316);assert.equal(now.length,2316);
 assert.equal(new Set(now.map(r=>r.id)).size,2316);
 let changed=0,removed=0,enc=0,positive=0;
 for(let i=0;i<old.length;i++){
   const a=old[i],b=now[i];let expected=structuredClone(a);
   expected.ingredientes=expected.ingredientes.filter(x=>{
     const zero=a.estacao==='encantamento'&&x.item===major&&x.quantidade===0;
     if(zero)removed++;return !zero;
   });
   assert.deepEqual(b,expected,a.id+' possui mudança não autorizada');
   if(JSON.stringify(a)!==JSON.stringify(b))changed++;
   if(b.estacao==='encantamento'){
     enc++;
     if(b.ingredientes.some(x=>x.item===major&&x.quantidade===1))positive++;
   }
   assert.ok(b.ingredientes.every(x=>Number.isFinite(x.quantidade)&&x.quantidade>0));
   assert.equal(issues(b).length,0,b.id);
 }
 assert.equal(changed,102);assert.equal(removed,102);assert.equal(enc,113);assert.equal(positive,11);
 assert.equal(old.filter(r=>issues(r).length).length,102);
 assert.equal(now.filter(r=>issues(r).length).length,0);
 console.log(dir,JSON.stringify({receitas:now.length,encantamento:enc,corrigidas:changed,cristalMaiorPositivo:positive,diagnosticosAntes:102,diagnosticosDepois:0}));
}
assert.equal(read('prealfa/data/receitas.json'),previous('prealfa/data/receitas.json'),'Snapshot de publicação intacto');
assert.equal(read('prealfa/VERSION.txt'),previous('prealfa/VERSION.txt'));
assert.equal(read('game.js'),previous('game.js'));
assert.equal(read('laboratorio-itens/app.js'),previous('laboratorio-itens/app.js'));
console.log('DG-01: equivalência de dados e diagnóstico original do Laboratório OK');
