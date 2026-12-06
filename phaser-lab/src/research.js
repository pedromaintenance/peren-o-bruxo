
/** Research from recorded observations, not invented historical claims.
 * Stages are permanent ledger receipts, separate from transferable samples.
 * All costs, interpretations and rewards are experimental gameplay rules.
 */
import {DUNGEONS,dungeonStatus} from './dungeons.js';
import {SIGILS} from './enchantments.js';
import {craftBonus} from './exploration-alchemy.js';
const elementFor=Object.freeze({thargrid:'ice',garganta:'arcane',vandar:'fire'});
const subjects=Object.freeze({
 thargrid:{classification:'Levantamento de veios e marcas de extração',comparison:'Comparação de amostras minerais e condições de conservação. A cronologia permanece em aberto.'},
 garganta:{classification:'Descrição de estratos ósseos e superfícies trabalhadas',comparison:'Comparação entre vestígios da escavação e a geometria do crânio. Função e autoria das estruturas não demonstradas.'},
 vandar:{classification:'Registro de madeira trabalhada e alvenaria',comparison:'Comparação de técnicas construtivas e deposição. A camada observada não determina por si só o povo ou a data.'}
});
export const researchKey=(id,stage)=>'research:'+id+':'+stage;
const completed=(env,id,stage)=>env.ledger?.[researchKey(id,stage)]?.completed===true;
export function researchStatus(env,id){
 const d=DUNGEONS.find(x=>x.regionId===id);if(!d)return null;
 const t=dungeonStatus(env,d);
 return {...t,classified:completed(env,id,'classify'),compared:completed(env,id,'compare'),reported:completed(env,id,'report'),sigil:completed(env,id,'sigil')};
}
const level=n=>Math.min(100,1+Math.floor(Math.sqrt(Math.max(0,Number(n)||0)*4)));
export function researchOffers(env,c){
 const s=env.character,city=c.cidadesById[s.city],out=[];
 if(!city?.estacoes.includes('escrita'))return out;
 for(const d of DUNGEONS){
  const id=d.regionId,t=researchStatus(env,id),subject=subjects[id],element=elementFor[id],sigil=SIGILS[element];
  if(!t.surveyed)continue;
  const push=(stage,title,minutes,materials,reason,extra={})=>{
   const unavailable=env.worlds.clock.dimension!=='carcaca'?'Estudo exige presença na Carcaça.':!s.survival?.alive||s.hp<=0?'Peren não pode agir.':reason||Object.entries(materials).find(([k,n])=>(s.bag[k]||0)<n)?.[0]||'';
   out.push({id:id+':'+stage,site:id,stage,type:'researchSite',label:title+' · '+d.name,minutes,gold:0,materials,allowed:!unavailable,reason:c.itensById[unavailable]?'Falta '+c.itensById[unavailable].nome:unavailable,...extra});
  };
  if(!t.classified)push('classify','Classificar vestígio',30,{},level(s.skills.escrita)<5?'Escrita 5 necessária.':'',{points:{escrita:8,arcanismo:2},detail:subject.classification});
  else if(!t.compared)push('compare','Comparar documentação',90,{'mat-tinta-runica':1},!t.secret?'Examine o nicho oculto do sítio.':level(s.skills.escrita)<8?'Escrita 8 necessária.':'',{points:{escrita:12,arcanismo:8},detail:subject.comparison});
  else{
   if(!t.reported)push('report','Entregar relatório de pesquisa',60,{'ger-pergaminho-vazio':1},'',{points:{escrita:6,comercio:3},reward:60,detail:'Encomenda experimental da estação: 60 moedas pela documentação; os materiais originais permanecem com Peren.'});
   if(!s.sigils.includes(element)&&!t.sigil)push('sigil','Estudar aplicação arcana '+sigil.name,60,{'mat-tinta-runica':1},!s.learned.includes(sigil.spell)?'Aprenda a magia correspondente.':level(s.skills.encantamento)+craftBonus(s.alchemy?.field,'encantamento')<5?'Encantamento 5 necessário.':'',{points:{encantamento:6,arcanismo:4},element,detail:'Via alternativa de estudo do sigilo existente. Não atribui a inscrição aos construtores do sítio.'});
  }
 }
 return out;
}
export function researchQuote(env,c,id){return researchOffers(env,c).find(q=>q.id===id)||null;}
export function researchDetail(env,d){
 const t=researchStatus(env,d.regionId),subject=subjects[d.regionId];
 return [t.classified?subject.classification+'.':'',t.secret?'Documentação complementar recolhida.':'',t.compared?subject.comparison:'',t.reported?'Relatório entregue.':'',t.sigil?'Aplicação arcana estudada.':''].filter(Boolean).join(' ');
}
