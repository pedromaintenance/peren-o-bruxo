// C55: provisional town geography, independent of world seed and save.
export const TILE_SIZE=32;
export const TOWN_WIDTH=32,TOWN_HEIGHT=24;
export const TOWN_SPAWN=Object.freeze({x:16,y:19});
export const TOWN_SITES=Object.freeze([
 {id:'sofia',name:'Sofia do Porto Seguro',kind:'alquimia',x:4,y:4,w:7,h:5,door:{x:7,y:9},action:'shop',merchant:'portomonte-sofia-do-porto-seguro'},
 {id:'jonathan',name:'Jonathan, o Taberneiro',kind:'taverna',x:20,y:4,w:8,h:5,door:{x:23,y:9},action:'shop',merchant:'portomonte-jonathan-o-taberneiro'},
 {id:'alina',name:'Alina das Conchas',kind:'oculto',x:4,y:13,w:7,h:5,door:{x:7,y:18},action:'shop',merchant:'portomonte-alina-das-conchas'},
 {id:'workshop',name:'Oficinas de Portomonte',kind:'oficina',x:20,y:13,w:8,h:5,door:{x:23,y:18},action:'craft'},
 {id:'temple',name:'Templo de Deméter',kind:'templo',x:13,y:2,w:6,h:5,door:{x:16,y:7},action:'services'},
 {id:'gate',name:'Portão de expedições',kind:'portao',x:14,y:21,w:5,h:2,door:{x:16,y:20},action:'expedition'}
].map(s=>Object.freeze({...s,door:Object.freeze(s.door)})));
export function townWalkable(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<1||y<1||x>=TOWN_WIDTH-1||y>=TOWN_HEIGHT-1)return false;
 return !TOWN_SITES.some(s=>x>=s.x&&x<s.x+s.w&&y>=s.y&&y<s.y+s.h);
}
export function townSiteNear(px,py,radius=48){
 let best=null,distance=radius;
 for(const s of TOWN_SITES){
  const d=Math.hypot(px-(s.door.x+.5)*TILE_SIZE,py-(s.door.y+.5)*TILE_SIZE);
  if(d<=distance){best=s;distance=d;}
 }
 return best;
}
export function townPath(start,goal){
 if(!townWalkable(start.x,start.y)||!townWalkable(goal.x,goal.y))return [];
 const queue=[start],seen=new Map([[start.x+','+start.y,null]]);
 for(let i=0;i<queue.length;i++){
  const p=queue[i],key=p.x+','+p.y;
  if(p.x===goal.x&&p.y===goal.y){
   const path=[];let k=key;while(k!==null){const [x,y]=k.split(',').map(Number);path.unshift({x,y});k=seen.get(k);}
   return path;
  }
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=p.x+dx,y=p.y+dy,k=x+','+y;
   if(townWalkable(x,y)&&!seen.has(k)){seen.set(k,key);queue.push({x,y});}
  }
 }
 return [];
}
