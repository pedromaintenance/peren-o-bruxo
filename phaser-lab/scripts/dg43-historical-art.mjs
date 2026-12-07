/** DG43 offline historical reproduction. Never touches the runtime art tree. */
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,symlinkSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {PNG} from 'pngjs';
import assert from 'node:assert/strict';
const lab=resolve(import.meta.dirname,'..'),repo=resolve(lab,'..'),out=resolve(process.argv[2]||'/tmp/dg43-art');
const variants=[
 ['A','98e68933088e3f60b5ea01bdece5173d122b11cf','art-m1h','m1h-peren.test.mjs'],
 ['B','507a2f6b091ede7e60d8d9f29164ed54d07a2cd1','art-m1hb','m1hb-peren.test.mjs'],
 ['C','3baa6f7bc14bef5f9b861b6799ef7b132ae207c3','art-m1hc','m1hc-peren.test.mjs'],
 ['D','78b72d8713d6ddb2eabaca610cadac15cab8dec8','art-m1hd','m1hd-peren.test.mjs']
];
const names=['peren-atlas.png','portrait.png','portrait-cast.png','portrait-hurt.png'];
const sha=b=>createHash('sha256').update(b).digest('hex');
const git=(args,cwd=repo)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:10*1024*1024}).trim();
const node=(args,cwd)=>execFileSync(process.execPath,args,{cwd,encoding:'utf8',maxBuffer:10*1024*1024});
const temp=mkdtempSync(join(tmpdir(),'dg43-recovery-')),rows=[];
mkdirSync(out,{recursive:true});
const current=names.map(n=>sha(readFileSync(join(lab,'public/art/characters/peren',n))));
function diff(a,b,atlas){
 assert.equal(a.width/ (atlas?48:1) * a.height/(atlas?64:1),b.width/(atlas?48:1)*b.height/(atlas?64:1));
 let changed=0,alpha=0,body=0,frames=0;
 const index=(p,f,x,y)=>atlas?((Math.floor(f/(p.width/48))*64+y)*p.width+(f%(p.width/48))*48+x)*4:(y*p.width+x)*4;
 for(let f=0;f<(atlas?128:1);f++){
  let n=0;
  for(let y=0;y<(atlas?64:256);y++)for(let x=0;x<(atlas?48:256);x++){
   const i=index(a,f,x,y),j=index(b,f,x,y);
   if(a.data[i+3]!==b.data[j+3])alpha++;
   if([0,1,2,3].some(k=>a.data[i+k]!==b.data[j+k])){changed++;n++;if(atlas&&y>=43)body++;}
  }
  if(n)frames++;
 }
 return {changed,alpha,body,frames};
}
try{
 for(const [stage,commit,variant,test] of variants){
  const work=join(temp,stage),dest=join(out,'M1h-'+stage),hist=join(work,'phaser-lab');
  git(['worktree','add','--detach',work,commit]);
  try{
   assert.equal(git(['rev-parse','HEAD'],work),commit);
   assert.ok(!existsSync(join(hist,'node_modules')));symlinkSync(join(lab,'node_modules'),join(hist,'node_modules'),'dir');
   const sync=node(['scripts/sync-assets.mjs'],hist);
   const testLog=node(['--test','tests/'+test],hist);
   mkdirSync(dest,{recursive:true});writeFileSync(join(dest,'historical-test.tap'),testLog);
   writeFileSync(join(dest,'historical-sync.log'),sync);
   const source=join(hist,'public',variant,'characters/peren'),previous=join(hist,'public',stage==='A'?'art':variants[variants.findIndex(v=>v[0]===stage)-1][2],'characters/peren');
   const files=names.map((n,i)=>{
    const bytes=readFileSync(join(source,n)),before=readFileSync(join(previous,n)),a=PNG.sync.read(before),b=PNG.sync.read(bytes);
    assert.deepEqual([b.width,b.height],n===names[0]?[1536,256]:[256,256]);
    const archived=readFileSync(join(lab,'public',variant,'characters/peren',n)),archiveImage=PNG.sync.read(archived);
    const metrics=diff(a,b,n===names[0]),vsArchive=diff(archiveImage,b,n===names[0]);
    assert.ok(metrics.changed>0,n+' historical candidate unchanged');
    copyFileSync(join(source,n),join(dest,n));
    return {name:n,sha256:sha(bytes),historicalInputSha256:sha(before),archiveSha256:sha(archived),dimensions:[b.width,b.height],metrics,vsArchive};
   });
   copyFileSync(join(source,'report.json'),join(dest,'report.json'));
   const row={stage,commit,variant,test,files,approval:'pending',provenance:'reconstructed from pinned historical source and generator; not a recovered original artifact'};
   rows.push(row);console.log('DG43_ART '+JSON.stringify(row));
  }finally{git(['worktree','remove','--force',work]);}
 }
 assert.deepEqual(names.map(n=>sha(readFileSync(join(lab,'public/art/characters/peren',n)))),current);
 const report={schema:'peren.dg43.art-recovery.v1',reconstructed:rows,originalRuntimeUnchanged:true,approval:'pending'};
 writeFileSync(join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');
}finally{rmSync(temp,{recursive:true,force:true});}
