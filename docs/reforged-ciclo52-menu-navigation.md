# Peren Reforged — C52 | Navegação espacial dos menus
Base: C51, PR 160. O objetivo é transformar a navegação em uma experiência de jogo sem rolagem, não adicionar novos sistemas de mundo.
## Implementado
- Cidade agora separa Viagem de Progresso. A seleção regional e o botão de partir ocupam uma tela própria, enquanto descanso, backups e demais ferramentas permanecem paginados. Corrige a falha C51 em 320×640.
- Direcional e analógico (via XboxPadTracker): busca geométrica entre controles realmente visíveis, sem selecionar controles desabilitados, fora do viewport ou cortados por painéis.
- A aciona o controle em foco; não usa automaticamente item nem confirma negócio apenas por estar selecionado. B/Menu continuam com o fechamento anterior. X/Y mantêm os atalhos anteriores.
- LB/RB alternam abas visíveis; na ausência delas, acionam paginação disponível. Esquerda/direita em campos select/number altera valor; acima/abaixo permite sair.
- Destaque de foco distinto de seleção de item. Mouse e teclado seguem handlers existentes. Não altera mecânicas, dados ou chaves de save.
- Escopo: cidade, bolsa, bancada, mercado, diário e manual. Combate, exploração, eventos e morte mantêm o controle anterior.
## Validação
CI C52 roda a suíte do motor e testes geométricos, compila o Reforged e executa regressão de quatro viewports, com controle virtual via navigator.getGamepads para abrir/fechar manual e inventário, e igualdade integral do save normalizado. Capturas e candidata são artefatos; nenhuma publicação automática.
## Limites
Teste de controle físico, operações completas de todos os menus, escrita em campos de busca com gamepad, combate espacial e conteúdos aninhados excepcionalmente longos continuam pendentes. A interface pode conter controles cortados que o novo navegador corretamente não alcança; estes exigem correção de layout, não ocultação.
