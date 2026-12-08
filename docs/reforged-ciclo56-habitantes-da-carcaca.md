# Peren Reforged — C56 | Habitantes da Carcaça
## Base e regressão
C55 (PR #164): 640/640 testes unitários e compilação aprovados; teste Chromium expirou durante a caminhada até a oficina. A causa não foi comprovada. C56 isola captura de teclas da cidade do plugin da exploração pausada, limpa teclas em blur/conversa e amplia diagnóstico (posição, estado e captura).
## Implementação
- Sofia do Porto Seguro, Jonathan o Taberneiro e Alina das Conchas aparecem no mapa junto às suas portas. IDs, nomes e descrição são lidos do catálogo de cidades. Posições e sprites pixelados com animação de repouso são provisórios.
- Interação por proximidade dá prioridade à conversa quando um residente está ao alcance. Dois tópicos por NPC, saudação baseada na descrição canônica, despedida e negociação explícita. Falas são propostas narrativas deste ciclo, não lore homologada.
- Movimento e interação de campo bloqueados enquanto a conversa está aberta. Teclado, mouse/toque e Xbox podem selecionar opções. Negociação abre diretamente o mercador correto por ID; mantém o sistema de preços, estoques e transações. Após fechar o mercado o hub permanece disponível; botão Explorar cidade restaura a posição.
- Não há novas recompensas, reputação, quests ou alteração de save.
## QA
Três testes de residentes, identidade canônica, conectividade e alcance. Chromium amplia teste urbano para conversar com Alina, testar bloqueio de movimento, consultar tópico, abrir comércio correto e conferir igualdade do save. A suíte anterior de menus e combate roda independentemente para revelar regressões.
## Limites
Ainda não há NPCs andando, interiores ou rotinas diárias. Sprites e falas provisórios. Controle físico, todos os NPCs em navegação real, avaliação estética, execução do CI e homologação das regressões continuam pendentes. Não publicar antes da validação.
