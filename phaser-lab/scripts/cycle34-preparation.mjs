import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildCatalogs,newClassicState,stageFromClassic,applyTransaction,validatePhaserBackup,maxClassicHp,weaponStats,salePrice,purchasePrice} from '../src/progress.js';
import {REGIONS,buildExpedition,spawnRegionalCreatures} from '../src/regions.js';
import {clockPosition} from '../src/carcaca-time.js';
import {activeGear} from '../src/equipment-condition.js';
import {resolveAlchemyMix} from '../src/alchemy.js';
import {merchantStockIds} from '../src/economy.js';
import {shortestWalk,walkQA,fightQA} from './expedition-risk.mjs';
const get=k=>JSON.parse(readFileSync(new URL('../../data/'+k+'.json',import.meta.url)));
const c=buildCatalogs(Object.fromEntries(['itens','receitas','magias','monstros','cidades','curadoria_ingredientes'].map(k=>[k,get(k)])));
const port=c.cidadesById.portomonte,stock=new Set(port.mercadores.flatMap(m=>merchantStockIds(port,m,c)));
const water='mat-agua-purificada';
const plans={
 control:null,
 potion:{ids:['ing-white-cap','ing-honeycomb'],effect:'aumentar_defesa',family:'pocao'},
 poison:{ids:['ing-deathbell','ing-imp-stool'],effect:'dano_saude',family:'veneno'},
 balm:{ids:['ing-mudcrab-chitin','ing-river-betty'],effect:'aumentar_forca',family:'balsamo',slot:'weapon'},
 elixir:{ids:['ing-hanging-moss','ing-bear-claws'],effect:'aumentar_saude',family:'elixir'}
};
const kits={rust:['eq-adaga-de-ferrugem','eq-peitoral-de-ferrugem'],mithral:['eq-adaga-de-mitral','eq-peitoral-de-mitral']};
const rows=[],procurement={};
for(const [name,p] of Object.entries(plans))if(p){
 const mix=resolveAlchemyMix(c.curadoria_ingredientes,p.ids);assert.ok(mix.valid);assert.deepEqual(mix.effects.map(e=>e.id),[p.effect]);
 const inputs=[...p.ids,...(['balsamo','elixir'].includes(p.family)?[water]:[])];
 procurement[name]=inputs.map(id=>({id,localStock:stock.has(id),saleReference:salePrice(newClassicState(),c.itensById[id],port),purchaseReference:stock.has(id)?purchasePrice(newClassicState(),c.itensById[id],port):null}));
}
for(const region of REGIONS.filter(r=>['murin','drakport','boca-abismo'].includes(r.id)))for(const kit of Object.keys(kits))for(const [policy,plan] of Object.entries(plans))for(let sample=0;sample<4;sample++){
 const s=newClassicState();[s.equip.weapon,s.equip.armor]=kits[kit];s.skills.alquimia=100;
 // Equal material endowment and trained skill for every arm, including control.
 for(const p of Object.values(plans))if(p)for(const id of p.ids)s.bag[id]=Math.max(s.bag[id]||0,1);
 let e=stageFromClassic(s,c),start=clockPosition(e.worlds.clock),minHp=1,stopped=null,prepId=null,used=0,prepMinutes=0;
 const field={tiles:0},battles={won:0,lost:0,fled:0,potions:0,turns:0,prepared:0};
 const ctx={field,battles,get env(){return e},act(cmd){
  const before=JSON.stringify(e),t=applyTransaction(e,cmd,c,{verifyBattles:true,regionalPilot:true});assert.equal(JSON.stringify(e),before);
  if(t.applied)e=t.next;minHp=Math.min(minHp,e.character.hp/maxClassicHp(e.character,c));return t;
 }};
 const initialStats=weaponStats(e.character,c),maxHpBefore=maxClassicHp(e.character,c);
 const consume=()=>{const before=clockPosition(e.worlds.clock);ctx.act({type:'usePreparation',id:prepId,context:'exploration',slot:plan.slot});used++;prepMinutes+=clockPosition(e.worlds.clock)-before;};
 if(plan){
  const before=clockPosition(e.worlds.clock),tx=ctx.act({type:'brewPair',ingredients:plan.ids});assert.ok(tx.result.valid);prepId=tx.result.preparation.id;
  if(['balsamo','elixir'].includes(plan.family))ctx.act({type:'refinePreparation',id:prepId,context:'city',family:plan.family});
  assert.equal(e.character.alchemy.preparations.find(p=>p.id===prepId).family,plan.family);
  prepMinutes+=clockPosition(e.worlds.clock)-before;
  if(plan.family==='elixir')consume();
 }
 if(region.id==='murin')ctx.act({type:'selectSeed',seed:'murin-c34-'+sample});
 ctx.act({type:'selectRegion',regionId:region.id,seed:region.id+'-c34-'+sample});
 const w=buildExpedition(e.worlds.activeSeed),beasts=spawnRegionalCreatures(w);let pos=w.entry;
 const food=()=>{if(e.character.survival.alive&&e.character.survival.hunger<=65&&e.character.bag['ger-racoes-de-viagem'])ctx.act({type:'eat'});};
 for(const beast of beasts){
  food();if(!e.character.survival.alive||!walkQA(ctx,shortestWalk(w,pos,beast.spawn))){stopped='path-or-physiology';break;}
  pos=beast.spawn;
  if(plan&&!used&&['pocao','balsamo'].includes(plan.family))consume();
  if(!e.character.survival.alive){stopped='physiology';break;}
  const result=fightQA(ctx,c,w,beast,{regionalPilot:true,usePoison:policy==='poison'});
  if(result.status!=='won'){stopped=result.status;break;}
 }
 if(!stopped&&e.character.survival.alive&&!walkQA(ctx,shortestWalk(w,pos,w.exit)))stopped='return';
 if(!e.character.survival.alive)stopped='physiology';
 e=validatePhaserBackup(JSON.stringify(e),c);
 const referenceCost=plan?procurement[policy].reduce((n,x)=>n+x.saleReference,0):0;
 const gearNominal=kits[kit].reduce((n,id)=>n+c.itensById[id].valor,0),rustNominal=kits.rust.reduce((n,id)=>n+c.itensById[id].valor,0);
 const potionCost=battles.potions*purchasePrice(s,c.itensById['ger-pocao-restauradora'],port);
 rows.push({region:region.id,kit,policy,sample,initialStats,completed:!stopped,stopped,alive:e.character.survival.alive,maxHpBefore,maxHpAfter:maxClassicHp(e.character,c),minHp,finalHp:e.character.hp,finalMp:e.character.mp,gold:e.character.gold,netGold:e.character.gold-s.gold,referenceCost,gearNominal,incrementalGearNominal:gearNominal-rustNominal,potionCost,netAfterConsumableReference:e.character.gold-s.gold-referenceCost-potionCost,prepMinutes,elapsedMinutes:clockPosition(e.worlds.clock)-start,used:used+battles.prepared,unusedPrep:Boolean(prepId&&e.character.alchemy.preparations.some(p=>p.id===prepId)),weaponCondition:activeGear(e.character,'weapon')?.condition,armorCondition:activeGear(e.character,'armor')?.condition,...battles});
}
assert.equal(rows.length,120);
const summary=[];
for(const region of [...new Set(rows.map(x=>x.region))])for(const kit of Object.keys(kits))for(const policy of Object.keys(plans)){
 const a=rows.filter(x=>x.region===region&&x.kit===kit&&x.policy===policy);
 const mean=k=>Math.round(a.reduce((n,x)=>n+x[k],0)/a.length*100)/100;
 summary.push({region,kit,policy,n:a.length,completed:a.filter(x=>x.completed).length,wins:a.reduce((n,x)=>n+x.won,0),meanMinHp:mean('minHp'),meanNetGold:mean('netGold'),meanAfterConsumables:mean('netAfterConsumableReference'),meanTurns:mean('turns'),meanPotions:mean('potions'),meanUsed:mean('used'),meanPrepMinutes:mean('prepMinutes'),meanWeaponCondition:mean('weaponCondition'),meanArmorCondition:mean('armorCondition')});
}
const comparisons=summary.filter(x=>x.policy!=='control').map(x=>{const b=summary.find(y=>y.region===x.region&&y.kit===x.kit&&y.policy==='control');return {region:x.region,kit:x.kit,policy:x.policy,deltaCompleted:x.completed-b.completed,deltaMinHp:Math.round((x.meanMinHp-b.meanMinHp)*100),deltaNetAfterConsumables:Math.round((x.meanAfterConsumables-b.meanAfterConsumables)*100)/100};});
const report={scope:'120 paired single-route campaigns using experimental regional pressure, equal gifted ingredients, level 1 and trained alchemy level 21. One preparation per policy, real brew/refine/use and strict battle settlement. Material cost is foregone nominal sale value at Portomonte, not paid cash; unavailable materials explicitly flagged. Potion replacement reference; no sales of loot, no valuation of retained preparations, repairs, food, time or future permanent elixir benefit in net metric. Gear nominal investment reported separately; no claimed payback or actual procurement. All attacks physical; deterministic routes and retreat threshold.',procurement,summary,comparisons,rows};
mkdirSync(new URL('../qa/',import.meta.url),{recursive:true});writeFileSync(new URL('../qa/cycle34-preparation.json',import.meta.url),JSON.stringify(report,null,2));
console.log(JSON.stringify({campaigns:rows.length,procurement,summary,comparisons}));
