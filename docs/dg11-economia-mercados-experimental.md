# DG-11 — Economia e mercados

06/12/2026 · Base DG-10 bc2ed91191a0a61f6acc1775501ceb8638ba03a0. Experimento isolado, sem merge, deploy, build, alteração de preços, catálogo, runtime ou save.

## Auditoria reproduzível

2.785 itens com valor numérico, 2.316 receitas, sete ofícios, nove cidades, 27 mercadores. 11.284 casos receita/cidade com oficina cadastrada. Matriz registra sortimento clássico dia 1 e estoque inicial da fonte Phaser paralela 0810c57ffa03dfcc3ed90a6ea4de2b83ecbdbfa9, por mercador; compara fórmulas clássicas e Phaser de compra/venda com nível Comércio congelado em 9, sem XP intralote, custos de trabalho/tempo, logística ou tributos. Não é reprodução de transação de lote com progressão; não representa preços da publicação atual. Todos os valores em moedas abstratas do jogo.

No clássico, vendorStock seleciona itens por perfil, nível, zona e rotação de três dias; buy não verifica estoque finito. Phaser paralelo tem estoque e demanda diários por mercador, lista por perfil/zona e capacidade; compra/venda do mesmo item possui teto no preço de venda e aprendizado de Comércio na operação. Reposição diária é regra existente, não prova de produção local. Não reproduzir alterações de UI ou runtime nesta branch.

Dos 11.284 casos, 585 têm todos os insumos listados no clássico; 39 no Phaser, 30 satisfazem também quantidade inicial agregada, comprador elegível e lote de produto <=30 (critério estático conservador). Campo phaserQuoteEligible/phaserExecutableQuote significa esse filtro de auditoria, não execução real: não verifica caixa, perícia, deslocamento, XP, reserva, desbloqueio ou validade semântica da receita. 24 desses 30 casos têm margem bruta estritamente positiva (1 alquimia, 12 forja, 11 curtume). As 1.744 receitas alquímicas legadas incluem incompatibilidades e não equivalem ao sistema emergente DG-06. A fonte Phaser tem 36 IDs únicos ofertados, incluindo 28 dos 152 recursos DG-10; ausência de oferta não prova impossibilidade de obtenção. A matriz permite analisar cada receita/cidade sem modificar o catálogo. Nenhuma margem implica lucro líquido ou disponibilidade real. Não somar casos de receitas como produção simultânea: estoques são compartilhados.

## Modelo de circulação

Fixtures sintéticas QA_ONLY com contas, estoques, reservas, demanda e caixa finitos. Negociação local exige oferta explicitamente autorizada, estoque livre, capacidade de pagamento e demanda. Transferência de moeda entre partes e conservação de unidades. Reserva de subsistência não pode ser vendida ou consumida em produção. Transporte requer rota autorizada, capacidade em trânsito, custo e duração; remessa deixa origem, permanece em trânsito e chega uma única vez após prazo. Taxa de teste sai do caixa e é registrada como burned para reconciliação; não representa tributo ou destinatário real. Passagem de tempo não cria mercadoria, dinheiro ou demanda automaticamente. Produção sintética exige insumos e contrato, consome entradas e gera saída explícita; não é conservação de massa nem execução das receitas reais. Margem bruta versus resultado após trabalho, transporte e taxas. Ledger idempotente e rollback por cópia. Sem rotas, preço dinâmico, salários, taxas, escassez, monopólios, população, empréstimos, dinheiro criado ou distribuição canônica. Não interpretar estoque inicial como recurso renovável.

## Lore e decisões

Monstros da Carcaça, commit 2f7344442ac66eb37a1d00d4b5e93a96ffb18c8e, Ciclo LXXIV: distinguir produção, comércio, dádiva, empréstimo e reciprocidade; não pressupor que tudo que circula seja mercadoria. Extração colonial e controle fluvial compõem contexto narrativo, não demonstram alíquotas, trajetos ou estoques específicos. Proteger reserva de subsistência é hipótese de QA, não legislação canônica. Portomonte, Thargrid, Garganta e Drakport requerem contratos próprios de produção, acesso, trabalho e circulação; nenhum excedente, monopólio ou abastecimento é inferido por descrição regional. A oferta de matérias-primas, incluindo cristais de alma, continua dependente do DG-10.

## QA

node tests/qa_dg11_economia.mjs confronta os 27 sortimentos e todas as 11.284 combinações com as funções extraídas das fontes fixadas, valida totais, testa reserva, caixa, demanda, remessa, capacidade, idempotência, prazo, produção, margem e roundtrip JSON. CI roda também DG-10, DG-09 e DG-08. Sem teste visual, save real, execução das 2.316 receitas ou publicação. Próximo: DG-12 Metadados e sinergias.
