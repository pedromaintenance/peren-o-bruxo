# DG-07 — Estados persistentes e aplicação avançada (escopo provisório)

03/12/2026 · Base DG-06 00503195137faef204fda84afceecde197bfa455. Título original do pacote DG-07 do roadmap de 13 não recuperado; escopo provisório Alquimia avançada II, com CRAFT-D07/D14/D15/D42/D45, AQ-10/11/17/19–22 do roadmap de crafting. Nenhuma alteração de runtime, catálogo, save ou publicação.

## Fontes e fronteiras

- docs/roadmap-crafting-mecanicas-menus.md da main: cinco famílias distintas; elixires permanentes, bálsamos em itens; vampirismo pode levar a transformação; retificação deliberada apenas em Impuros, alta perícia. Propostas de limiar 65/75/85, técnica e instrumentos, dominância, custo e risco abertos.
- DG-03: 53 IDs, 11 grupos, 2 executores provisórios, 8 simuladores anteriores e 43 bloqueados. Nova matriz preserva todos os estados e deixa políticas de persistência, resistência, empilhamento, reversão e veículo nulas.
- DG-06: bancada de 2–4 tipos. Não converte instâncias DG-06 em consumíveis reais.
- Branch paralela feature/prealfa-alquimia-avancada-20261203, d8b85692faaf881a73723248392f5e0f2c457b90: documentação declara combate experimental com restauração, força/defesa, regeneração, paralisia, venenos em arma; elixir, bálsamo e purificação bloqueados. Não mesclada neste ciclo; nenhum novo executor sobreposto. Não se afirma que essa versão é a publicada.

## Modelo de laboratório

Instâncias sintéticas identificadas como qa-dg07-fixture, política explícita QA_ONLY. Cinco vias testadas: poção e tônico próprio, veneno outro ator, elixir próprio com confirmação e bálsamo em item do aplicador; não equivalem a vias definitivas de gameplay. Aplicação transacional integral, um preparado por transação; resistência de alvo fornecida pelo cenário, não fórmula. Falta de contrato, resistência, conflito, alvo inválido ou Impuro rejeitam operação sem consumo. Sem aplicação parcial, sem renovar/empilhar automaticamente. Não há efeito real sobre combate, atributos, HP, movimentação ou equipamento.

Estados temporários expiram na fronteira exata do tempo de QA fornecido; zero minutos não avança. Estado permanente não expira, apenas com autorização explícita da hipótese. Bálsamo permanece vinculado à identidade do item, não ao slot; equipamento encantado bloqueado salvo regra explícita. Não cria encantamentos ou desgaste. Estado progressivo de vampirismo registra três marcos sintéticos de 10/20/30 minutos para testar persistência; não muda espécie, dieta, mortalidade nem concede poder. Após último marco conserva registro e bloqueia exposição duplicada enquanto reversão não estiver definida. Nenhum tratamento ou transformação efetiva é implementado. O relógio é entrada de tempo transcorrido, não relógio do jogo. UI de condições é projeção filtrada; não expõe efeitos ocultos ou índice interno, não é tela implementada.

## Retificação

Compara requisitos hipotéticos 65/75/85 de Alquimia existente; técnica e instrumento obrigatórios no cenário. Exige identificação completa antes de propor efeito secundário (hipótese conservadora de QA). Pontuações externas sintéticas não são intensidades nem potência aprovada. Empate bloqueado; nenhuma retificação é executável, mesmo elegível, enquanto custo, risco e resíduo estiverem abertos. Classificador de efeitos remanescentes usa A2; é diagnóstico puro, sem remover efeito ou inventar subproduto. Não confundir compatibilidade com purificação.

## QA e próximos pontos

node tests/qa_dg07_estados.mjs: identidade dos 53 contratos, cinco vias, alvo, resistência, aplicação integral, idempotência, bloqueio de empilhamento, expiração, tempo zero, estado permanente, progressão e roundtrip JSON, sigilo, portas 65/75/85, empate e classificação remanescente; compara catálogo e árvore Phaser/prealfa ao commit-base. CI roda regressões DG-06, DG-05 e DG-03. Roundtrip não é save integrado. Sem build, playtest visual ou deploy. O próximo DG-08 é Escrita e conhecimento conforme captura do roadmap original; confirmar escopo e não renumerar por hipótese. A implementação real de estado, cura, permanência, potência, resistência, consentimento, tempo e retificação depende de revisão autoral.
