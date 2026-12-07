import {TILE,rngFor} from './world.js';
export const REFORGED=import.meta.env?.VITE_PEREN_REFORGED==='1';
const grass=['#536b45','#586f48','#60774c','#667a50','#5b7349'];
const dirt=['#b08b5e','#b99a69'];
const water=['#35616b','#386d78','#46808a'];
function px(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function isolate(scene,name,sx,sy){
 if(scene.textures.exists(name))return;
 const src=scene.textures.get('reforged-ninja').getSourceImage();
 const tex=scene.textures.createCanvas(name,32,32),ctx=tex.getContext();
 ctx.imageSmoothingEnabled=false;ctx.drawImage(src,sx,sy,32,32,0,0,32,32);
 const img=ctx.getImageData(0,0,32,32),a=img.data,seen=new Uint8Array(1024),parts=[];
 for(let i=0;i<1024;i++){
  if(seen[i]||!a[i*4+3])continue;
  const q=[i];seen[i]=1;
  for(let j=0;j<q.length;j++){const v=q[j],x=v%32,y=v>>5;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy,n=ny*32+nx;
    if(nx>=0&&nx<32&&ny>=0&&ny<32&&!seen[n]&&a[n*4+3]){seen[n]=1;q.push(n)}
   }
  }parts.push(q);
 }
 const keep=new Set(parts.sort((a,b)=>b.length-a.length)[0]||[]);
 for(let i=0;i<1024;i++)if(!keep.has(i))a[i*4+3]=0;
 ctx.putImageData(img,0,0);tex.refresh();
}
export function installReforgedTrees(scene){isolate(scene,'reforged-tree-round',0,160);isolate(scene,'reforged-tree-pine',128,160)}
export function murinLandscape(scene,world){
 const key='reforged-landscape';
 if(scene.textures.exists(key))scene.textures.remove(key);
 const t=scene.textures.createCanvas(key,world.width*TILE,world.height*TILE),ctx=t.getContext();
 ctx.imageSmoothingEnabled=false;
 const rand=rngFor('visual:C50:'+world.seed);
 const at=(x,y)=>world.ground[y]?.[x];
 const isPath=v=>v===5||v===6;
 const isWater=v=>v===7;
 for(let y=0;y<world.height;y++)for(let x=0;x<world.width;x++){
  const v=at(x,y),sx=x*TILE,sy=y*TILE;
  const path=isPath(v),wet=isWater(v);
  const color=wet?water[1]:path?dirt[v-5]:grass[v]||grass[1];
  px(ctx,sx,sy,32,32,color);
  // All decoration is visual: never alter the canonical blocked set or tiles.
  for(let i=0;i<18;i++){
   const dx=Math.floor(rand()*30),dy=Math.floor(rand()*30),r=rand();
   if(wet){if(i<4)px(ctx,sx+dx,sy+dy,2+Math.floor(rand()*5),1,r>.5?water[2]:water[0]);}
   else if(path){if(i<7)px(ctx,sx+dx,sy+dy,1+(r>.7?2:0),1,r>.5?'#cfb47e':'#96754f');}
   else{
    px(ctx,sx+dx,sy+dy,1+(r>.75?2:0),1,r>.5?'#78905a':'#425b3e');
    if(r>.87){px(ctx,sx+dx,sy+dy-2,1,3,'#8a9b60');px(ctx,sx+dx+1,sy+dy-1,1,2,'#4d6945')}
   }
  }
  // Contiguous banks and path edges only on exposed sides.
  const sides=[[0,-1,0,0,32,3],[0,1,0,29,32,3],[-1,0,0,0,3,32],[1,0,29,0,3,32]];
  for(const [dx,dy,ox,oy,w,h] of sides){
   const n=at(x+dx,y+dy);
   if(wet&&!isWater(n))px(ctx,sx+ox,sy+oy,w,h,'#85a393');
   else if(path&&!isPath(n))px(ctx,sx+ox,sy+oy,w,h,'#927349');
  }
  // Draw planks only over the passable bridge cells, not the river itself.
  if(path&&Math.abs(x-world.bridge.x)<=1&&Math.abs(y-world.bridge.y)<=1){
   px(ctx,sx,sy,32,32,'#76543b');
   for(let j=0;j<4;j++){px(ctx,sx+j*8+1,sy,6,32,j%2?'#a77c4e':'#b48b58');px(ctx,sx+j*8+1,sy,1,32,'#d1aa73')}
   if(!isPath(at(x,y-1)))px(ctx,sx,sy,32,3,'#4a372b');
   if(!isPath(at(x,y+1)))px(ctx,sx,sy+29,32,3,'#4a372b');
  }
 }
 t.refresh();scene.add.image(0,0,key).setOrigin(0).setDepth(-10);
 return key;
}
export function reforgedTree(scene,x,y,variant){
 const key=variant===1?'reforged-tree-pine':'reforged-tree-round';
 scene.add.ellipse(x+4,y-2,43,13,0x243629,.40).setDepth(-2);
 return scene.add.image(x,y,key).setOrigin(.5,.91).setDisplaySize(variant===2?58:50,variant===2?58:50).setDepth(y+6);
}
