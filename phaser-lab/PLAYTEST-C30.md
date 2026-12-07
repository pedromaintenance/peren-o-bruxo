# Peren, o Bruxo — Pré-alfa C30 | Playtest humano
Candidata experimental, não lançamento público. Use uma pasta/origem de navegador de teste; exporte seu save atual antes de importar ou apagar qualquer dado. Para jogar o pacote dist, extraia todos os arquivos e sirva a pasta por HTTP local (por exemplo, python -m http.server 8000), então abra http://localhost:8000. Não abra index.html diretamente por file://. O cache offline é preparado após a primeira carga completa. Não compartilhe saves com dados que não queira divulgar.

## Identificação da sessão
- Commit / versão:
- Data, dispositivo, SO, navegador:
- Resolução e método de entrada (teclado, toque, Xbox físico):
- Começou save novo ou restaurou backup?
- Objetivo pessoal e estilo escolhido:

## Roteiro A — primeiros 30 minutos
- [ ] Novo jogo em Portomonte: compreender ouro, PV, PM, fome, descanso e relógio sem ajuda externa.
- [ ] Comprar alimento; consultar preço, quantidade, estoque e confirmação.
- [ ] Abrir bancada, estudar um ingrediente, testar mistura de dois ingredientes; experimentar combinação de três/quatro depois.
- [ ] Explorar Mürin, recolher recursos, observar uma criatura e decidir lutar ou recuar.
- [ ] Usar ataque, magia, defesa e poção quando necessário; verificar feedback, saque e tempo.
- [ ] Retornar à cidade, vender, comer, dormir, exportar e recarregar o progresso.

## Roteiro B — escolha de vida e progressão (60–90 minutos sugeridos)
- [ ] Começar em Portomonte, escolher um ofício (cozinha, curtume, alquimia, forja, joalheria ou escrita).
- [ ] Se necessário, viajar e treinar; registrar custo e dificuldade para descobrir a cidade correta.
- [ ] Aceitar contrato, obter insumos, fabricar após aceite, entregar; testar bloqueio de entrega repetida.
- [ ] Fazer rota comercial Thargrid–Garganta com prata, conferir resultado líquido.
- [ ] Investir em equipamento e reparar um exemplar desgastado; comparar desempenho.
- [ ] Visitar uma região mais perigosa e avaliar se o risco é legível antes de combater.
- [ ] Opcional: masmorra, vestígios e pesquisa; preservar regras de acesso e recompensa.
- [ ] Registrar se alguma atividade parece obrigatória, entediante ou desproporcionalmente lucrativa.

## Roteiro C — interface e compatibilidade
- [ ] Desktop: teclado, mouse, foco visível, voltar/fechar modais sem clique duplo.
- [ ] Android: toque, rolagem, orientação, telas estreitas; nenhum botão essencial cortado.
- [ ] Xbox físico: analógico, direcional, A/B/X/Y, gatilhos, desconexão/reconexão.
- [ ] Bancada alquímica: cima/baixo muda foco; esquerda/direita muda opção em seletor; A aciona botão; X troca estação; B fecha.
- [ ] Testar offline depois de carregamento completo; reabrir e conferir persistência.
- [ ] Exportar e restaurar backup deliberadamente; não apagar save clássico.
- [ ] Repetir uma ação de cada sistema após recarga, sem duplicar recompensas.

## Registro de defeito
Identificador / prioridade (P0 perda de save ou bloqueio total; P1 fluxo essencial quebrado; P2 desvio jogável; P3 estética).
Passos exatos, resultado esperado, resultado obtido, frequência, captura de tela opcional, commit, dispositivo, save novo/restaurado. Não enviar automaticamente nada. Separar sugestão de balanceamento de bug funcional.

## Avaliação
Dar notas 1–5 para compreensão inicial, exploração, combate, alquimia, economia, navegação e vontade de continuar. Registrar tempo até primeira decisão significativa, até primeira preparação e até primeira renda. Identificar três momentos de prazer/frustração.

Gate de publicação: CI integral aprovado, nenhum P0/P1 sem solução ou aceitação explícita, validação humana desktop/toque/Xbox/offline documentada, revisão dos riscos e aprovação do autor. A aprovação automatizada não substitui playtest real.
