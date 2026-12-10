# Ciclo 29 — Industrialização artesanal e produtos acabados
Base PR #134, CI 104 aprovado, 597 testes sem falhas. C28: coletor sem risco 8635 moedas; com risco 9951, 144 vitórias, 11473 células e 62 moedas em reparos; caçador sem manutenção 1567, com manutenção 1378. O risco modelado agrega recompensa de combate; não justifica reduzir preços de coleta sozinho. Não altera combate, coleta ou relógio neste ciclo.

## Produção sob encomenda
Quatro contratos semanais, um ativo por personagem, prazo existente de 3 dias, cidades e mercadores existentes:
- Portomonte, provisões: 2 lotes de pão de mel da foz (4 unidades), nível 8 de cozinha.
- Portomonte, provisões: 3 bolsas de coleta de couro curtido, nível 8 de curtume.
- Thargrid, oculto: 2 anéis de ferrugem, nível 12 de joalheria.
- Garganta, oculto: 2 grimórios de Amizade, nível 10 de escrita.
Pagamento experimental fixo: teto de 1,4 vezes o valor nominal dos materiais de todos os lotes + 80 moedas de trabalho semanal. Aceite exige proficiência. Fabricação e consumo seguem transações reais. Gear individual identificado por ID, produto fungível por crédito de lote produzido após aceite; qualquer retirada do produto desconta crédito primeiro, conservadoramente. Compras não restauram crédito. Contratos anteriores, regras de patrocínio, expiração e save preservados. Não protege contra edição externa de save. Excedentes não são creditados acima do lote exigido.

## Abastecimento e mercado
Favo de mel no mercado de Portomonte, pó de gema em Thargrid, linho de Deméter em Garganta; representam comércio, não nova origem biológica. Demanda varejista por mercador/dia para os quatro produtos piloto: 8 pães, 3 bolsas, 2 anéis e 2 grimórios; não altera demais categorias. Encomendas têm limite semanal separado. Sem alterações no catálogo ou filiação canônica dos NPCs. Não presume que as outras receitas já sejam lucrativas. Encantamento avançado mantém progressão e economia C28.

## Validação
13 políticas, 39 checkpoints: quatro aprendizes adicionais começam com atributos e ouro padrão (na cidade de trabalho), pagam treino, compram materiais, aceitam e fabricam. O gate exige sobrevivência, saldo positivo e ao menos 10 contratos por aprendiz em 90 dias; gates C27 preservados. 6 novos testes verificam lotes, identidade, recarga, entrega única, retirada de crédito e demanda; smoke de navegador acrescenta treinamento, aceite e recarga de cozinheiro. Auditoria de margens C28 permanece. Relatório qa/cycle29-artisans.json e candidata peren-prealfa-c29-candidate condicionada ao CI. Hipóteses de remuneração/demanda precisam de playtest; não há simulação de economia global nem balanceamento definitivo da coleta. Sem merge, publicação ou alteração da chave de save.
