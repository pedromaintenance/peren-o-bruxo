// DG-05: modelo isolado. Todos os valores abaixo são hipóteses de QA, não balanceamento.
export const PROFILE=Object.freeze({base:10,bag:5,torch:60,lamp:120,container:2});
export const BAG_IDS=Object.freeze(['eq-bolsa-de-coleta-de-couro-curtido','eq-bolsa-de-coleta-de-linho-de-demeter','eq-bolsa-de-coleta-de-linha-de-seda','eq-bolsa-de-coleta-de-fibra-de-aranha-yokai','phb-mochila']);
export const WATER='mat-agua-purificada',OIL='phb-oleo-frasco',TORCH='phb-tocha';
const LAMPS=['phb-lampada','phb-lanterna-coberta','phb-lanterna-furta-fogo'];
const CONTAINERS=['phb-cantil','phb-frasco','phb-garrafa-de-vidro','phb-jarra'];
const TOOLS={minerar:'phb-picareta-de-minerador',pescar:'phb-equipamento-de-pescaria',fabricar:'phb-martelo'};
const copy=x=>JSON.parse(JSON.stringify(x));
const need=(b,m)=>{if(!b)throw Error(m)};
const positive=n=>Number.isSafeInteger(n)&&n>0;
export function newState(stock={}){const s={stock:copy(stock),bag:null,containers:[],light:null,elapsed:0,claims:[],shelter:null};validate(s);return s}
export function load(s){return Object.values(s.stock).reduce((a,b)=>a+b,0)+s.containers.reduce((a,b)=>a+1+b.qty,0)+(s.light?1:0)}
export function capacity(s){return PROFILE.base+(s.bag?PROFILE.bag:0)}
function validate(s){
 need(s&&s.stock&&typeof s.stock==='object'&&!Array.isArray(s.stock),'Estoque inválido');
 for(const [id,n] of Object.entries(s.stock))need(id&&positive(n),'Quantidade inválida');
 need(s.bag===null||BAG_IDS.includes(s.bag),'Bolsa inválida');
 need(Array.isArray(s.containers)&&new Set(s.containers.map(c=>c.key)).size===s.containers.length,'Instâncias inválidas');
 for(const c of s.containers)need(typeof c.key==='string'&&c.key.length>0&&CONTAINERS.includes(c.id)&&Number.isSafeInteger(c.qty)&&c.qty>=0&&c.qty<=PROFILE.container&&((c.qty===0&&c.fluid===null)||(c.qty>0&&c.fluid===WATER)),'Recipiente inválido');
 need(s.light===null||(s.light&&[TORCH,...LAMPS].includes(s.light.id)&&Number.isSafeInteger(s.light.remaining)&&s.light.remaining>=0&&s.light.remaining<=(s.light.id===TORCH?PROFILE.torch:PROFILE.lamp)),'Luz inválida');
 need(Number.isSafeInteger(s.elapsed)&&s.elapsed>=0,'Tempo inválido');
 need(Array.isArray(s.claims)&&s.claims.every(x=>typeof x==='string'&&x.length>0)&&new Set(s.claims).size===s.claims.length,'Claims inválidas');
 need(s.shelter===null||s.shelter==='phb-tenda-para-duas-pessoas','Abrigo inválido');
 if(s.shelter)need(s.stock[s.shelter]>0,'Abrigo sem item');
}
function take(s,id,n=1){need(positive(n)&&(s.stock[id]||0)>=n,'Item indisponível');s.stock[id]-=n;if(!s.stock[id])delete s.stock[id]}
function add(s,id,n=1){need(typeof id==='string'&&id.length&&positive(n),'Entrada inválida');s.stock[id]=(s.stock[id]||0)+n;need(Number.isSafeInteger(s.stock[id]),'Overflow')}
export function step(current,cmd,scenario={}){
 validate(current);const s=copy(current);const before=load(s);
 switch(cmd.type){
 case 'equipBag':need(BAG_IDS.includes(cmd.id)&&s.bag===null,'Bolsa já equipada ou inválida');take(s,cmd.id);s.bag=cmd.id;break;
 case 'unequipBag':need(s.bag!==null,'Sem bolsa');add(s,s.bag);s.bag=null;break;
 case 'openContainer':need(CONTAINERS.includes(cmd.id)&&typeof cmd.key==='string'&&cmd.key&&!s.containers.some(c=>c.key===cmd.key),'Recipiente inválido');take(s,cmd.id);s.containers.push({key:cmd.key,id:cmd.id,fluid:null,qty:0});break;
 case 'fill':{const c=s.containers.find(c=>c.key===cmd.key);need(c&&cmd.fluid===WATER&&positive(cmd.qty)&&c.qty+cmd.qty<=PROFILE.container,'Enchimento inválido');take(s,cmd.fluid,cmd.qty);c.fluid=cmd.fluid;c.qty+=cmd.qty;break;}
 case 'empty':{const c=s.containers.find(c=>c.key===cmd.key);need(c&&positive(cmd.qty)&&c.qty>=cmd.qty,'Esvaziamento inválido');add(s,c.fluid,cmd.qty);c.qty-=cmd.qty;if(!c.qty)c.fluid=null;break;}
 case 'closeContainer':{const ix=s.containers.findIndex(c=>c.key===cmd.key);need(ix>=0&&s.containers[ix].qty===0,'Recipiente não vazio');add(s,s.containers[ix].id);s.containers.splice(ix,1);break;}
 case 'ignite':need(s.light===null&&[TORCH,...LAMPS].includes(cmd.id)&&s.stock['phb-caixa-de-fogo']>0,'Fonte ou ignição indisponível');take(s,cmd.id);if(cmd.id!==TORCH)take(s,OIL);s.light={id:cmd.id,remaining:cmd.id===TORCH?PROFILE.torch:PROFILE.lamp};break;
 case 'extinguish':need(s.light!==null,'Sem fonte');if(s.light.id!==TORCH)add(s,s.light.id);s.light=null;break;
 case 'advance':need(Number.isSafeInteger(cmd.elapsed)&&cmd.elapsed>=0,'Tempo inválido');s.elapsed+=cmd.elapsed;if(s.light)s.light.remaining=Math.max(0,s.light.remaining-cmd.elapsed);break;
 case 'pitchShelter':need(s.stock['phb-tenda-para-duas-pessoas']>0&&scenario.canCamp===true,'Abrigo indisponível');s.shelter='phb-tenda-para-duas-pessoas';break;
 case 'packShelter':s.shelter=null;break;
 case 'work':{const task=scenario.tasks?.find(t=>t.key===cmd.key);need(task&&!s.claims.includes(task.key)&&Object.hasOwn(TOOLS,task.kind)&&s.stock[TOOLS[task.kind]]>0,'Trabalho indisponível');need(!task.dark||s.light?.remaining>0,'Sem luz');need(task.kind!=='fabricar','Fabricação deve usar transação original de crafting');need(typeof task.output==='string'&&scenario.allowedOutputs?.includes(task.output)&&positive(task.qty),'Saída inválida');add(s,task.output,task.qty);s.claims.push(task.key);break;}
 default:throw Error('Comando desconhecido');
 }
 validate(s);need(load(s)<=capacity(s)||((before>capacity(current))&&load(s)<=before&&capacity(s)>=capacity(current)),'Carga excedida');
 return s;
}
export function inspect(s,scenario={}){validate(s);return {load:load(s),capacity:capacity(s),overloaded:load(s)>capacity(s),lit:!scenario.dark||Boolean(s.light?.remaining>0),sheltered:Boolean(s.shelter),elapsed:s.elapsed}}
