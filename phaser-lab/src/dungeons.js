
import {rngFor,WIDTH,HEIGHT,TILE} from './world.js';
import {REGIONAL_BESTIARY} from './bestiary.js';
export const DUNGEONS=Object.freeze([
 {regionId:'thargrid',seed:'thargrid-dungeon-v1',name:'Galerias de Thargrid',guardian:'mob-perfurador',material:'mat-fragmento-de-gelo-eterno',materialName:'Fragmento de Gelo Eterno',sample:'mat-quartzo-da-montanha',sampleName:'Quartzo da Montanha',note:'Veios expostos e marcas de extração: data e autoria indeterminadas.'},
 {regionId:'garganta',seed:'garganta-dungeon-v1',name:'Câmaras do Crânio de Golzdov',guardian:'mob-armadura-animada',material:'mat-osso-de-golzdov',materialName:'Osso de Golzdov',sample:'mat-ferro-bruto',sampleName:'Ferro bruto',note:'Estratos ósseos e marcas de escavação. A proveniência do depósito e a cronologia das estruturas exigem estudo.'},
 {regionId:'vandar',seed:'vandar-dungeon-v1',name:'Câmaras soterradas de Vandar',guardian:'mob-gargula',material:'mat-brasa-feerica',materialName:'Brasa Feérica',sample:'mat-madeira-de-vandar',sampleName:'Madeira de Vandar',note:'Madeira trabalhada e alvenaria soterrada: vestígios de ocupação, sem atribuição de autoria ou data.'}
].map(Object.freeze));
export const dungeonForSeed=seed=>DUNGEONS.find(d=>d.seed===seed)||null;
export const dungeonForRegion=id=>DUNGEONS.find(d=>d.regionId===id)||null;
const k=(x,y)=>x+','+y;
export function buildDungeon(d,base){
 const rng=rngFor('dungeon-layout:'+d.seed),int=(a,b)=>a+Math.floor(rng()*(b-a+1)),floor=new Set(),rooms=[];
 const carve=(x,y)=>{if(x>0&&y>0&&x<WIDTH-1&&y<HEIGHT-1)floor.add(k(x,y));};
 for(let i=0;i<4;i++){
  const x=2+i*11,y=int(5,HEIGHT-13),w=int(8,9),h=int(7,10);
  const room={x,y,w,h,cx:x+Math.floor(w/2),cy:y+Math.floor(h/2)};
  rooms.push(room);for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)carve(xx,yy);
  if(i){const prev=rooms[i-1];for(let xx=prev.cx;xx<=room.cx;xx++)for(let off=-1;off<=1;off++)carve(xx,prev.cy+off);
   for(let yy=Math.min(prev.cy,room.cy);yy<=Math.max(prev.cy,room.cy);yy++)for(let off=-1;off<=1;off++)carve(room.cx+off,yy);}
 }
 const entry={x:rooms[0].cx,y:rooms[0].cy},exit={...entry},last=rooms[3],guard=rooms[2],sample=rooms[1];
 const nodes=[{id:'eco-secret-notes',x:sample.x+1,y:sample.y+sample.h-2,itemId:'ger-pergaminho-vazio',name:'Nicho oculto · documentação complementar',kind:'inscription',sprite:'eco-inscription',count:1,secret:true,note:'Nicho com fragmentos e marcas complementares. Seu conteúdo requer comparação; o pergaminho vazio é o suporte recuperável.'},{id:'eco-inscription-site',x:sample.cx,y:sample.y+1,itemId:d.sample,name:'Vestígio: '+d.sampleName,kind:'inscription',sprite:'eco-inscription',count:1,note:d.note},
 {id:'eco-treasure-vault',x:last.cx,y:last.y+1,itemId:d.material,name:'Depósito selado: '+d.materialName,kind:'treasure',sprite:'eco-treasure',count:1,guarded:true,trap:8}];
 const ground=[],blocked=new Set();
 for(let y=0;y<HEIGHT;y++){const row=[];for(let x=0;x<WIDTH;x++){const open=floor.has(k(x,y));row.push(open?(rng()<.5?5:6):0);if(!open)blocked.add(k(x,y));}ground.push(row);}
 const region={...base,id:'subterraneo-'+base.id,name:d.name,subtitle:'Galerias fechadas · vestígio e depósito protegido',kind:'ruins',colors:['#17191f','#34343e','#41414b','#252830','#454148','#66605b','#77716a','#202731'],obstacles:[]};
 return {seed:d.seed,regionId:base.id,region,dungeon:d,rooms,guardianSpawn:{x:guard.cx,y:guard.cy},ground,blocked,obstacles:[],nodes,entry,exit,bridge:entry,width:WIDTH,height:HEIGHT};
}
export function spawnDungeonGuardian(world){
 const t=REGIONAL_BESTIARY[world.dungeon.guardian],p=world.guardianSpawn;
 return [{instanceId:'guardian-0',type:t.id,name:t.name,behavior:'territorial',sight:t.sight,speed:t.speed,spawn:p,x:(p.x+.5)*TILE,y:(p.y+.5)*TILE,state:'patrulha',lastSeen:null,target:null,cooldown:0,patrolIndex:0}];
}
const key=(seed,attempt)=>'battle:'+encodeURIComponent(seed)+'::guardian-'+attempt;
export function dungeonStatus(env,d){
 let attempt=0,won=false;
 while(env.ledger?.[key(d.seed,attempt)]){const r=env.ledger[key(d.seed,attempt)];if(r.type==='victory'&&r.monster===d.guardian){won=true;break;}attempt++;}
 return {won,attempt,instanceId:'guardian-'+attempt,battleKey:key(d.seed,attempt).slice(7),secret:!!env.ledger?.['collect:'+d.seed+'::eco-secret-notes'],surveyed:!!env.ledger?.['collect:'+d.seed+'::eco-inscription-site'],looted:!!env.ledger?.['collect:'+d.seed+'::eco-treasure-vault']};
}
export function dungeonCollection(env,seed,id,world){
 const d=dungeonForSeed(seed);if(!d)return null;
 if(env.worlds.activeSeed!==seed)throw Error('Entre na masmorra antes de recolher achados.');
 const node=world.nodes.find(n=>n.id===id);if(!node)throw Error('Achado subterrâneo inválido.');
 if(node.guarded&&!dungeonStatus(env,d).won)throw Error('O guardião protege o depósito. Derrote-o primeiro.');
 const perception=env.character.alchemy?.field?.timed?.perception;
 if(node.secret&&!(perception?.remaining>0&&perception.power>=2))throw Error('Percepção alquímica de potência 2 necessária para localizar o nicho.');
 const disarmed=Boolean(node.trap&&perception?.remaining>0&&perception.power>=2);
 return {...node,damage:node.trap&&!disarmed?Math.min(node.trap,Math.max(0,env.character.hp-1)):0,disarmed};
}
export function dungeonTraits(traits,world){return world?.dungeon?{...traits,fly:false,swim:false}:traits;}

export const canRevealSecret=field=>field?.timed?.perception?.remaining>0&&field.timed.perception.power>=2;
export function visibleDungeonWorld(world,field){return world?.dungeon&&!canRevealSecret(field)?{...world,nodes:world.nodes.filter(n=>!n.secret)}:world;}
