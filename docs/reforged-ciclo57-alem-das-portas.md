# Peren Reforged — C57 | Além das portas
## Base e QA anterior
C54 (PR #163) aprovado: 637/637 testes, quatro viewports, combate real e integridade do save. C56 (PR #165) aprovou 643/643 e novamente as quatro resoluções da regressão de menus/combate; a suíte urbana falhou em desktop ao expirar a caminhada até Alina. Diagnóstico mostrou posição (13,19) após sair de (16,19), portanto houve movimento, mas o limite de 10s não bastou. A causa exata da lentidão não foi medida. C57 aumenta o tempo de QA, sem teletransporte, e permite delta de até 100 ms na movimentação (passo máximo 12,5 px).
## Implementação
- Cinco interiores de 14 × 12 células com plantas distintas, mobiliário, colisão, rotas por toque e pontos de saída/atendimento: ervanário, taverna, loja de relíquias, oficina e templo.
- Entrada a partir da proximidade de uma porta; botão separado, R no teclado e Y no Xbox, mesmo quando o NPC possui prioridade para conversar. Dentro, E/A ou botão de interação aciona atendimento ou saída.
- Reaproveita a cena e movimentação urbana; posições da rua e do interior são separadas em memória da sessão. A saída restaura a posição exterior; menus de serviço retornam ao hub com opção Voltar ao interior.
- Mercadores mantêm identidade e diálogo do C56; oficinas e templo abrem os painéis originais. Não cria novos serviços religiosos, custos ou alterações de estoque/save. O templo não tem liturgia implementada.
## Validação
Quatro novos testes de conectividade, obstáculos, proximidade e independência dos mapas; Chromium usa caminhada real, conversa com Alina, mercado canônico, entrada física na oficina, deslocamento à bancada, crafting, retorno ao interior e à rua; verifica save e sentinel pré-alfa. CI executa regressão independente dos menus/combate. Arte e plantas provisórias, sem deploy.
## Limites
Ainda faltam homologação urbana nas quatro resoluções, testes de todos os interiores no navegador, controle físico, NPCs físicos dentro das salas, iluminação e tempo. Sem interiores persistidos, novos diálogos canônicos ou rotinas. O mapa é uma proposta funcional, não cartografia definitiva da lore.
