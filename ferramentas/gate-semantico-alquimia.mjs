/** DG-03: gate diagnóstico puro. Nunca importar como executor do jogo. */
export function inspectPreparationContract(catalog, prep, context){
 const blocked=(code)=>({ready:false,code});
 if(!['combat','exploration'].includes(context))return blocked('contexto_sem_contrato');
 if(!prep||typeof prep.id!=='string'||!prep.id||prep.family!=='pocao')return blocked('via_sem_contrato');
 if(!Array.isArray(prep.effects)||!prep.effects.length)return blocked('sem_efeitos');
 const ids=prep.effects.map(e=>e?.id);
 if(ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length)return blocked('efeitos_invalidos');
 const index=new Map(catalog.efeitos.map(e=>[e.id,e]));
 if(ids.some(id=>!index.has(id)))return blocked('efeito_desconhecido');
 if(ids.some(id=>index.get(id).estado!=='executor_prealfa_provisorio'||!index.get(id).execucao_prealfa?.contextos.includes(context)))return blocked('sem_executor_integral');
 return {ready:true,code:'candidato_executor_provisorio'};
}
