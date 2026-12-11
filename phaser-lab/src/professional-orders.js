
/** Professional commissions extend the existing merchant/city relationships.
 * Experimental contracts, not new canonical NPC affiliations or quests. */
import {clockPosition} from './carcaca-time.js';
import {REGIONS,regionFromSeed,buildExpedition} from './regions.js';
import {dungeonForSeed} from './dungeons.js';
import {researchStatus} from './research.js';
import {normalizeRelations} from './relations.js';
import {politicalSnapshot,normalizePolitics,factionName} from './factions.js';
import {bagGear} from './equipment-condition.js';
import {mixIntensity} from './alchemy.js';
import {preparationBase,ingredientValue} from './alchemy-economy.js';
const DAY=1440,WINDOW=7*DAY,DEADLINE=3*DAY;
const level=n=>Math.min(100,1+Math.floor(Math.sqrt(Math.max(0,Number(n)||0)*4)));
const bounded=(n,min,max)=>Math.max(min,Math.min(max,n));
const RESEARCH={ironwood:'thargrid',garganta:'garganta',eldroth:'vandar'};
// One bounded weekly order per trade/city, based on existing recipes and NPCs.
export const ARTISAN_ORDERS=Object.freeze({
 cook:{city:'portomonte',recipe:'rec-pao-de-mel-da-foz',profile:'provisoes',batches:2,gear:false},
 leather:{city:'portomonte',recipe:'rec-bolsa-de-coleta-de-couro-curtido',profile:'provisoes',batches:3,gear:false},
 jewel:{city:'thargrid',recipe:'rec-anel-de-ferrugem',profile:'oculto',batches:2,gear:true},
 scribe:{city:'garganta',recipe:'rec-grimorio-amizade',profile:'oculto',batches:2,gear:false}
});
const KIND=['craft','repair','upgrade','alchemy','gather','research',...Object.keys(ARTISAN_ORDERS)];
function batchSpec(kind,c){const p=ARTISAN_ORDERS[kind],r=p&&c.receitasById[p.recipe];return r?{...p,rec:r,itemId:r.resultado,quantity:r.quantidade*p.batches}:null;}
function batchState(a,c){const p=batchSpec(a.kind,c);return p&&!p.gear?{batchItem:p.itemId,batchUnits:Number.isSafeInteger(a.batchUnits)?bounded(a.batchUnits,0,p.quantity):0}:{};}
// Credits are consumed first on any removal, so buying back a sold item cannot
// restore its production provenance. Deliberately conservative for fungible goods.
export function consumeProfessionalUnits(s,id,n){
 const a=s.professional?.active;
 if(a?.batchItem===id&&n>0)a.batchUnits=Math.max(0,(a.batchUnits||0)-n);
}
const idFor=(city,kind,window)=>city+':'+kind+':'+window;
const closedKey=id=>'commission:closed:'+id;
const acceptedKey=id=>'commission:accepted:'+id;
export function normalizeProfessional(raw,c){
 const a=raw?.active;
 if(!a||!c.cidadesById[a.city]||!KIND.includes(a.kind)||!Number.isSafeInteger(a.started)||a.started<0||a.id!==idFor(a.city,a.kind,Math.floor(a.started/WINDOW))||!c.cidadesById[a.city].mercadores.some(m=>m.id===a.merchantId)||!Number.isSafeInteger(a.revision)||a.revision<0)return {active:null};
 return {active:{id:a.id,city:a.city,kind:a.kind,merchantId:a.merchantId,started:a.started,revision:a.revision,quality:a.quality===1?1:0,sponsor:typeof a.sponsor==='string'?a.sponsor:null,produced:[...new Set((Array.isArray(a.produced)?a.produced:[]).filter(x=>typeof x==='string'&&/^gear-[0-9]+$/.test(x)))].slice(0,400),collected:Number.isSafeInteger(a.collected)?bounded(a.collected,0,2):0,...batchState(a,c)}};
}
function templates(c,cityId,quality=0){
 const city=c.cidadesById[cityId];if(!city)return [];
 const out=[],merchant=profile=>city.mercadores.find(m=>m.perfil===profile);
 for(const kind of Object.keys(ARTISAN_ORDERS)){
  const p=batchSpec(kind,c);if(!p||p.city!==cityId||!city.estacoes.includes(p.rec.estacao))continue;
  const buyer=merchant(p.profile),item=c.itensById[p.itemId];if(!buyer||!item)continue;
  const materials=p.rec.ingredientes.reduce((n,i)=>n+ingredientValue(c.itensById[i.item])*i.quantidade,0)*p.batches;
  out.push({kind,merchant:buyer,label:'Encomenda: '+item.nome,itemId:p.itemId,recipeId:p.rec.id,quantity:p.quantity,batches:p.batches,gear:p.gear,quality:0,skill:p.rec.pericia,required:p.rec.nivel,minutes:20,base:Math.ceil(materials*1.4)+80,detail:'Fabricar '+p.batches+' lote(s) após aceite e entregar '+p.quantity+' unidade(s). Remuneração semanal inclui materiais e trabalho.'});
 }
 const forge=merchant('forja'),alchemist=merchant('alquimia'),occult=merchant('oculto');
 const itemId='eq-adaga-de-ferrugem',iron='mat-ferro-bruto',item=c.itensById[itemId];
 if(forge&&city.estacoes.includes('forja')&&item&&c.receitasById['rec-adaga-de-ferrugem']){
  out.push({kind:'craft',merchant:forge,label:'Fabricar Adaga de Ferrugem',itemId,quality,skill:'forja',required:12+quality*20,minutes:15,base:Math.ceil(item.valor*1.15)+quality*12,detail:'Produzir exemplar após o aceite; condição 100%, qualidade mínima '+quality+'. Entregar exemplar não equipado.'});
  out.push({kind:'repair',merchant:forge,label:'Reparar adaga do cliente',itemId,skill:'forja',required:10,minutes:60,materials:{[iron]:1},base:Math.ceil(c.itensById[iron].valor*1.5)+32,detail:'Peça do cliente: condição 55% → 100%. Consome 1 ferro bruto; não entra na mochila.'});
  out.push({kind:'upgrade',merchant:forge,label:'Aprimorar adaga do cliente',itemId,skill:'forja',required:10,minutes:90,materials:{[iron]:1},base:Math.ceil(c.itensById[iron].valor*1.5)+40,detail:'Peça íntegra do cliente: +0 → +1. Consome 1 ferro bruto; não entra na mochila.'});
 }
 if(alchemist&&city.estacoes.includes('alquimia'))out.push({kind:'alchemy',merchant:alchemist,label:'Preparar Restaurar Saúde',effect:'restaurar_saude',power:4,skill:'alquimia',required:1,minutes:15,detail:'Preparado novo, não impuro, com Restaurar Saúde de intensidade >=4; entregue um frasco. Efeitos adicionais permitidos.'});
 const region=REGIONS.find(x=>x.city===cityId),gatherer=merchant('mineracao')||alchemist||forge||occult;
 const resource=region?.resources.find(x=>c.itensById[x.id]?.raridade==='comum');
 if(resource&&gatherer)out.push({kind:'gather',merchant:gatherer,label:'Expedição de coleta: '+c.itensById[resource.id].nome,itemId:resource.id,region:region.id,quantity:2,minutes:15,base:Math.ceil(ingredientValue(c.itensById[resource.id])*2*1.25)+6,detail:'Recolher 2 unidades na região indicada após aceite e entregar 2 da mochila.'});
 if(occult&&city.estacoes.includes('escrita')&&RESEARCH[cityId])out.push({kind:'research',merchant:occult,label:'Pesquisa encomendada: '+RESEARCH[cityId],site:RESEARCH[cityId],minutes:15,base:18,detail:'Concluir relatório arqueológico após aceite. 18 moedas adicionais; pagamento normal de 60 permanece separado.'});
 return out;
}
export function professionalOffers(env,c){
 const s=env.character,now=clockPosition(env.worlds.clock),window=Math.floor(now/WINDOW),a=s.professional?.active;
 const q=level(s.skills.forja)>=32?1:0;
 const sponsors=politicalSnapshot(env).actors.filter(f=>f.supply&&f.cities.includes(s.city)).map(f=>({id:f.id,name:f.name}));
 return templates(c,s.city,q).filter(t=>t.kind!=='research'||!researchStatus(env,t.site)?.reported).map(t=>{
  const id=idFor(s.city,t.kind,window);
  const reason=env.worlds.clock.dimension!=='carcaca'?'Disponível apenas na Carcaça.':!s.survival.alive||s.hp<=0?'Peren não pode agir.':a?'Já existe contrato ativo.':env.ledger[acceptedKey(id)]||env.ledger[closedKey(id)]?'Oferta utilizada nesta semana.':t.skill&&level(s.skills[t.skill])<t.required?'Requer '+t.skill+' nível '+t.required+'.':'';
  return {...t,id,city:s.city,deadline:now+DEADLINE,sponsors,allowed:!reason,reason};
 });
}
export function acceptProfessional(env,c,command){
 const q=professionalOffers(env,c).find(x=>x.id===command.id);if(!q?.allowed)throw Error(q?.reason||'Encomenda indisponível.');
 if(command.sponsor&&!q.sponsors.some(f=>f.id===command.sponsor))throw Error('Patrocinador indisponível.');
 const a={id:q.id,city:q.city,kind:q.kind,merchantId:q.merchant.id,started:clockPosition(env.worlds.clock),revision:env.revision,quality:q.quality||0,sponsor:command.sponsor||null,produced:[],collected:0,...batchState(q,c)};
 env.character.professional={active:a};env.ledger[acceptedKey(a.id)]={type:'acceptProfessional',id:a.id};
 return a;
}
export function professionalStatus(env,c){
 const s=env.character,a=s.professional?.active;if(!a)return null;
 const t=templates(c,a.city,a.quality).find(x=>x.kind===a.kind&&x.merchant.id===a.merchantId);if(!t)return null;
 const now=clockPosition(env.worlds.clock),remaining=a.started+DEADLINE-now,expired=remaining<t.minutes;
 const item=t.kind==='craft'?bagGear(s,t.itemId).find(x=>a.produced.includes(x.id)&&x.condition===100&&!x.wearRemainder&&x.quality>=a.quality&&x.upgrade===0&&!x.inscription):null;
 const batch=batchSpec(a.kind,c);
 const gearIds=batch?.gear?bagGear(s,t.itemId).filter(x=>a.produced.includes(x.id)&&x.condition===100&&!x.wearRemainder&&x.upgrade===0&&!x.inscription).slice(0,t.quantity).map(x=>x.id):[];
 const batchReady=batch?(batch.gear?gearIds.length===t.quantity:(a.batchUnits||0)>=t.quantity&&(s.bag[t.itemId]||0)>=t.quantity):false;
 const preps=t.kind==='alchemy'?(s.alchemy.preparations||[]).filter(p=>/^preparo-[0-9]+$/.test(p.id)&&Number(p.id.slice(8))>a.revision&&p.classification!=='impure'&&p.advanced===1&&p.effects.some(e=>e.id===t.effect&&mixIntensity(e)>=t.power)):[];
 const ready=batch?batchReady:t.kind==='craft'?!!item:t.kind==='alchemy'?preps.length>0:t.kind==='gather'?a.collected>=t.quantity&&(s.bag[t.itemId]||0)>=t.quantity:t.kind==='research'?!!researchStatus(env,t.site)?.reported:Object.entries(t.materials||{}).every(([id,n])=>(s.bag[id]||0)>=n)&&level(s.skills[t.skill])>=t.required;
 const sponsor=a.sponsor&&politicalSnapshot({...env,character:{...s,city:a.city}}).actors.find(f=>f.id===a.sponsor&&f.cities.includes(a.city));
 const reason=env.worlds.clock.dimension!=='carcaca'?'Disponível apenas na Carcaça.':!s.survival.alive||s.hp<=0?'Peren não pode agir.':expired?'Prazo insuficiente para concluir.':s.city!==a.city?'Retorne à cidade contratante.':!ready?'Requisitos de entrega pendentes.':a.sponsor&&!sponsor?'Patrocínio indisponível.':'';
 return {...t,...a,remaining,expired,ready,allowed:!reason,reason,gearId:item?.id,gearIds,preparations:preps,base:t.base??null,sponsorName:sponsor?.name||null};
}
export function professionalProgress(env,c,command,result){
 const a=env.character.professional?.active;if(!a||clockPosition(env.worlds.clock)>a.started+DEADLINE)return;
 const batch=batchSpec(a.kind,c);
 if(batch&&command.type==='craft'&&result.recipe===batch.rec.id&&result.item===batch.itemId){
  if(batch.gear){for(const id of result.gearIds||[])if(a.produced.length<400)a.produced.push(id);}
  else a.batchUnits=Math.min(batch.quantity,(a.batchUnits||0)+result.quantity);
 }
 if(a.kind==='craft'&&command.type==='craft'&&result.item==='eq-adaga-de-ferrugem')for(const id of result.gearIds||[])if(a.produced.length<400)a.produced.push(id);
 if(a.kind==='gather'&&command.type==='collect'&&!dungeonForSeed(command.seed)&&env.worlds.activeSeed===command.seed){
  const region=regionFromSeed(command.seed),target=templates(c,a.city,a.quality).find(x=>x.kind==='gather');
  if(!target||region.id!==target.region||result.item!==target.itemId)return;
  const node=buildExpedition(command.seed).nodes.find(x=>x.id===command.nodeId);
  if(node?.itemId===result.item&&node.count===result.quantity)a.collected=Math.min(2,a.collected+node.count);
 }
}
export function professionalReward(q,prep,c){return q.kind==='alchemy'?Math.ceil(preparationBase(prep,c)*1.2)+6:q.base;}
export function closeProfessional(env,c,q,success){
 const s=env.character,relations=normalizeRelations(s.relations,c),delta=success?4:-2;
 relations.cities[q.city]=bounded((relations.cities[q.city]||0)+delta,0,100);
 relations.merchants[q.merchantId]=bounded((relations.merchants[q.merchantId]||0)+delta,0,100);
 s.relations=relations;
 const changes={};
 if(success&&q.sponsor){
  const p=normalizePolitics(s.politics),snapshot=politicalSnapshot(env);
  const adjust=(id,n)=>{const before=p.scores[id]||0;p.scores[id]=bounded(before+n,-100,100);changes[id]=p.scores[id]-before;};
  adjust(q.sponsor,3);
  for(const edge of snapshot.edges.filter(e=>e.kind==='oposicao'&&(e.a===q.sponsor||e.b===q.sponsor)))adjust(edge.a===q.sponsor?edge.b:edge.a,-1);
  s.politics=normalizePolitics(p);
 }
 s.professional={active:null};env.ledger[closedKey(q.id)]={type:'professionalClosed',success,city:q.city,kind:q.kind,merchantId:q.merchantId};
 return changes;
}
export const professionalPoliticsText=(q,env)=>q.sponsor?'Patrocínio: '+factionName(q.sponsor)+' (+3)'+politicalSnapshot(env).edges.filter(e=>e.kind==='oposicao'&&(e.a===q.sponsor||e.b===q.sponsor)).map(e=>' · −1 '+factionName(e.a===q.sponsor?e.b:e.a)).join(''):'Contrato comercial neutro';
