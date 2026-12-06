/** Regional commerce prototype: finite stock and purchasing demand per merchant
 * and Carcaça calendar day. No changes to the canonical item or NPC catalog. */
import {clockPosition} from './carcaca-time.js';
import {ALCHEMY_STOCK,alchemyStockLimit} from './alchemy-sources.js';
export const PROFILE_STOCK=Object.freeze({
 alquimia:['mat-agua-purificada','ger-frasco-de-vidro','ger-pocao-restauradora','ger-pocao-de-foco'],
 provisoes:['ger-racoes-de-viagem','ger-pao-de-trigo','ger-agua-de-cantil'],
 forja:['eq-adaga-de-ferrugem','mat-lingote-de-ferrugem','mat-carvao-de-forja'],
 mineracao:['mat-pederneira'],
 oculto:['ger-pergaminho-vazio','ger-vela-runica','scroll-curar-ferimentos','scroll-maos-flamejantes','scroll-toque-chocante']
});
const LOCAL={
 portomonte:{alquimia:['ing-blue-mountain-flower','ing-red-mountain-flower','ing-mudcrab-chitin'],provisoes:['mat-couro-curtido','mat-carvao-de-forja','mat-sal-de-mare'],oculto:['mat-linho-de-demeter']},
 thargrid:{mineracao:['mat-carvao-de-forja','mat-minerio-de-prata','mat-quartzo-da-montanha'],oculto:['scroll-bola-de-fogo']},
 ironwood:{alquimia:['ing-blue-mountain-flower','ing-white-cap','mat-seiva-vital'],forja:['mat-madeira-de-ironwood','mat-couro-curtido']},
 garganta:{mineracao:['mat-ferro-bruto'],oculto:['mat-tinta-runica','mat-cristal-de-alma-menor']},
 drakport:{provisoes:['food-ensopado-de-rio','ing-river-betty','ing-histcarp']},
 'boca-abismo':{alquimia:['ing-river-betty','ing-glowing-mushroom']},
 'shadar-riverie':{oculto:['mat-po-de-gema']},
 'alem-sul':{forja:['mat-couro-curtido','mat-pederneira'],alquimia:['ing-red-mountain-flower','ing-nightshade'],provisoes:['food-guisado-de-caatinga']},
 eldroth:{alquimia:['ing-nightshade','ing-deathbell'],forja:['mat-madeira-de-vandar']}
};
export const marketDay=clock=>Math.floor(clockPosition(clock)/1440);
export function stockCapacity(item){
 if(!item)return 0;
 const limit=alchemyStockLimit(item);if(limit!==null)return limit;
 if(item.id==='ger-racoes-de-viagem')return 30;
 if(item.id==='mat-agua-purificada')return 24;
 if(item.categoria==='arma'||item.categoria==='armadura')return 2;
 if(item.categoria==='pocao')return 5;
 if(item.categoria==='grimorio')return 1;
 if(item.nivel>=4)return 2;
 if(item.nivel>=2)return 6;
 return 12;
}
export function merchantStockIds(city,merchant,catalogs){
 if(!city||!merchant)return [];
 const ids=[...(PROFILE_STOCK[merchant.perfil]||[]),...(LOCAL[city.id]?.[merchant.perfil]||[]),...(ALCHEMY_STOCK[city.id]?.[merchant.perfil]||[])];
 // Every inhabited town needs provisions even if no provision specialist exists.
 if(!city.mercadores.some(m=>m.perfil==='provisoes')&&merchant.id===city.mercadores[0]?.id)ids.push('ger-racoes-de-viagem');
 return [...new Set(ids)].filter(id=>catalogs.itensById[id]);
}
export function merchantAccepts(merchant,item){
 if(!merchant||!item)return false;
 const type=item.categoria;
 if(merchant.perfil==='alquimia')return ['ingrediente','pocao'].includes(type)||['agua','essencia'].includes(item.tipo)||item.id==='mat-agua-purificada'||item.id==='ger-frasco-de-vidro';
 if(merchant.perfil==='forja')return ['arma','armadura','escudo','ferramenta'].includes(type)||type==='material';
 if(merchant.perfil==='mineracao')return type==='material'&&['minerio','mineral','gema','lingote','osso'].includes(item.tipo);
 if(merchant.perfil==='provisoes')return ['comida','consumivel','utilitario'].includes(type)||['tecido','couro','sal','agua'].includes(item.tipo)||item.id==='mat-agua-purificada';
 if(merchant.perfil==='oculto')return ['reliquia','acessorio','grimorio','pergaminho'].includes(type)||type==='material';
 return false;
}
export function chooseMerchant(city,catalogs,item,mode,id){
 const all=city?.mercadores||[];
 const eligible=m=>mode==='buy'?merchantStockIds(city,m,catalogs).includes(item.id):merchantAccepts(m,item)||merchantStockIds(city,m,catalogs).includes(item.id);
 const merchant=id?all.find(m=>m.id===id):all.find(eligible);
 if(!merchant||!eligible(merchant))throw Error(mode==='buy'?'Mercadoria indisponível neste comerciante.':'Este mercador não negocia esse tipo de item.');
 return merchant;
}
const countMap=(raw,c)=>Object.fromEntries(Object.entries(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}).filter(([id,n])=>c.itensById[id]&&Number.isSafeInteger(n)&&n>=0&&n<=100000));
export function normalizeMarket(raw,c){
 const ids=new Set(c.cidades.flatMap(city=>city.mercadores.map(m=>m.id))),result={};
 for(const [id,row] of Object.entries(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{})){
  if(!ids.has(id)||!Number.isSafeInteger(row?.day)||row.day<0)continue;
  result[id]={day:row.day,bought:countMap(row.bought,c),sold:countMap(row.sold,c),preparations:Number.isSafeInteger(row.preparations)?Math.max(0,Math.min(8,row.preparations)):0};
 }
 return result;
}
export function merchantDay(env,id){
 const day=marketDay(env.worlds?.clock),saved=env.worlds?.market?.[id];
 return saved?.day===day?{day,bought:{...saved.bought},sold:{...saved.sold},preparations:saved.preparations||0}:{day,bought:{},sold:{},preparations:0};
}
export function stockAvailable(env,merchant,item){return Math.max(0,stockCapacity(item)-(merchantDay(env,merchant.id).bought[item.id]||0));}
export function demandAvailable(env,merchant,item){return Math.max(0,30-(merchantDay(env,merchant.id).sold[item.id]||0));}
export function preparationValue(prep,c){
 const ingredients=prep.ingredients||[],effects=prep.effects||[];
 if(ingredients.length<2||!effects.length||!ingredients.every(id=>c.itensById[id]))throw Error('Preparado sem composição válida.');
 const materials=ingredients.reduce((sum,id)=>sum+c.itensById[id].valor,0);
 const intensity=effects.reduce((sum,e)=>sum+(e.origens||[]).reduce((n,o)=>n+Math.min(3,Math.max(0,Number(o.intensidade)||0)),0),0);
 return Math.max(1,Math.round(materials*.75+6+intensity*2+effects.length*3));
}
