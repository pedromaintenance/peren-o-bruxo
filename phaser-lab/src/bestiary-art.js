/** Temporary procedural silhouettes, not approved character illustrations.
 * The 4x7 animation frame contract matches existing monster atlases. */
import {REGIONAL_BESTIARY} from './bestiary.js';
export function installBestiaryArt(scene){
 for(const row of Object.values(REGIONAL_BESTIARY)){
  if(scene.textures.exists(row.id))continue;
  const texture=scene.textures.createCanvas(row.id,256,448),ctx=texture.getContext();
  for(let frame=0;frame<28;frame++){
   const x=frame%4*64,y=Math.floor(frame/4)*64,phase=frame%4,action=Math.floor(frame/4);
   ctx.save();ctx.translate(x+32,y+32);ctx.globalAlpha=action===6?Math.max(.15,1-phase*.27):1;
   ctx.fillStyle='#10182088';ctx.beginPath();ctx.ellipse(0,23,23,5,0,0,Math.PI*2);ctx.fill();
   ctx.translate(action===3?phase*2:0,Math.sin(phase*Math.PI/2)*(action===1?3:1.4));
   const color=action===4&&phase%2===0?'#f39a82':row.color;
   const oval=(a,b,rx,ry,fill=color)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(a,b,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#18202a';ctx.lineWidth=1.5;ctx.stroke()};
   const poly=(points,fill=color)=>{ctx.fillStyle=fill;ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fill();ctx.strokeStyle='#18202a';ctx.stroke()};
   if(row.shape==='winged'){
    poly([[-6,3],[-28,-23+phase*3],[-24,12],[-9,17]]);poly([[5,4],[26,-25+phase*3],[24,12],[9,17]]);
    oval(0,5,12,16);oval(8,-11,10,10);poly([[15,-13],[27,-10],[15,-5]],'#d6ba76');
   }else if(row.shape==='insect'){
    for(const side of [-1,1])for(let i=0;i<3;i++)poly([[side*8,-8+i*9],[side*25,-14+i*12],[side*17,10+i*5],[side*8,9+i*5]]);
    oval(0,3,14,18);oval(0,-15,11,9);poly([[-10,-15],[-25,-26],[-16,-8]]);poly([[10,-15],[25,-26],[16,-8]]);
   }else if(row.shape==='armored'){
    oval(0,-17,9,10);poly([[-18,-7],[18,-7],[12,13],[-12,13]]);
    poly([[-12,12],[-2,12],[-5,25],[-16,25]]);poly([[2,12],[12,12],[16,25],[5,25]]);
    poly([[-18,-7],[-26,15],[-18,17],[-9,1]]);poly([[18,-7],[27,9],[21,14],[9,1]]);
   }else if(row.shape==='plant'){
    poly([[-22,24],[-8,-2],[-16,-23],[-3,-11],[7,-29],[10,-6],[25,-16],[13,7],[22,24]]);
    oval(0,1,12,12);
   }else if(row.shape==='beast'){
    oval(-4,6,21,14);for(const a of [-17,-7,7,16])poly([[a,9],[a+6,9],[a+5,24],[a-3,24]]);
    oval(14,-5,12,12);poly([[6,-12],[10,-25],[16,-15]]);poly([[16,-15],[24,-24],[25,-9]]);
   }else if(row.shape==='spirit'){
    poly([[-16,-8],[-24,25],[-8,15],[0,26],[10,16],[22,24],[15,-8]]);
    oval(0,-8,17,18);
   }else{
    poly([[-21,22],[-13,2],[-22,-4],[-6,-26],[3,-15],[15,-23],[24,-2],[12,5],[23,22]]);
    oval(0,0,17,19);
   }
   ctx.fillStyle='#f8d89a';ctx.fillRect(row.shape==='beast'||row.shape==='winged'?12:-6,-10,4,3);ctx.fillRect(row.shape==='beast'||row.shape==='winged'?20:3,-10,4,3);
   ctx.restore();texture.add(frame,0,x,y,64,64);
  }
  texture.refresh();
 }
}
export function provisionalPortrait(textures,id){
 const texture=textures.get(id);
 if(!REGIONAL_BESTIARY[id]||!texture)return null;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(texture.getSourceImage(),0,0,64,64,0,0,128,128);return canvas.toDataURL();
}
