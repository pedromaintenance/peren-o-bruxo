/** DG-11: circulação material isolada. Preços e rotas são fixtures de QA. */
const cp=x=>JSON.parse(JSON.stringify(x));
const need=(b,m)=>{if(!b)throw Error(m)};
const key=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const pos=x=>nat(x)&&x>0;
const own=(x,k)=>Object.hasOwn(x,k);
function add(b,id,delta){const n=(b[id]||0)+delta;need(nat(n),'Estoque insuficiente ou excedido');if(n)b[id]=n;else delete b[id]}
function validate(s){
 need(s&&nat(s.clock)&&nat(s.burned)&&s.ledger&&Array.isArray(s.accounts)&&Array.isArray(s.shipments)&&Array.isArray(s.events),'Estado inválido');
 need(new Set(s.accounts.map(a=>a.id)).size===s.accounts.length,'Contas duplicadas');
 for(const a of s.accounts){
  need(key(a.id)&&key(a.region)&&nat(a.gold)&&a.stock&&a.reserve&&a.demand,'Conta inválida');
  for(const map of [a.stock,a.reserve,a.demand])for(const [id,q] of Object.entries(map))need(key(id)&&nat(q),'Quantidade inválida');
  for(const [id,q] of Object.entries(a.reserve))need(q<=(a.stock[id]||0),'Reserva excedida');
 }
 need(new Set(s.shipments.map(x=>x.id)).size===s.shipments.length,'Remessas duplicadas');
 for(const x of s.shipments)need(key(x.id)&&key(x.item)&&pos(x.quantity)&&nat(x.arrival)&&['transit','delivered'].includes(x.status)&&s.accounts.some(a=>a.id===x.to),'Remessa inválida');
}
export function newState(accounts){const s=cp({clock:0,burned:0,accounts,shipments:[],events:[],ledger:{}});validate(s);return s}
export function materialTotal(s,id){validate(s);return s.accounts.reduce((n,a)=>n+(a.stock[id]||0),0)+s.shipments.filter(x=>x.status==='transit'&&x.item===id).reduce((n,x)=>n+x.quantity,0)}
export function moneyTotal(s){validate(s);return s.accounts.reduce((n,a)=>n+a.gold,0)+s.burned}
export function estimateMargin({inputs,revenue,labor=0,transport=0,fees=0}){
 need([inputs,revenue,labor,transport,fees].every(nat),'Custos inválidos');
 const total=inputs+labor+transport+fees;need(nat(total),'Custo excedido');
 return {gross:revenue-inputs,net:revenue-total,total};
}
export function execute(s,cmd,env){
 validate(s);need(env?.schema==='peren.dg11.QA_ONLY','Ambiente experimental requerido');
 need(key(cmd?.txId)&&['trade','dispatch','deliver','advance','produce'].includes(cmd.type),'Comando inválido');
 const signature=JSON.stringify([cmd.type,cmd.from??null,cmd.to??null,cmd.item??null,cmd.quantity??null,cmd.route??null,cmd.shipment??null,cmd.minutes??null,cmd.recipe??null]);
 const lk='tx:'+cmd.txId;
 if(own(s.ledger,lk)){const old=s.ledger[lk];need(old.signature===signature,'Colisão de transação');return {next:s,applied:false,receipt:cp(old.receipt)}}
 const n=cp(s),account=id=>n.accounts.find(a=>a.id===id);
 let receipt={type:cmd.type};
 if(cmd.type==='advance'){
  need(nat(cmd.minutes)&&nat(n.clock+cmd.minutes),'Tempo inválido');n.clock+=cmd.minutes;
 }else if(cmd.type==='deliver'){
  const shipment=n.shipments.find(x=>x.id===cmd.shipment);need(shipment?.status==='transit'&&n.clock>=shipment.arrival,'Entrega indisponível');
  add(account(shipment.to).stock,shipment.item,shipment.quantity);shipment.status='delivered';receipt.shipment=shipment.id;
 }else if(cmd.type==='produce'){
  const a=account(cmd.from),recipe=env.recipes?.find(x=>x.id===cmd.recipe);
  need(a&&recipe?.provenance==='qa-dg11-fixture'&&recipe.region===a.region&&recipe.authorized===true&&recipe.inputs.length>0&&pos(recipe.output.quantity)&&key(recipe.output.item)&&nat(recipe.minutes),'Produção sem contrato');
  for(const i of recipe.inputs){need(key(i.item)&&pos(i.quantity)&&(a.stock[i.item]||0)-(a.reserve[i.item]||0)>=i.quantity,'Insumo indisponível ou reservado');add(a.stock,i.item,-i.quantity)}
  add(a.stock,recipe.output.item,recipe.output.quantity);need(nat(n.clock+recipe.minutes),'Tempo excedido');n.clock+=recipe.minutes;receipt.recipe=recipe.id;
 }else{
  const from=account(cmd.from),to=account(cmd.to);
  need(from&&to&&from!==to&&key(cmd.item)&&pos(cmd.quantity),'Contas ou quantidade inválidas');
  need((from.stock[cmd.item]||0)-(from.reserve[cmd.item]||0)>=cmd.quantity,'Estoque livre insuficiente');
  if(cmd.type==='trade'){
   need(from.region===to.region,'Negociação requer presença na mesma região');
   const offer=env.offers?.find(x=>x.from===from.id&&x.to===to.id&&x.item===cmd.item);
   need(offer?.authorized===true&&pos(offer.price),'Oferta não autorizada');
   const cost=offer.price*cmd.quantity;
   need(nat(cost)&&to.gold>=cost&&nat(from.gold+cost),'Caixa insuficiente ou excedido');
   need((to.demand[cmd.item]||0)>=cmd.quantity,'Demanda insuficiente');
   add(from.stock,cmd.item,-cmd.quantity);add(to.stock,cmd.item,cmd.quantity);add(to.demand,cmd.item,-cmd.quantity);
   from.gold+=cost;to.gold-=cost;receipt={type:'trade',item:cmd.item,quantity:cmd.quantity,gold:cost};
  }else{
   const route=env.routes?.find(x=>x.id===cmd.route);
   need(route?.authorized===true&&route.from===from.region&&route.to===to.region&&from.region!==to.region&&pos(route.minutes)&&pos(route.capacity)&&nat(route.fee),'Rota indisponível');
   const inTransit=n.shipments.filter(x=>x.status==='transit'&&x.route===route.id).reduce((v,x)=>v+x.quantity,0);
   need(inTransit+cmd.quantity<=route.capacity,'Capacidade logística excedida');
   need(from.gold>=route.fee&&nat(n.burned+route.fee)&&nat(n.clock+route.minutes),'Custo ou tempo indisponível');
   const id='ship-'+cmd.txId;need(key(id)&&!n.shipments.some(x=>x.id===id),'Remessa duplicada');
   add(from.stock,cmd.item,-cmd.quantity);from.gold-=route.fee;n.burned+=route.fee;
   n.shipments.push({id,route:route.id,item:cmd.item,quantity:cmd.quantity,to:to.id,arrival:n.clock+route.minutes,status:'transit'});
   receipt={type:'dispatch',shipment:id,fee:route.fee};
  }
 }
 n.events.push(cp(receipt));n.ledger[lk]={signature,receipt:cp(receipt)};validate(n);return {next:n,applied:true,receipt};
}
