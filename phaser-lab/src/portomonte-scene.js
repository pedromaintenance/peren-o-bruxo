import Phaser from 'phaser';
import {TILE_SIZE as T,TOWN_WIDTH as W,TOWN_HEIGHT as H,TOWN_SPAWN,TOWN_SITES,townWalkable,townSiteNear,townPath} from './portomonte-map.js';
import {townTarget} from './portomonte-residents.js';
import {CIVIC_BOARD,civicBoardNear} from './portomonte-civic.js';
import {roomWalkable,roomTarget,roomPath} from './portomonte-interiors.js';
const cx=x=>(x+.5)*T;
const roofs={alquimia:0x4e6650,taverna:0x8a4d37,oculto:0x554866,oficina:0x756047,templo:0xb4a06d,portao:0x6c7465};
export class PortomonteScene extends Phaser.Scene{
 constructor(){super({key:'PortomonteScene'});}
 init(data){this.room=data?.room||null;this.life=data?.life||null;this.entry=data?.position||this.room?.spawn||TOWN_SPAWN;this.onSite=data?.onSite;this.onPosition=data?.onPosition;this.onHint=data?.onHint;this.padMove={x:0,y:0};this.path=[];this.lastHint='';this.onDoor=data?.onDoor;this.lastDoor='';this.residents=data?.residents||[];this.talking=false;this.pressed=new Set();}
 create(){
  const g=this.add.graphics();
  if(this.room)this.drawRoom(g);
  else{
  g.fillStyle(0x334338);g.fillRect(0,0,W*T,H*T);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const h=(x*23+y*41+x*y*7)%9;
   const street=x>=13&&x<=18||y>=9&&y<=12||y>=18&&y<=20;
   g.fillStyle(street?[0x8b8068,0x958970,0x81755e][h%3]:[0x48553f,0x414e3a,0x4c5942][h%3]);g.fillRect(x*T,y*T,T,T);
   if(street){g.lineStyle(1,0x554e40,.4);g.lineBetween(x*T,y*T+T-1,x*T+T,y*T+T-1);g.lineBetween(x*T+(h%2?8:23),y*T,x*T+(h%2?8:23),y*T+T);}
   else{g.fillStyle(0x66724b,.7);g.fillRect(x*T+6+h,y*T+13,3,6);}
   if(!townWalkable(x,y)&&(x===0||y===0||x===W-1||y===H-1)){g.fillStyle(0x343c35);g.fillRect(x*T,y*T,T,T);g.lineStyle(2,0x6f7561);g.strokeRect(x*T+1,y*T+1,T-2,T-2);}
  }
  g.fillStyle(0x2b3939);g.fillCircle(cx(16),cx(14),37);g.fillStyle(0x8b927d);g.fillCircle(cx(16),cx(14),32);g.fillStyle(0x527b81);g.fillCircle(cx(16),cx(14),25);g.fillStyle(0xa7c1b6);g.fillRect(cx(16)-3,cx(14)-8,6,16);
  // Pixel-art facades and roofs are drawn from the same footprints used for collision.
  for(const s of TOWN_SITES){
   const x=s.x*T,y=s.y*T,w=s.w*T,h=s.h*T;
   g.fillStyle(0x1b231b,.5);g.fillRect(x+5,y+7,w,h);
   g.fillStyle(0xb0a086);g.fillRect(x,y+8,w,h-8);
   g.fillStyle(roofs[s.kind]);g.fillRect(x,y,w,h-19);
   g.fillStyle(0x161b17,.28);g.fillRect(x,y+(h-19)/2,w,(h-19)/2);
   g.lineStyle(2,0x2c3025,.8);for(let yy=y+6;yy<y+h-19;yy+=9)g.lineBetween(x+2,yy,x+w-2,yy);
   g.fillStyle(0x30281f);g.fillRect(cx(s.door.x)-10,y+h-20,20,20);
   g.fillStyle(0xddc27c);g.fillRect(cx(s.door.x)+5,y+h-10,3,3);
   g.lineStyle(2,0x2d2a22);g.strokeRect(x,y,w,h);
   g.fillStyle(0xd9c08d);g.fillRect(cx(s.door.x)-5,cx(s.door.y)-5,10,10);
   const label=this.add.text(x+w/2,y+12,s.kind==='portao'?'EXPEDIÇÕES':s.kind==='templo'?'DEMÉTER':s.kind.toUpperCase(),{fontFamily:'Georgia',fontSize:'12px',color:'#fff0c8',backgroundColor:'#181c15',padding:{x:5,y:3}}).setOrigin(.5,0);
   label.setDepth(1);
  }
  }
  if(!this.room){
   const x=cx(CIVIC_BOARD.position.x),y=cx(CIVIC_BOARD.position.y);
   const board=this.add.graphics().setDepth(y);board.fillStyle(0x35281c);board.fillRect(x-17,y-27,34,23);board.fillRect(x-13,y-5,4,12);board.fillRect(x+9,y-5,4,12);
   board.fillStyle(0xd5c19a);board.fillRect(x-12,y-22,10,13);board.fillRect(x+2,y-20,10,11);
   this.add.text(x,y-32,'MURAL',{fontFamily:'Georgia',fontSize:'11px',color:'#f1d7a3',backgroundColor:'#20251d',padding:{x:3,y:2}}).setOrigin(.5,1).setDepth(y+1);
  }
  this.npcSprites=(this.life?.residents||(this.room?[]:this.residents)).map(npc=>{
   const key='town-npc:'+npc.id;
   if(!this.textures.exists(key)){
    const texture=this.textures.createCanvas(key,32,48),ctx=texture.getContext();
    const [cloth,skin,hair]=npc.colors;
    ctx.fillStyle='#20231c';ctx.fillRect(9,28,14,12);ctx.fillRect(8,40,6,5);ctx.fillRect(18,40,6,5);
    ctx.fillStyle=cloth;ctx.fillRect(7,20,18,18);ctx.fillRect(4,23,5,13);ctx.fillRect(23,23,5,13);
    ctx.fillStyle='#322c24';ctx.fillRect(7,32,18,3);
    ctx.fillStyle=hair;ctx.fillRect(9,6,14,15);
    ctx.fillStyle=skin;ctx.fillRect(11,11,10,10);ctx.fillRect(4,34,5,4);ctx.fillRect(23,34,5,4);
    ctx.fillStyle='#22221e';ctx.fillRect(12,14,2,2);ctx.fillRect(18,14,2,2);
    ctx.fillStyle='#d9bc7e';ctx.fillRect(15,32,3,3);texture.refresh();
   }
   const x=cx(npc.position.x),y=cx(npc.position.y);
   this.add.ellipse(x,y+5,20,8,0x20251d,.5).setDepth(2);
   const sprite=this.add.image(x,y,key).setOrigin(.5,.87).setDepth(y+1);
   const label=this.add.text(x,y-46,npc.name.split(',')[0].split(' ')[0],{fontFamily:'Georgia',fontSize:'11px',color:'#f1d7a3',backgroundColor:'#20251d',padding:{x:3,y:2}}).setOrigin(.5,1).setDepth(2000);
   this.tweens.add({targets:sprite,y:y-1,duration:900,yoyo:true,repeat:-1});
   return {npc,sprite,label};
  });
  this.player=this.add.sprite(cx(this.entry.x),cx(this.entry.y),'peren',0).setDepth(5).setOrigin(.5,.8);
  this.direction='down';
  // The host captures town keys explicitly; paused exploration must not own input.
  this.pressed.clear();
  this.cameras.main.setBounds(0,0,(this.room?.width||W)*T,(this.room?.height||H)*T).setBackgroundColor(0x18231c);
  this.cameras.main.startFollow(this.player,true,.18,.18);
  this.cameras.main.setZoom(this.room?Math.max(.75,Math.min(1.5,this.scale.width/(this.room.width*T),this.scale.height/(this.room.height*T))):1.25);
  this.input.on('pointerdown',p=>{
   if(!this.scene.isActive()||this.talking)return;
   const world=this.cameras.main.getWorldPoint(p.x,p.y);
   const dest={x:Math.floor(world.x/T),y:Math.floor(world.y/T)};
   if(this.room){const prop=this.room.props.find(s=>dest.x>=s.x&&dest.x<s.x+s.w&&dest.y>=s.y&&dest.y<s.y+s.h);this.path=roomPath(this.room,this.tile(),prop?this.room.station:dest).slice(1);return;}
   const site=TOWN_SITES.find(s=>dest.x>=s.x&&dest.x<s.x+s.w&&dest.y>=s.y&&dest.y<s.y+s.h);
   const npc=(this.life?.residents||this.residents).find(n=>n.position.x===dest.x&&n.position.y===dest.y);
   const goal=npc?.position||site?.door||dest;
   this.path=townPath(this.tile(),goal).slice(1);
  });
  // The same phase/alpha used by the expedition, with warm door lighting at night.
  const w=(this.room?.width||W)*T,h=(this.room?.height||H)*T;
  if(this.life?.alpha){
   this.add.rectangle(w/2,h/2,w,h,0x09152b,this.life.alpha*(this.room ? .55 : 1)).setDepth(3000);
   if(this.life.night&&!this.room){
    const lamps=this.add.graphics().setDepth(3001);
    for(const s of TOWN_SITES){
     if(!this.life.sites[s.id]?.open)continue;
     const x=cx(s.door.x),y=cx(s.door.y);
     lamps.fillStyle(0xe8b56a,.09);lamps.fillCircle(x,y,24);
     lamps.fillStyle(0xe8b56a,.18);lamps.fillCircle(x,y,12);
     lamps.fillStyle(0xffd899,.8);lamps.fillRect(x-2,y-2,4,4);
    }
   }
  }
  this.publish();
 }
 drawRoom(g){
  const room=this.room;
  g.fillStyle(room.wall);g.fillRect(0,0,room.width*T,room.height*T);
  for(let y=1;y<room.height-1;y++)for(let x=1;x<room.width-1;x++){
   g.fillStyle(room.floor,(x+y)%2?.90:1);g.fillRect(x*T,y*T,T,T);g.lineStyle(1,0x27251c,.35);g.strokeRect(x*T,y*T,T,T);
  }
  g.fillStyle(0x504332);g.fillRect(cx(room.exit.x)-13,room.height*T-T,26,T);
  for(const p of room.props){
   const x=p.x*T,y=p.y*T,w=p.w*T,h=p.h*T;
   g.fillStyle(0x322b23,.6);g.fillRect(x+4,y+5,w,h);g.fillStyle(p.kind==='altar'?0xafa78c:p.kind==='caldeirao'?0x454a49:0x60432f);g.fillRect(x+2,y+2,w-4,h-4);
   g.lineStyle(2,0x30291e);g.strokeRect(x+2,y+2,w-4,h-4);
   if(p.kind==='caldeirao'){g.fillStyle(0x242d29);g.fillCircle(x+w/2,y+h/2,21);g.fillStyle(0x8cbd70);g.fillCircle(x+w/2,y+h/2,13);}
   else if(p.kind==='altar'){g.fillStyle(0xd8c48a);g.fillRect(x+w/2-3,y+9,6,24);g.fillRect(x+w/2-12,y+16,24,5);}
   else if(p.kind==='ervas'||p.kind==='reliquias'||p.kind==='prateleira'){for(let i=0;i<4;i++){g.fillStyle(i%2?0xb5ad72:0x668b65);g.fillRect(x+8+i*12,y+9,8,13);}}
   else{g.fillStyle(0xc3a16a,.6);g.fillRect(x+8,y+8,w-16,3);}
   this.add.text(x+w/2,y+h/2,p.kind.toUpperCase(),{fontFamily:'Georgia',fontSize:'11px',color:'#fff0c8',backgroundColor:'#25251e',padding:{x:3,y:2}}).setOrigin(.5).setDepth(2);
  }
  for(const [p,label] of [[room.station,'ATENDIMENTO'],[room.exit,'SAÍDA']]){g.fillStyle(0xd7bf85);g.fillRect(cx(p.x)-5,cx(p.y)-5,10,10);this.add.text(cx(p.x),cx(p.y)+10,label,{fontFamily:'Georgia',fontSize:'10px',color:'#f0d7a0'}).setOrigin(.5,0);}
 }
 tile(){return {x:Math.floor(this.player.x/T),y:Math.floor(this.player.y/T)};}
 canMove(x,y){return [[-7,-7],[7,-7],[-7,7],[7,7]].every(([a,b])=>this.room?roomWalkable(this.room,Math.floor((x+a)/T),Math.floor((y+b)/T)):townWalkable(Math.floor((x+a)/T),Math.floor((y+b)/T)));}
 target(){if(this.room)return roomTarget(this.room,this.player.x,this.player.y);return townTarget(this.life?.residents||this.residents,this.player.x,this.player.y,townSiteNear(this.player.x,this.player.y))||civicBoardNear(this.player.x,this.player.y);}
 publish(){const site=this.target();const id=site?.id||'';if(id!==this.lastHint){this.lastHint=id;this.onHint?.(site);}const door=this.room?null:townSiteNear(this.player.x,this.player.y);const d=door?.id||'';if(d!==this.lastDoor){this.lastDoor=d;this.onDoor?.(door);}this.onPosition?.(this.tile());}
 interact(){if(!this.scene.isActive()||this.talking)return;const site=this.target();if(site){this.path=[];this.onSite?.(site);}}
 update(_time,delta){
  if(!this.player||this.talking)return;
  const k=this.pressed,p=this.padMove;
  let dx=Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('ArrowLeft'))+p.x;
  let dy=Number(k.has('KeyS')||k.has('ArrowDown'))-Number(k.has('KeyW')||k.has('ArrowUp'))+p.y;
  const moving=Math.hypot(dx,dy)>.12;
  const step=Math.min(delta,100)*.125;
  if(moving)this.path=[];
  else if(this.path.length){
   const t=this.path[0],x=cx(t.x)-this.player.x,y=cx(t.y)-this.player.y;
   if(Math.hypot(x,y)<=step){this.player.setPosition(cx(t.x),cx(t.y));this.path.shift();}else{dx=x;dy=y;}
  }
  const len=Math.hypot(dx,dy);
  if(len>.12){
   const x=this.player.x+dx/len*step,y=this.player.y+dy/len*step;
   if(this.canMove(x,this.player.y))this.player.x=x;
   if(this.canMove(this.player.x,y))this.player.y=y;
   this.direction=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';
  }
  const anim='peren-'+this.direction+'-'+(len>.12?'walk':'idle');
  if(this.anims.exists(anim))this.player.play(anim,true);
  this.player.setDepth(this.player.y+2);
  this.publish();
 }
}
