// DG-04: proposta de identidade; não é import do jogo.
export const slots=['weapon','offhand','head','torso','hands','feet','back','wrists','neck','ring_left','ring_right'];
const ammoUnits={'phb-flechas-20':20,'phb-virotes-20':20,'phb-balas-de-funda-20':20,'phb-zarabatana-50':50};
export function buildEquipmentContracts(items,recipes,forge,jewel,tan,enc,phb){
 const byId=new Map(items.map(x=>[x.id,x])), byResult=new Map(recipes.map(x=>[x.resultado,x])),out=[];
 const oldSlot=i=>({arma:'weapon',armadura:'armor',escudo:'armor',reliquia:'relic',acessorio:'relic'})[i.categoria]||null;
 const add=(id,origin,form,allowed,role,extra={})=>{
  const i=byId.get(id);if(!i)throw Error('ID ausente '+id);
  const recipe=byResult.get(id);
  out.push({id,nome:i.nome,origem:origin,forma:form,categoria_legada:i.categoria,slot_legado:oldSlot(i),
   slots_propostos:allowed,papel_proposto:role,material_principal_declarado:null,insumos_documentados:recipe?.ingredientes.filter(x=>x.quantidade>0)||[],qualidade:null,encantamento:{estado:'nao_documentado',efeitos_aprovados:[]},
   campos_legados:{ataque:i.ataque??null,defesa:i.defesa??null,nivel:i.nivel??null,raridade:i.raridade??null,valor:i.valor??null},
   estado:allowed.length?'equipavel_no_prototipo':'bloqueado_ou_fora_do_escopo',...extra});
 };
 const forms={Adaga:'weapon',Espada:'weapon',Machado:'weapon',Martelo:'weapon',Arco:'weapon',Lança:'weapon',Cajado:'weapon',Broquel:'offhand',Peitoral:'torso',Elmo:'head',Botas:'feet',Luvas:'hands',Traje:'torso',Capuz:'head',Manto:'back',Braçadeiras:'wrists'};
 for(const f of forge.pareceres_por_receita.filter(x=>x.grupo==='equipamento')){
  const id=f.produto.id,form=f.forma,slot=forms[form];if(!slot)throw Error(form);
  add(id,'forja',form,[slot],form==='Arco'?'distancia':slot==='weapon'?'arma_fisica':slot==='offhand'?'escudo':'protecao',{
   linhagem_documentada:f.linhagem,material_principal_declarado:byResult.get(id).ingredientes[0].item,
   maos:form==='Arco'?2:slot==='weapon'||slot==='offhand'?1:null,
   maos_hipotese:slot==='weapon'||slot==='offhand',municao:form==='Arco'?{id:'phb-flechas-20',unidades_por_disparo:1,unidades_por_pacote:20,estado:'hipotese_QA'}:null});
 }
 for(const j of jewel.matriz_por_receita)add(j.produto_id,'joalheria',j.forma,j.forma==='Anel'?['ring_left','ring_right']:['neck'],'ornamento_fisico',{linhagem_documentada:j.linhagem,material_principal_declarado:j.dados_do_gerador.material_principal.id,encantamento:{estado:'sem_etapa_de_encantamento_documentada',efeitos_aprovados:[]}});
 for(const c of tan.pareceres_por_receita)add(c.produto_id,'curtume',c.forma,forms[c.forma]?[forms[c.forma]]:[],forms[c.forma]?'vestuario':'transporte_pendente',{material_principal_declarado:c.material_id});
 for(const x of [...enc.receitas_encantamento,...enc.reliquias_sem_receita])add(x.id,'encantamento',null,[],x.familia_editorial_proposta,{encantamento:{estado:'reliquia_sem_contrato_individual_aprovado',efeitos_aprovados:[]},estado:'revisao_DG09',familia_editorial:x.familia_editorial_proposta});
 for(const p of phb.pareceres){
  const a=p.fonte_arma,props=a?.propriedades_resumo||'',ammo=p.municao_candidata;
  if(p.categoria_atual==='arma')add(p.id,'phb',p.referencia,['weapon'],p.id==='phb-rede'?'controle':ammo?'distancia':props.includes('alcance')?'alcance':props.includes('arremesso')?'arremesso':'arma_fisica',{
   fonte_arma:a,maos:props.includes('duas mãos')?2:1,maos_hipotese:true,municao:ammo?{id:ammo,unidades_por_disparo:1,unidades_por_pacote:ammoUnits[ammo],estado:'hipotese_QA'}:null,controle:p.id==='phb-rede'?{dano_direto:0,efeito:'restricao_proposta',resistencia:null,duracao:null}:null,formas_forja_candidatas:p.formas_forja_candidatas,ids_relacionados:p.ids_relacionados});
  else add(p.id,'phb',p.referencia,[],p.familia_editorial,{unidades_por_pacote:ammoUnits[p.id]??null,ids_relacionados:p.ids_relacionados});
 }
 if(new Set(out.map(x=>x.id)).size!==out.length)throw Error('ID duplicado');
 return out;
}
