
/** Fictional engineering profiles. Values are gameplay hypotheses, not real metallurgy
 * or canon. Catalog model IDs remain the source of composition. */
const profile=(name,wear,affinity,station,material)=>Object.freeze({name,wear,affinity,station,material});
export const MATERIALS=Object.freeze({
 ferrugem:profile('Ferrugem',100,null,'forja','mat-ferro-bruto'),
 prata:profile('Prata',125,'arcane','forja','mat-lingote-de-prata'),
 'ouro-runico':profile('Ouro Rúnico',110,'fire','forja','mat-lingote-de-ouro-runico'),
 mitral:profile('Mitral',75,'ice','forja','mat-lingote-de-mitral'),
 adamante:profile('Adamante',50,null,'forja','mat-lingote-de-adamante'),
 'osso-ancestral':profile('Osso Ancestral',90,'arcane','forja','mat-osso-de-golzdov'),
 'escama-draconica':profile('Escama Dracônica',80,'fire','forja','mat-escama-de-dragao'),
 'couro-curtido':profile('Couro curtido',100,null,'curtume','mat-couro-curtido'),
 'linho-de-demeter':profile('Linho de Deméter',125,'ice','curtume','mat-linho-de-demeter'),
 'linha-de-seda':profile('Linha de seda',110,'arcane','curtume','mat-linha-de-seda'),
 'fibra-de-aranha-yokai':profile('Fibra de Aranha Yokai',75,'arcane','curtume','mat-fibra-de-aranha-yokai')
});
const fallback=profile('Composição não especificada',100,null,'forja','mat-ferro-bruto');
export function materialProfile(id){
 if(typeof id!=='string'||!id.startsWith('eq-'))return fallback;
 const key=Object.keys(MATERIALS).find(k=>id.endsWith('-de-'+k));
 return MATERIALS[key]||fallback;
}
export function materialWear(instance,nominal){
 const total=(instance.wearRemainder||0)+Math.max(0,nominal)*materialProfile(instance.itemId).wear;
 const loss=Math.floor(total/100);
 instance.condition=Math.max(0,instance.condition-loss);
 const remainder=instance.condition>0?total%100:0;
 if(remainder)instance.wearRemainder=remainder;else delete instance.wearRemainder;
 return loss;
}
export function materialAffinity(itemId,element){
 return materialProfile(itemId).affinity===element?{damage:2,ward:.1}:{damage:0,ward:0};
}
export const materialLabel=id=>{
 const p=materialProfile(id);
 return p.name+' · desgaste '+p.wear+'%'+(p.affinity?' · afinidade '+({fire:'fogo',ice:'gelo',arcane:'arcano'}[p.affinity]):'');
};
