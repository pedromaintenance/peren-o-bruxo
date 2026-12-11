
/** DMG 5e (Portuguese project reference), adapted to the existing relic slot.
 * Numeric rules and Carcaça acquisition routes are experimental. */
export const RELICS=Object.freeze({
 'dmg-amuleto-de-saude':{name:'Amuleto de Saúde',hp:15,description:'+15 PV máximos enquanto equipado.'},
 'dmg-anel-de-protecao':{name:'Anel de Proteção',defense:5,description:'+5 defesa enquanto equipado.'},
 'dmg-anel-de-calor':{name:'Anel de Calor',resist:'ice',description:'Reduz dano de gelo em 50%.'},
 'dmg-broche-do-escudo':{name:'Broche do Escudo',resist:'arcane',description:'Reduz dano arcano em 50%; motor não distingue energia de outros danos arcanos.'},
 'dmg-anel-de-andar-na-agua':{name:'Anel de Andar na Água',swim:true,description:'Permite atravessar água superficial.'},
 'dmg-anel-de-natacao':{name:'Anel de Natação',swim:true,description:'Permite atravessar água; +10% velocidade durante travessia aquática.'},
 'dmg-anel-de-regeneracao':{name:'Anel de Regeneração',regen:3,description:'Recupera 3 PV a cada 10 minutos equipado, se vivo.'},
 'dmg-varinha-de-misseis-magicos':{name:'Varinha de Mísseis Mágicos',charges:7,description:'Ativação em combate: 15 dano arcano, 1 carga, sem PM; recupera 4 cargas por amanhecer.'},
 'dmg-espada-da-vinganca':{name:'Espada da Vingança',attack:4,curse:true,description:'+4 ataque; prende o slot de relíquia até remoção da maldição.'}
});
export const SINGULAR=Object.freeze(['dmg-cetro-de-orcus','dmg-espada-de-kas','dmg-livro-da-escuridao-perversa','dmg-livro-dos-grandes-feitos','dmg-machado-dos-lordes-anoes','dmg-olho-e-mao-de-vecna','dmg-orbe-dos-dragoes']);
export const craftRestriction=id=>SINGULAR.includes(id)?'Artefato singular: fabricação comum desativada; obtenção narrativa pendente.':'';
export const relicSpec=id=>RELICS[id]||null;
export function normalizeRelicFields(x){
 const p=relicSpec(x.itemId);if(!p)return {};
 const result={};
 if(p.charges)result.relicCharges=Number.isSafeInteger(x.relicCharges)?Math.max(0,Math.min(p.charges,x.relicCharges)):p.charges;
 if(p.regen)result.regenMinutes=Number.isSafeInteger(x.regenMinutes)?Math.max(0,Math.min(9,x.regenMinutes)):0;
 if(p.curse)result.curseReleased=x.curseReleased===true;
 return result;
}
export const currentRelic=s=>s.gear?.instances.find(x=>x.id===s.gear?.active?.relic)||null;
export const cursed=s=>{const x=currentRelic(s);return Boolean(relicSpec(x?.itemId)?.curse&&!x.curseReleased);};
export function relicProfile(s){
 const x=currentRelic(s);return x&&relicSpec(x.itemId)?{id:x.id,itemId:x.itemId,charges:x.relicCharges??0,cursed:cursed(s)}:null;
}
export function relicLabel(x){const p=relicSpec(x?.itemId);return p?p.description+(p.charges?' '+(x.relicCharges??p.charges)+'/'+p.charges+' cargas.':'')+(p.curse&&x.curseReleased?' Vínculo desfeito.':''):x?.itemId?.startsWith('dmg-')?'Poder individual ainda não implementado.':'';}
export function relicDamageFactor(relic,element){return relicSpec(relic?.itemId)?.resist&&relicSpec(relic?.itemId).resist===element?0.5:1;}
export function settleRelic(s,b){
 const x=currentRelic(s),p=relicSpec(x?.itemId),end=b.relic;
 if(!p?.charges||end?.id!==x.id||end.itemId!==x.itemId||!Number.isSafeInteger(end.charges))return 0;
 const spent=Math.max(0,Math.min(x.relicCharges,x.relicCharges-end.charges,Math.max(1,b.round||1)));
 x.relicCharges-=spent;return spent;
}
export function advanceRelics(s,elapsed,from,to){
 if(elapsed<=0)return 0;
 const dawns=Math.max(0,Math.floor((to-360)/1440)-Math.floor((from-360)/1440));
 for(const x of s.gear?.instances||[]){const p=relicSpec(x.itemId);if(p?.charges&&dawns)x.relicCharges=Math.min(p.charges,x.relicCharges+4*dawns);}
 const x=currentRelic(s),p=relicSpec(x?.itemId);if(!p?.regen||!s.survival.alive||s.hp<=0)return 0;
 const total=(x.regenMinutes||0)+elapsed;x.regenMinutes=total%10;return Math.floor(total/10)*p.regen;
}
export function relicTravelTraits(traits,id){return relicSpec(id)?.swim?{...traits,swim:true,swimSpeed:id==='dmg-anel-de-natacao'?1.1:1}:traits;}
export const DISCOVERY='dmg-anel-de-regeneracao';
export const normalizeRelicFinds=raw=>raw?.[DISCOVERY]===true?{[DISCOVERY]:true}:{};
export function relicDiscovery(s,region,enemy){return region==='vandar'&&enemy==='mob-espectro'&&!s.relicFinds?.[DISCOVERY]?DISCOVERY:null;}
export function curseQuote(s,c){
 if(!cursed(s)||!c.cidadesById[s.city]?.estacoes.includes('encantamento'))return null;
 const x=currentRelic(s);return {id:x.id,label:'Desvincular Espada da Vingança',gold:25,minutes:30,allowed:s.gold>=25,reason:s.gold<25?'Ouro insuficiente.':'',description:'Rompe o vínculo atual sem destruir a espada. Reequipar vincula novamente.'};
}
