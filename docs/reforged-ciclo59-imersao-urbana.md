# Peren Reforged — C59 | Imersão urbana
## Base homologada
C58 (PR #167, execução 47960060710): 651/651 testes unitários, quatro viewports da suíte urbana e quatro da suíte de menus/combate; build e integridade de pacote aprovados. Não houve publicação automática.
## Mural de Portomonte
- Ponto físico na praça, célula (16,16), alcance 42 px, com interface paginada, teclado, toque/mouse e Xbox pela infraestrutura de diálogo.
- Três avisos diários derivados de dailyOrder: Sofia, Jonathan e Alina. Mostram demanda real, saldo da bolsa, pagamento exato limitado pelo preço de compra, reputação, tempo, disponibilidade e cumprimento. Entrega de itens no mural usa fulfillOrder existente; preparados encaminham ao mercado do NPC para escolha do frasco.
- O painel de trabalho usa professionalOffers/professionalStatus; mostra oferta elegível ou contrato ativo e abre os serviços urbanos existentes.
- Notícias das rotas usam politicalSnapshot e borderQuote para apresentar relações com a Corte/resistência e consequências reais da entrada regular em Drakport. Crônica usa o estado histórico oficial; nenhum acontecimento futuro é antecipado.
- Sem novas filiações, moedas, campos de save, reputação paralela ou contratos duplicados. A entrega local consome itens, remunera, avança 20 minutos e altera confiança local/pessoal pelo motor. Repetição é recusada pelo motor.
## Política e limites
O catálogo não atribui Portomonte como sede de facção; o mural não altera pontuação de facções. A tensão é representada pela disputa de tempo/recursos entre os trabalhos existentes e pelas informações sobre rotas. A posição do mural e a entrega centralizada são propostas de design; não são lore previamente homologada. Não há novos eventos narrativos com ramificações, NPCs de facções ou alistamento político em Portomonte. Menus tradicionais permanecem como compatibilidade.
## QA
Quatro testes unitários adicionais: acesso físico, ausência de mutação na leitura, consumo/recompensa/tempo/reputação/duplicação, fechamento e notícias políticas. Chromium amplia a suíte urbana em quatro resoluções: caminhada até mural, leitura sem alteração, paginação, entrega real, retorno e horário atualizado. Suíte de menus/combate e verificação de pacote independentes. CI deve ser concluído antes do C60. Sem deploy.
