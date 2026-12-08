// C57 — provisional interior plans; all transactions remain in existing screens.
import {TOWN_SITES,TILE_SIZE} from './portomonte-map.js';
export const ROOM_W=14,ROOM_H=12;
const plans={
 sofia:{name:'Ervanário de Sofia',floor:0x76634c,wall:0x424b39,props:[['prateleira',2,2,3,2],['ervas',10,2,2,2],['balcao',5,5,4,1]],station:{x:7,y:6}},
 jonathan:{name:'Taverna de Jonathan',floor:0x75533b,wall:0x513b31,props:[['balcao',4,3,6,1],['mesa',2,6,3,2],['mesa',10,6,2,2]],station:{x:7,y:4}},
 alina:{name:'Loja de Alina',floor:0x675a68,wall:0x3c3547,props:[['reliquias',2,2,3,2],['reliquias',10,2,2,2],['balcao',5,5,4,1]],station:{x:7,y:6}},
 workshop:{name:'Oficinas de Portomonte',floor:0x6d6354,wall:0x464338,props:[['caldeirao',2,3,3,2],['bancada',5,3,4,1],['curtume',10,3,2,2]],station:{x:7,y:4}},
 temple:{name:'Templo de Deméter',floor:0x91846a,wall:0x55594a,props:[['altar',5,2,4,2],['banco',2,5,3,1],['banco',9,5,3,1]],station:{x:7,y:4}}
};
export function roomFor(id){
 const p=plans[id],site=TOWN_SITES.find(s=>s.id===id);
 if(!p||!site)return null;
 return {id,name:p.name,width:ROOM_W,height:ROOM_H,floor:p.floor,wall:p.wall,props:p.props.map(([kind,x,y,w,h])=>({kind,x,y,w,h})),spawn:{x:7,y:9},exit:{x:7,y:10},station:{...p.station},site};
}
export function roomWalkable(room,x,y){
 return Number.isInteger(x)&&Number.isInteger(y)&&x>0&&y>0&&x<room.width-1&&y<room.height-1&&!room.props.some(p=>x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.h);
}
export function roomTarget(room,px,py,radius=43){
 const d=p=>Math.hypot(px-(p.x+.5)*TILE_SIZE,py-(p.y+.5)*TILE_SIZE);
 if(d(room.exit)<=radius)return {id:'room-exit',name:'Sair para a rua',action:'exit-room'};
 if(d(room.station)<=radius)return {...room.site,id:'room-service',name:room.site.name,action:'room-service'};
 return null;
}
export function roomPath(room,start,goal){
 if(!roomWalkable(room,start.x,start.y)||!roomWalkable(room,goal.x,goal.y))return [];
 const key=p=>p.x+','+p.y,queue=[start],seen=new Map([[key(start),null]]);
 for(let i=0;i<queue.length;i++){
  const p=queue[i],k=key(p);
  if(k===key(goal)){const path=[];let at=k;while(at!==null){const [x,y]=at.split(',').map(Number);path.unshift({x,y});at=seen.get(at);}return path;}
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const n={x:p.x+dx,y:p.y+dy},nk=key(n);
   if(roomWalkable(room,n.x,n.y)&&!seen.has(nk)){seen.set(nk,k);queue.push(n);}
  }
 }
 return [];
}
