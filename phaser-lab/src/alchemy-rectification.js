/** DG37 — explicit experimental separation, no canonical dominance formula.
 * Only a previously valid advanced Impure preparation; one operation per source.
 * Retained preparation is usable only through already implemented executors.
 * Residue is conserved in receipt, not a saleable or executable item.
 */
import {resolveAlchemyMix,mixtureFamily} from './alchemy.js';
import {buildPotency} from './alchemy-potency.js';
import {clockPosition} from './carcaca-time.js';
export const RECTIFICATION_MODEL='rectification-preview-v1';
export const RECTIFIED_PROVENANCE='dg37-rectified-v1';
export const RECTIFICATION_LEVEL=75, RECTIFICATION_COST=20, RECTIFICATION_MINUTES=30;
const need=(x,m)=>{if(!x)throw Error(m)};
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const equal=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
function classify(effects){
 const ids=new Set(effects.map(e=>e.id)),impure=ids.has('aumentar_carisma')&&ids.has('diminuir_forca'),fairy=ids.has('aumentar_carisma')&&ids.has('aumentar_ilusao');
 return {kind:impure?'impuro':fairy?'sinergia':'comum',name:impure?'Impuro':fairy?'Poção da Fada':null,incompatibilityIds:impure?['incompat-aumentar-carisma-diminuir-forca']:[],synergyIds:fairy?['combo-pocao-da-fada']:[]};
}
export function separation(curadoria,ingredients,preserve,remove){
 const original=resolveAlchemyMix(curadoria,ingredients);
 need(ingredients.length>=3&&original.classification.kind==='impuro','Somente Impuros avançados podem ser retificados.');
 need(preserve!==remove&&original.effects.some(e=>e.id===preserve)&&original.effects.some(e=>e.id===remove),'Selecione propriedades distintas da mistura.');
 const effects=original.effects.filter(e=>e.id!==remove),residue=original.effects.find(e=>e.id===remove),classification=classify(effects);
 // This first playable cut is purification, not arbitrary fractionation.
 need(classification.kind!=='impuro','A separação escolhida não resolve a incompatibilidade.');
 return {original,effects,residue,classification,family:mixtureFamily({effects,classification}),potency:buildPotency(effects)};
}
export function validateRectified(p,c){
 const t=p.rectification;
 need(t&&Object.keys(t).length===4&&t.model===RECTIFICATION_MODEL&&typeof t.parent==='string'&&/^preparo-[a-zA-Z0-9_-]{1,70}$/.test(t.parent)&&t.parent!==p.id,'Origem de retificação inválida.');
 const q=separation(c.curadoria_ingredientes,p.ingredients,t.preserve,t.remove);
 need(equal(p.ingredients,q.original.ingredientIds)&&equal(p.effects,q.effects)&&equal(p.classification,q.classification)&&p.family===q.family&&equal(p.potency,q.potency),'Composição retificada divergente.');
 return q;
}
export function previewRectification(env,c,skill,id,preserve,remove){
 const s=env.character,p=s.alchemy.preparations.find(x=>x.id===id);
 need(env.worlds.clock.dimension==='carcaca'&&s.survival.alive&&s.hp>0,'Retificação indisponível nesta condição.');
 need(c.cidadesById[s.city]?.estacoes?.includes('alquimia'),'Bancada alquímica requerida.');
 need(Number.isSafeInteger(skill)&&skill>=RECTIFICATION_LEVEL,'Retificação exige Alquimia nível '+RECTIFICATION_LEVEL+'.');
 need(s.gold>=RECTIFICATION_COST,'Ouro insuficiente para Retificação.');
 need(p?.provenance==='dg29-mix-v1'&&p.classification?.kind==='impuro','Preparo sem Retificação disponível.');
 const q=separation(c.curadoria_ingredientes,p.ingredients,preserve,remove);
 need(equal(p.effects,q.original.effects)&&equal(p.classification,q.original.classification),'Composição original divergente.');
 need(p.effects.every(e=>e.origens.every(o=>s.alchemy.known[o.ingrediente]?.includes(e.id))),'Identificação integral requerida.');
 const confirmation=JSON.stringify([RECTIFICATION_MODEL,env.revision,env.preparationTimeline??0,s.city,p.id,p.effects,p.potency,preserve,remove]);
 return {preserve,remove,effects:q.effects,residue:q.residue,classification:q.classification,family:q.family,potency:q.potency,cost:RECTIFICATION_COST,minutes:RECTIFICATION_MINUTES,confirmation};
}
export function validateRectificationHistory(env,c){
 const records=env.preparationRegistry?.records||{},outputs=new Set();
 for(const [key,r] of Object.entries(env.ledger)){
  if(r?.type!=='rectifyPreparation'&&!Object.hasOwn(r||{},'rectification'))continue;
  const t=r.rectification,src=records[r.id],dst=records[t?.output];
  need(key==='prepared-use:'+r.id&&r.type==='rectifyPreparation'&&r.quantityConsumed===1&&src?.status==='settled'&&src.settlement?.domain==='rectification'&&src.settlement.reference===key&&src.source?.provenance==='dg29-mix-v1'&&src.source.classification?.kind==='impuro'&&dst?.source?.provenance===RECTIFIED_PROVENANCE&&!outputs.has(t.output),'Recibo de Retificação divergente.');
  need(t&&Object.keys(t).length===8&&t.model===RECTIFICATION_MODEL&&t.gold===RECTIFICATION_COST&&Number.isSafeInteger(t.start)&&t.start>=0&&t.end===t.start+RECTIFICATION_MINUTES&&t.end<=clockPosition(env.worlds.clock),'Custo ou cronologia de Retificação divergente.');
  const q=validateRectified(dst.source,c),link=dst.source.rectification;
  need(equal(r.preparation,dst.source)&&r.cost?.minutes===RECTIFICATION_MINUTES&&link.parent===r.id&&link.preserve===t.preserve&&link.remove===t.remove&&equal(src.source.ingredients,dst.source.ingredients)&&equal(src.source.effects,q.original.effects)&&equal(src.source.classification,q.original.classification)&&equal(t.residue,q.residue),'Conservação ou vínculo de Retificação divergente.');
  outputs.add(t.output);
 }
 for(const [id,row] of Object.entries(records)){
  if(row.settlement?.domain==='rectification')need(env.ledger[row.settlement.reference]?.type==='rectifyPreparation','Recibo de Retificação ausente.');
  if(row.source?.provenance===RECTIFIED_PROVENANCE)need(outputs.has(id),'Produto retificado sem origem liquidada.');
 }
 for(const p of env.character.alchemy.preparations)if(p.provenance===RECTIFIED_PROVENANCE)need(outputs.has(p.id),'Produto retificado sem origem liquidada.');
}
