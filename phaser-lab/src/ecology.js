/** Experimental field ecology: keep original resource IDs and positions. */
import {rngFor,reachableCells,neighbors,WIDTH,HEIGHT} from './world.js';
import {ALCHEMY_NODES} from './alchemy-sources.js';
export const ECOLOGY=Object.freeze({
 murin:[],
 'costa-sul':[['mat-sal-de-mare','Sal de Maré','salt',3,3]],
 caatinga:[['mat-pederneira','Pederneira','stone',2,4]],
 thargrid:[['mat-carvao-de-forja','Carvão de forja','ore',2,3],['mat-minerio-de-prata','Minério de prata','ore',1,2],['mat-quartzo-da-montanha','Quartzo da Montanha','crystal',1,2]],
 ironwood:[['mat-madeira-de-ironwood','Madeira de Ironwood','wood',2,4]],
 garganta:[['mat-ferro-bruto','Ferro bruto','ore',3,5]],
 drakport:[],eldroth:[],
 vandar:[['mat-madeira-de-vandar','Madeira de Vandar','wood',1,3]],
 'boca-abismo':[]
});
const fishRegions=new Set(['costa-sul','drakport','boca-abismo']);
const fauna=new Set(['ing-felsaad-tern-feathers','ing-mudcrab-chitin','ing-charred-skeever-hide','ing-hawk-feathers','ing-ice-wraith-teeth','ing-butterfly-wing','ing-spider-egg','ing-vampire-dust','ing-dwarven-oil']);
export const RESOURCE_METHODS=Object.freeze({
 inscription:{label:'Examinar vestígio',icon:'✎',minutes:20},treasure:{label:'Abrir depósito (armadilha)',icon:'◇',minutes:30},
 herb:{label:'Colher',icon:'❧',minutes:12},mushroom:{label:'Colher',icon:'❧',minutes:12},
 trace:{label:'Recolher vestígio',icon:'◇',minutes:12},catch:{label:'Recolher pescado',icon:'◇',minutes:12},
 fish:{label:'Pescar',icon:'≈',minutes:25},ore:{label:'Extrair',icon:'⛏',minutes:30},
 crystal:{label:'Extrair',icon:'◇',minutes:25},stone:{label:'Recolher',icon:'◇',minutes:15},
 salt:{label:'Recolher sal',icon:'◇',minutes:15},wood:{label:'Recolher madeira',icon:'▰',minutes:20}
});
export const nearWater=(world,x,y)=>neighbors(x,y).some(([a,b])=>world.ground?.[b]?.[a]===7);
export function resourceKind(node,world){
 if(node.id.startsWith('eco-')&&RESOURCE_METHODS[node.kind])return node.kind;
 if(node.itemId==='ing-river-betty')return nearWater(world,node.x,node.y)?'fish':'catch';
 if(node.itemId==='ing-salt-pile')return 'salt';
 if(fauna.has(node.itemId))return 'trace';
 return node.sprite==='mushroom'?'mushroom':'herb';
}
export function resourceAction(node,world){return RESOURCE_METHODS[resourceKind(node,world)];}
export function ecologySummary(regionId){
 const rows=(ECOLOGY[regionId]||[]).map(x=>x[1]);
 if(fishRegions.has(regionId))rows.push('Pesca de margem');
 return rows.join(' · ')||'Flora e vestígios locais';
}
export function addEcology(world){
 const rand=rngFor('ecology-v1:'+world.seed),extra=[];
 const near=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
 const candidates=[...reachableCells(world)].map(k=>{const [x,y]=k.split(',').map(Number);return{x,y}})
 .filter(q=>q.x>=4&&q.x<WIDTH-4&&q.y>=3&&q.y<HEIGHT-3&&
   near(q,world.entry)>5&&near(q,world.exit)>5&&!world.nodes.some(n=>near(q,n)<3));
 function place([id,name,kind,count,sites],bank=false){
  const pool=candidates.filter(q=>!extra.some(n=>near(q,n)<3)&&(!bank||nearWater(world,q.x,q.y))&&(!world.pathY||Math.abs(q.y-world.pathY[q.x])>1));
  for(let i=0;i<sites&&pool.length;i++){
   const q=pool.splice(Math.floor(rand()*pool.length),1)[0];
   if(extra.some(n=>near(q,n)<3)){i--;continue;}
   extra.push({id:'eco-'+kind+'-'+q.x+'-'+q.y,x:q.x,y:q.y,itemId:id,name,sprite:'eco-'+kind,kind,count});
  }
 }
 for(const spec of ECOLOGY[world.regionId]||[])place(spec,spec[2]==='salt');
 if(fishRegions.has(world.regionId))place(['ing-river-betty','Betta do Rio','fish',1,4],true);
 return {...world,nodes:[...world.nodes,...extra]};
}
export const ROUTE_RENEW_MINUTES=1440;
export function routeRenewRemaining(route,now){return route?Math.max(0,ROUTE_RENEW_MINUTES-Math.max(0,now-route.createdAt)):0;}

/** Append-only, separate seed stream: old nodes, obstacle coordinates and claims stay stable. */
export function addAlchemyEcology(world){
 const rand=rngFor('alchemy-ecology-v1:'+world.seed),extra=[],rows=ALCHEMY_NODES[world.regionId]||[];
 const near=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
 const candidates=[...reachableCells(world)].map(k=>{const [x,y]=k.split(',').map(Number);return{x,y};}).filter(q=>q.x>=4&&q.x<WIDTH-4&&q.y>=3&&q.y<HEIGHT-3&&near(q,world.entry)>5&&near(q,world.exit)>5&&!world.nodes.some(n=>near(q,n)<2));
 // Banks are allocated first to avoid competing with unrestricted plants.
 for(const [id,name,kind,count,sites,rarity] of [...rows].sort((a,b)=>Number(b[2]==='fish')-Number(a[2]==='fish'))){
  for(let i=0;i<sites;i++){
   const pool=candidates.filter(q=>!extra.some(n=>near(q,n)<2)&&(kind!=='fish'||nearWater(world,q.x,q.y)));
   if(!pool.length)break;
   const q=pool[Math.floor(rand()*pool.length)];
   extra.push({id:'eco-alchemy-v1-'+id+'-'+q.x+'-'+q.y,x:q.x,y:q.y,itemId:id,name,sprite:['herb','mushroom'].includes(kind)?kind:'eco-'+kind,kind,count,rarity});
  }
 }
 return {...world,nodes:[...world.nodes,...extra]};
}
