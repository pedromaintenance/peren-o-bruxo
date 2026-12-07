/** DG41: read-only audit of historical previews, preserving originals.
 * Normalize frame coordinates in memory, never rearrange archived PNGs.
 */
import {PNG} from 'pngjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const lab=resolve(import.meta.dirname,'..');
const archive=resolve(lab,'..','phaser-demo-m1hf');
const variants=['art','art-m1h','art-m1hb','art-m1hc','art-m1hd'];
const files=['peren-atlas.png','portrait.png','portrait-cast.png','portrait-hurt.png'];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const base='characters/peren/';
const rows=[];
function load(variant,name){
 const path=variant+'/'+base+name,bytes=readFileSync(resolve(lab,'public',path)),image=PNG.sync.read(bytes);
 if(variant!=='art')assert.deepEqual(bytes,readFileSync(resolve(archive,path)),'Archive changed: '+path);
 if(name==='peren-atlas.png'){
  assert.ok([[768,512],[1536,256]].some(([w,h])=>image.width===w&&image.height===h),path+' invalid geometry');
  assert.equal((image.width/48)*(image.height/64),128);
 }else assert.deepEqual([image.width,image.height],[256,256],path);
 return {image,hash:sha(bytes),path};
}
function pixel(image,frame,x,y,atlas){
 if(!atlas)return (y*image.width+x)*4;
 const cols=image.width/48;
 return (((Math.floor(frame/cols)*64+y)*image.width)+(frame%cols)*48+x)*4;
}
function compare(a,b,atlas){
 let changed=0,alpha=0,head=0,body=0,frames=0,opaque=0,outsideFace=0;
 for(let f=0;f<(atlas?128:1);f++){
  let frameChanged=false;
  for(let y=0;y<(atlas?64:256);y++)for(let x=0;x<(atlas?48:256);x++){
   const p=pixel(a,f,x,y,atlas),q=pixel(b,f,x,y,atlas);
   if(a.data[p+3])opaque++;
   const different=[0,1,2,3].some(k=>a.data[p+k]!==b.data[q+k]);
   if(a.data[p+3]!==b.data[q+3])alpha++;
   if(different){
    changed++;frameChanged=true;
    if(atlas){if(y<=42)head++;else body++;}
    else if(x<90||x>170||y<108||y>169)outsideFace++;
   }
  }
  frames+=Number(frameChanged);
 }
 return {changed,alpha,head,body,frames,opaque,outsideFace};
}
for(let i=1;i<variants.length;i++)for(const name of files){
 const a=load(variants[i-1],name),b=load(variants[i],name),atlas=name===files[0];
 const metrics=compare(a.image,b.image,atlas);
 rows.push({from:a.path,to:b.path,fromDimensions:[a.image.width,a.image.height],toDimensions:[b.image.width,b.image.height],fromSha256:a.hash,toSha256:b.hash,metrics,identicalPixels:metrics.changed===0,artApproval:'pending'});
}
const report={schema:'peren.dg41.art-audit.v1',immutableArchives:true,frameOrder:'linear 128 frames of 48x64',comparisons:rows,conclusion:'Geometry alone does not establish artistic approval. Historical thresholds remain unchanged.'};
writeFileSync(process.argv[2]||'/tmp/dg41-art-audit.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
