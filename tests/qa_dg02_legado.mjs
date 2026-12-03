import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {auditLegacy} from '../ferramentas/auditoria-legado-alquimico.mjs';
import {examineMixture} from '../prototipos/estudo-fontes-adicionais.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const cur=read('data/curadoria_ingredientes.json'),combos=read('data/catalogo-combos-alquimicos.json');
const recorded=read('data/auditoria-legado-alquimico-1744-v1.json');
const rebuilt=auditLegacy(read('data/receitas.json'),read('data/itens.json'),cur,combos);
for(const key of ['summary','aliases','rows','newPairs'])assert.deepEqual(rebuilt[key],recorded[key]);
assert.equal(rebuilt.rows.length,1744);assert.equal(rebuilt.summary.especiais,4);
assert.equal(new Set(rebuilt.rows.map(r=>r.id)).size,1744);
const src=execFileSync('git',['show','179aea81fcef4072e66a9573edf65b9fee7d609d:phaser-lab/src/alchemy.js'],{encoding:'utf8'});
const {resolveAlchemyPair}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const ids=Object.keys(cur.itens).sort(),before=JSON.stringify(cur);let n=0;
for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
 const p=[ids[i],ids[j]],m=examineMixture(cur,combos,p),old=resolveAlchemyPair(cur,p);
 assert.deepEqual(m,examineMixture(cur,combos,[...p].reverse()));
 assert.deepEqual(m.effects.map(e=>e.id).sort(),old.effects.map(e=>e.id).sort());
 assert.equal(m.effects.length>0,old.valid);n++;
}
assert.equal(n,6105);
assert.throws(()=>examineMixture(cur,combos,[ids[0],ids[0]]));
assert.throws(()=>examineMixture(cur,combos,[ids[0],'id-inexistente']));
const attr=(id,intensidade)=>({id,intensidade});
const fake={itens:{a:{atributos:[attr('aumentar_carisma',1),attr('aumentar_ilusao',2)]},b:{atributos:[attr('aumentar_carisma',2)]},c:{atributos:[attr('aumentar_ilusao',3),attr('diminuir_forca',1)]},d:{atributos:[attr('diminuir_forca',2)]},e:{atributos:[attr('aumentar_forca',2),attr('resistencia_eletricidade',2)]},f:{atributos:[attr('aumentar_forca',1),attr('resistencia_eletricidade',1)]}}};
assert.equal(examineMixture(fake,combos,['a','d']).effects.length,0);
let m=examineMixture(fake,combos,['a','b','c']);
assert.deepEqual(m.effects.map(e=>e.id),['aumentar_carisma','aumentar_ilusao']);
assert.deepEqual(m.classification.approvedSynergyIds,['combo-pocao-da-fada']);
assert.equal(m.classification.impure,false);
m=examineMixture(fake,combos,['a','b','c','d']);
assert.equal(m.effects.length,3);assert.equal(m.classification.impure,true);
assert.deepEqual(m.classification.approvedIncompatibilityIds,['incompat-aumentar-carisma-diminuir-forca']);
assert.deepEqual(m.classification.approvedSynergyIds,['combo-pocao-da-fada']);
m=examineMixture(fake,combos,['e','f']);
assert.equal(m.effects.length,2);assert.equal(m.classification.impure,false);assert.equal(m.classification.approvedSynergyIds.length,0);
assert.equal(JSON.stringify(cur),before);
for(const p of ['data/receitas.json','data/itens.json','data/curadoria_ingredientes.json','data/catalogo-combos-alquimicos.json','game.js','prealfa/VERSION.txt','prealfa/data/receitas.json']){
 const old=execFileSync('git',['show','ca01b41d8f81b0f61c4220cdd508e315fd9a7f73:'+p],{maxBuffer:20*1024*1024});assert.deepEqual(readFileSync(p),old,p);
}
console.log('DG-02: 1744 registros reproduzidos; 6105 pares, comutatividade e regras A2; catálogo intacto.');
