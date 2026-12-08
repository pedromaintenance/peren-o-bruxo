# Peren Reforged — C55 | Portomonte Viva
## Escopo
Primeiro protótipo urbano explorável, opcional, exclusivo do Reforged. A cidade por menus permanece disponível. Geografia e fachadas provisórias, não uma cartografia definitiva da lore.
## Implementação
- Cena Phaser separada, 32 × 24 células de 32 px, câmera seguindo o sprite existente de Peren, ruas, praça, edifícios com colisão e entradas de interação.
- Sofia do Porto Seguro, Jonathan o Taberneiro e Alina das Conchas: abrem o comércio existente e selecionam o mercador pelo ID do catálogo. Oficina abre a interface de criação. Templo de Deméter abre o painel geral de serviços urbanos (não cria serviços religiosos novos). Portão retorna à expedição regional ativa.
- WASD/setas e analógico/direcional Xbox movimentam; E/Espaço, botão de interação e Xbox A/X acionam uma entrada próxima; toque no mapa calcula rota pedestre. Menu/B/Esc regressam à cidade por menus. Posição urbana em memória durante a sessão.
- Exploração regional pausada durante a caminhada urbana; nenhum custo ou tempo simulado novo, nenhuma alteração de save, estoques, regras ou chaves. Abrir um estabelecimento volta ao hub; para regressar às ruas, selecionar Explorar cidade.
## QA
Três testes unitários de conectividade, colisão e proximidade; Chromium testa a cena real em quatro resoluções, caminhada, oficina e retorno sem modificar o save. Em seguida roda a regressão de menus e combate do C54. CI gera evidências e candidata, não publica automaticamente.
## Limites
Sem interiores, NPCs animados, diálogos, ciclo de horário urbano, mapa persistente ou arte final. Controle físico, caminhada por toque, todos os estabelecimentos e integração completa com a lore ainda requerem homologação. O C54 não deve ser declarado aprovado antes de CI concluído.
