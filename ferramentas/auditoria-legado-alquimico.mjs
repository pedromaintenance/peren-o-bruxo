import {examineMixture} from '../prototipos/estudo-fontes-adicionais.mjs';
// DG-02: diagnóstico puro, sem alterar dados, inventário ou semântica.
export function auditLegacy(recipes,items,cur,combos,resolve=examineMixture){
 const byId=new Map(items.map(i=>[i.id,i])),aliases=new Map(),oldPairs=new Set(),rows=[],newPairs=[];
 const check=(ok,msg)=>{if(!ok)throw Error(msg)},sort=a=>[...new Set(a)].sort(),key=a=>[...a].sort().join('|');
 const count=(arr,f)=>arr.reduce((o,x)=>(o[f(x)]=(o[f(x)]||0)+1,o),{});
 const ids=Object.keys(cur.itens).sort(),unmapped={},ambiguous={};
 for(const id of ids){
  const i=cur.itens[id],p=byId.get(id);
  check(i.atributos.length===i.efeitos.length,'Aliases '+id);
  check(JSON.stringify(i.atributos)===JSON.stringify(p?.atributos)&&JSON.stringify(i.efeitos)===JSON.stringify(p?.efeitos),'Divergência compilado '+id);
  i.efeitos.forEach((t,j)=>{if(!aliases.has(t))aliases.set(t,new Set());aliases.get(t).add(i.atributos[j].id)});
 }
 const classify=m=>m.classification.impure?'impuro':m.classification.approvedSynergyIds.length?'sinergia_aprovada':m.effects.length?'comum':'falha';
 for(const r of recipes.filter(x=>x.estacao==='alquimia')){
  const p=byId.get(r.resultado), selected=r.ingredientes.map(i=>i.item).sort();
  check(p&&selected.every(id=>byId.has(id)),'Referência ausente '+r.id);
  const row={id:r.id,produto:r.resultado,nome:r.nome,ingredientes:r.ingredientes,efeitos_legados:p.efeitos??null,efeito_principal_legado:p.efeito??null,potencia_legada:p.potencia??null,categoria_legada:p.categoria,valor_legado:p.valor??null,nivel_receita_legado:r.nivel,revisao_previamente_marcada:r.revisao_alquimica_pendente===true};
  if(selected.some(id=>!cur.itens[id])){
   rows.push({...row,status:'especial_fora_do_modelo',insumos_sem_atributos:selected.filter(id=>!cur.itens[id]),efeitos_atuais:null,encaminhamento:'preservar_receita_especial_e_definir_contrato_de_veiculo_ou_suporte'});continue;
  }
  check(selected.length===2&&new Set(selected).size===2&&r.ingredientes.every(i=>i.quantidade===1),'Par inválido '+r.id);
  check(!oldPairs.has(key(selected)),'Par duplicado '+r.id);oldPairs.add(key(selected));
  check(Array.isArray(p.efeitos),'Efeitos legados ausentes '+r.id);
  const m=resolve(cur,combos,selected),active=m.effects.map(e=>e.id).sort(),mapped=[],unresolved=[];
  for(const t of new Set(p.efeitos)){
   const c=sort(aliases.get(t)||[]);
   if(c.length===1)mapped.push(c[0]);
   else{unresolved.push({rotulo:t,candidatos:c,motivo:c.length?'ambiguo':'sem_alias'});const tally=c.length?ambiguous:unmapped;const k=t===null?'[null]':String(t);tally[k]=(tally[k]||0)+1;}
  }
  const old=sort(mapped),retained=old.filter(x=>active.includes(x)),lost=old.filter(x=>!active.includes(x)),different=active.filter(x=>!old.includes(x));
  const status=!active.length?'sem_intersecao':unresolved.length?'comparacao_indeterminada':lost.length||different.length?'efeitos_alterados':'mesmos_ids_de_efeito';
  rows.push({...row,status,ids_legados_mapeados:old,efeitos_atuais:m.effects.map(e=>({id:e.id,origens:e.origins})),mantidos:retained,perdidos_mapeados:lost,atuais_sem_alias_legado_univoco:different,rotulos_nao_resolvidos:unresolved,classe_atual:classify(m),incompatibilidades:m.classification.approvedIncompatibilityIds,sinergias:m.classification.approvedSynergyIds,encaminhamento:status==='sem_intersecao'?'preservar_historico_nao_fabricavel_por_intersecao':status==='mesmos_ids_de_efeito'?'reavaliar_semantica_e_economia':'revisar_identidade_sem_reescrever_legado'});
 }
 const all={total:0,valid:0,invalid:0,legacyValid:0,legacyInvalid:0,newValid:0,newInvalid:0,classes:{},effectCounts:{},effectMultiplicity:{}};
 for(let a=0;a<ids.length;a++)for(let b=a+1;b<ids.length;b++){
  const pair=[ids[a],ids[b]],m=resolve(cur,combos,pair),valid=m.effects.length>0,old=oldPairs.has(key(pair));
  all.total++;all[valid?'valid':'invalid']++;all[old?(valid?'legacyValid':'legacyInvalid'):(valid?'newValid':'newInvalid')]++;
  if(!valid)continue;
  const cl=classify(m);all.classes[cl]=(all.classes[cl]||0)+1;all.effectMultiplicity[m.effects.length]=(all.effectMultiplicity[m.effects.length]||0)+1;
  for(const e of m.effects)all.effectCounts[e.id]=(all.effectCounts[e.id]||0)+1;
  if(!old)newPairs.push({ingredientes:pair,efeitos:m.effects.map(e=>e.id),classe:cl});
 }
 const special=rows.filter(x=>x.status==='especial_fora_do_modelo').length;
 check(all.legacyValid+all.legacyInvalid+special===rows.length,'Reconciliação');
 check(all.newValid===newPairs.length,'Pares novos');
 check(all.total===ids.length*(ids.length-1)/2,'Universo de pares');
 const effects=new Set(Object.values(cur.itens).flatMap(i=>i.atributos.map(e=>e.id)));
 check(Object.keys(all.effectCounts).length===effects.size,'Efeito isolado');
 return {summary:{ingredientes:ids.length,efeitos:effects.size,receitas_legadas:rows.length,produtos_legados_distintos:new Set(rows.map(r=>r.produto)).size,pares_legados:oldPairs.size,especiais:special,previamente_marcadas:rows.filter(x=>x.revisao_previamente_marcada).length,por_status:count(rows,x=>x.status),por_classe:count(rows.filter(x=>x.classe_atual),x=>x.classe_atual),com_rotulos_nao_resolvidos:rows.filter(x=>x.rotulos_nao_resolvidos?.length).length,sem_intersecao_nao_marcadas:rows.filter(x=>x.status==='sem_intersecao'&&!x.revisao_previamente_marcada).length,pares:all,rotulos_sem_alias:unmapped,rotulos_ambiguos:ambiguous},aliases:Object.fromEntries([...aliases].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,sort(v)])),rows,newPairs};
}
