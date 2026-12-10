# Peren, o Bruxo — Roadmap de desenvolvimento

> **Índice atualizado para continuidade em 03/11/2026 (BRT); histórico das releases iniciado em 21/10/2026.** Documento de acompanhamento das próximas entregas do jogo. Uma funcionalidade **implementada** não é necessariamente **publicada**, **validada** ou **aprovada artisticamente**.
>
> O plano detalhado original do Phaser permanece em [`docs/01-roadmap.md` na branch de desenvolvimento](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/01-roadmap.md). Este arquivo é o **índice executivo** mantido na `main`.

## C64 — Mesa de preparo e bolsa de reagentes (10/12/2026)

**Estado de publicação:** Alpha 1 C60 confirmada; C63 não foi promovido (659 testes e regressões anteriores passaram, teste visual de serviços falhou). C64 incorpora a correção do empacotamento da pele C63 pelo Vite, sem mascarar a falha anterior.

**Entrega C64:** quatro encaixes visuais, bolsa de reagentes paginada e pesquisável, cartas com nome, símbolo, quantidade e apenas propriedades descobertas; filtro pelo mesmo conjunto de opções canônicas de cada encaixe, exclusão dos outros selecionados, limpar/cancelar, controle por teclado/toque/Xbox virtual, foco isolado no seletor. Nomes neutros I–IV: a ordem não cria papéis alquímicos fictícios. Mantém os selects como adaptadores internos, sem nova transação, efeito ou schema. Linguagem da oficina, paleta e feedback revisados; detalhes de custo/tempo preservados. Símbolos provisórios; não são sprites individuais aprovados. Sem drag-and-drop. Testes unitários de privacidade/estoque/filtro e Chromium nas quatro resoluções, mais regressões urbanas, combate, recuperação e offline. Publicar somente após gates e verificar VERSION.txt.

| Ciclo | Próxima entrega | Aceite |
|---|---|---|
| C64 | Mesa de preparo e bolsa de reagentes | Seleção visual sem regressão, versão pública identificada |
| C65 | Inventário e comércio: identidade de RPG | Cards de itens, navegação, detalhes de estoque/valor e comparação; sem alteração de economia |
| C66 | Jornada inicial e progressão | Primeira sessão compreensível, sandbox preservado |
| C67 | Conflitos e escolhas na Carcaça | Lore validada, consequências no motor existente |

## C63 — Refinamento visual: serviços e crônicas de Portomonte (08/12/2026 BRT)

C62: distribuição Alpha 1 confirmada no Pages; jogador confirmou carregamento da nova interface. C63: feedback direto do jogador sobre aspecto visual da tela de serviços. Implementação real em CSS, não mockup. Arte existente de Portomonte no cabeçalho, identidade bronze/verde-mar, serviços em cartões com iconografia decorativa no desktop, botões, tipografia, contraste, paginação e marca C63. Sem alterações de economia, contratos ou save. Validação: quatro viewports de serviços, todos os botões paginados, nenhum scroll de documento, save idêntico na consulta; regressão completa de cidade, menus, combate, offline/recuperação, manifesto. Distribuição isolada condicionada aos gates; status público por VERSION.txt.

**C64:** playtest visual, responsividade e refinamento dos demais menus, priorizando feedback real e preservação de todas as ações. **C65:** onboarding e progressão. **C66:** política e narrativa.

## Reforged — C62: entrega desbloqueada (07/12/2026 BRT)

**Fato verificado:** C60 integralmente aprovado (659/659 testes, oito verificações de resolução, offline e recuperação; Actions #47964064941). O pacote `reforged-alpha1-c60-candidata` (artefato #16124073474, SHA de origem `37e6d8319edc95de5ace5711df2f8c9cf6b8a967`) foi obtido e os 125 arquivos foram conferidos contra seu manifesto SHA-256. Na abertura do C62, produção permanecia C50 e o workflow C61 aguardava runner. Logo o problema observado é de entrega, não ausência das funcionalidades.

**Decisão:** não exigir novo build para publicar o pacote já aprovado. C62 verifica a conclusão, a identidade do artefato e o manifesto, prepara staging e promove somente `reforged/` e `ROADMAP.md` se a base C50 permanecer intacta. Qualquer alteração concorrente interrompe a promoção. O pacote C60 é imutável; C62 modifica a entrega, não o código de gameplay. A publicação só é confirmada após verificar VERSION.txt público. Não confundir job enfileirado com publicação concluída.

| Próximo ciclo | Escopo | Critério |
|---|---|---|
| C62 | Entrega Alpha 1 e desbloqueio do playtest | Distribuição efetiva e versão identificada; fallback: ZIP validado |
| C63 | Playtest e correções P0/P1 | Reproduzir problemas em dispositivos reais; medir fluidez e garantir controles/save |
| C64 | Identidade visual e sinalização urbana | Validar assets, feedback e legibilidade |
| C65 | Onboarding e progressão | Primeira sessão compreensível sem limitar sandbox |
| C66 | Política e narrativa | Escolhas e consequências coerentes com lore aprovada |

[Roteiro de playtest C61](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/reforged-release-c61-20261207/phaser-lab/PLAYTEST-C61.md) · [Pacote Alpha 1 aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/47964064941/artifacts/16124073474).

## Reforged — Alpha 1: operação de lançamento (C61, 07/12/2026 BRT)

**Estado verificado ao iniciar C61:** produção na `main` ainda distribui C50 (`source_commit=76f57a68ad4e553c45835e704547dacdbad45eb1`). C59 aprovado: 655 testes unitários, 4 viewports urbanos, 4 viewports de menus/combate e integridade do pacote (Actions #47963421920). C60 passou testes unitários e build; resultado de navegador ainda pendente naquele momento. Não confundir candidata, staging, publicação e playtest humano.

| Ciclo | Escopo | Critério/estado |
|---|---|---|
| C51–C54 | Interface sem scroll, controle, grimório e combate | Suíte integrada aprovada |
| C55–C59 | Portomonte, NPCs, interiores, horários e mural | C59 aprovado |
| C60 | Segurança de save, recuperação, offline e pacote | Homologação integrada em andamento |
| C61 | Operação Alpha 1, manifesto, staging e publicação isolada | Candidata versionada; promover apenas após todos os gates; verificar VERSION.txt no Pages |
| C62 | Playtest e correções P0/P1 | Testes reais em Android/iOS/desktop/Xbox; reproduzir falhas e medir desempenho |
| C63 | Direção artística e sinalização urbana | Assets e legibilidade aprovados, sem comprometer navegação |
| C64 | Onboarding e progressão | Primeira sessão compreensível sem ajuda; preservar sandbox |
| C65 | Aprofundamento político e narrativo | Lore e escolhas com consequências aprovadas; não inventar filiações |

**Gates de publicação C61:** todos os testes unitários, build, oito cenários Chromium de resolução, recuperação/offline, verificação de manifesto, alteração restrita a `reforged/` e este roadmap na distribuição; base de produção fixada, rollback pelo SHA anterior e confirmação de `VERSION.txt` público. Não limpar armazenamento do navegador. [Roteiro de playtest](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/reforged-release-c61-20261207/phaser-lab/PLAYTEST-C61.md).

## Continuidade de game design — Crafting e menus Phaser [03/11/2026]

**Roadmap específico (documento diretor da UX e das mecânicas de crafting):** [`docs/roadmap-crafting-mecanicas-menus.md`](docs/roadmap-crafting-mecanicas-menus.md).

**Decisão canônica atualizada — Emenda A2 (03/11/2026):** **nem toda mistura multiefeito é Impura**. **Incompatibilidades de efeitos** geram **Impuro** (ex.: Aumentar Carisma + Diminuir Força); **sinergias reconhecidas** produzem combos com identidade própria (ex.: Aumentar Carisma + Aumentar Ilusão → **Poção da Fada**); efeitos compatíveis sem sinergia nomeada usam o nome do **efeito mais intenso**, com os demais na descrição e **sem Impuro** (ex.: Aumentar Força + Resistência à Eletricidade). A fabricação é sempre a **interseção normal de ingredientes**, sem receita especial; nenhum efeito é perdido. Purificar Impuros continua exigindo grande habilidade alquímica. Consulte a [Emenda A2 da Constituição](docs/constituicao-design-v1.md), o [roadmap de mecânicas — seção 14](docs/roadmap-crafting-mecanicas-menus.md), o [roadmap do agente de curadoria](docs/curadoria-itens-consistencia-carcaca.md) e o [catálogo de combos para arte/animação futura](data/catalogo-combos-alquimicos.json). **Tudo documentado; não implementado nem publicado.**

**Ciclo de sinergias — carteira de avaliação (03/11/2026):** adicionados **8 candidatos não aprovados** ao [catálogo de combos](data/catalogo-combos-alquimicos.json), com IDs de efeitos, exemplos materialmente viáveis, justificativas e propostas de animação. A [seção 15 do roadmap de crafting](docs/roadmap-crafting-mecanicas-menus.md) define critérios de sinergia e UX de descoberta (**CRAFT-D18/D19**, **AQ-28–AQ-32**); o [roadmap do agente de curadoria](docs/curadoria-itens-consistencia-carcaca.md) tem a fila de revisão e o contrato de proveniência/arte. **Apenas a Poção da Fada permanece combo aprovado.** Nenhum nome candidato, sprite ou bônus foi introduzido no gameplay.

**Descoberta de combos e Caderno do Bruxo (design UX):** [especificação v1.0](docs/ux-descoberta-combos-caderno-v1.md) e [protótipo navegável isolado — PR #95, draft](https://github.com/pedromaintenance/peren-o-bruxo/pull/95). Conceito: a produção normal reconhece sinergias **aprovadas** e descobertas pelo personagem, registra cada `comboId` uma única vez no save Phaser futuro e expõe `Alquimia → Combos Descobertos`, preservando privacidade de propriedades ocultas; candidatos editoriais não aparecem. Backlog `CRAFT-D20–D23`, testes `UX-C01–UX-C10`. **Somente projeto de interface: sem save real, motor alterado, arte oficial nova ou promoção ao Pages.**

**Múltiplas sinergias (UX em revisão):** [especificação de Caderno v1.1](docs/ux-descoberta-combos-caderno-v1.md#8-extensão-de-design-v11--várias-sinergias-na-mesma-mistura-03112026) e [roadmap de mecânicas, seção 17](docs/roadmap-crafting-mecanicas-menus.md). A [PR #95](https://github.com/pedromaintenance/peren-o-bruxo/pull/95) tem dois cenários adicionais de **QA fictício** para reconhecimento simultâneo e precedência de **Impuro**; **somente a Poção da Fada é combo canônico**. O trabalho mantém assinaturas múltiplas por um único lote e apresenta alternativas de título sem aprovar supercombos. Requisitos `CRAFT-D24–D26`, testes `UX-C11–C17`. **Documentação e protótipo isolado; jogo, saves e arte intactos.**

**Estudo de conhecimento no Impuro (UX v1.2):** [especificação, seção 9](docs/ux-descoberta-combos-caderno-v1.md), [roadmap de mecânicas, seção 18](docs/roadmap-crafting-mecanicas-menus.md) e [handoff para curadoria](docs/curadoria-itens-consistencia-carcaca.md). Hipótese: distinguir **sinergia reconhecida num Impuro** de **primeiro preparo compatível** da mesma sinergia. Um Impuro não vira poção especial por ter uma assinatura; a descoberta pode persistir sem remover efeitos, mas a política requer decisão expressa. **15 testes do classificador isolado passaram**, com catálogo real e casos QA sintéticos, na [PR #95](https://github.com/pedromaintenance/peren-o-bruxo/pull/95). Novos itens `CRAFT-D27–D29` e `UX-C18–C23`. **Sem mudança no motor Phaser, saves, catálogo ou Pages.**

**Dominância dos efeitos (estudo v1, 03/11/2026):** [relatório detalhado](docs/estudo-dominancia-alquimica-v1.md), [roadmap de mecânicas, seção 19](docs/roadmap-crafting-mecanicas-menus.md), [protótipo comparativo isolado — PR #96, draft](https://github.com/pedromaintenance/peren-o-bruxo/pull/96). Três **hipóteses não canônicas**: soma de todas as fontes, soma das duas maiores ou intensidade da maior fonte. Exemplo real de Carapaça + Betta + Garras produz **Força II+II+II** e **Constituição III+II**; M1 aponta Força, M2/M3 Constituição. Outro teste mostra empate no M3. **Índices não são potência final**; combos aprovados e Impuro prevalecem, sem efeitos apagados. **15/15 testes de lógica** em V8 e **7/7** checks do painel com DOM simulado; faltam decisão autoral, browser físico e CI Node. Requisitos `CRAFT-D30–D34`, aceite `DOM-Q01–Q10`. **Não integrado ao Phaser, não mesclado e nenhuma alteração do catálogo.**

**Terceira e quarta fontes (estudo 03/11/2026):** [relatório de contribuição marginal](docs/estudo-fontes-adicionais-alquimia-v1.md), [roadmap de mecânicas, seção 20](docs/roadmap-crafting-mecanicas-menus.md), [handoff de curadoria](docs/curadoria-itens-consistencia-carcaca.md), [PR #97 — painel offline e testes (draft)](https://github.com/pedromaintenance/peren-o-bruxo/pull/97). Constatou-se com ingredientes reais que fontes extras podem **reforçar efeitos**, **ativar outros efeitos** ou **introduzir consequências negativas**. O efeito negativo **não** torna um preparado Impuro sem incompatibilidade aprovada. Foram comparadas **F0–F4**, hipóteses para papel da contribuição excedente; **F4 (registrar origens sem bônus) é apenas a prioridade experimental**, não potência/duração/estabilidade aprovadas. **16/16** testes V8 e **10/10** verificações do HTML em DOM simulado, com 35 atributos de 11 amostras sincronizados à curadoria. Nenhuma mudança no Phaser, clássico, save, ingredientes ou receitas. Requisitos `CRAFT-D35–D39`, aceites `SRC-Q01–SRC-Q08`. **Sem merge ou publicação da interface como jogo.**

**Taxonomia dos 53 efeitos (05/11/2026):** [relatório integral](docs/taxonomia-53-efeitos-alquimicos-v1.md), [roadmap das mecânicas, seção 21](docs/roadmap-crafting-mecanicas-menus.md), [handoff do agente de curadoria](docs/curadoria-itens-consistencia-carcaca.md) e [PR #98 — catálogo JSON + painel de revisão offline (draft)](https://github.com/pedromaintenance/peren-o-bruxo/pull/98). Revisados os **53 IDs dos 111 ingredientes**, organizados em **11 grupos semânticos propostos**; nomes/fontes/intensidades I–III continuam dados da curadoria, enquanto alvos, temporalidade, potência, duração, resistência e empilhamento permanecem **ABERTOS**. **Vampirismo deve permitir transformação com o tempo** (decisão histórica canônica preservada, sem estágios numéricos definidos). A PR registra **17/17 testes V8** de integridade e **13/13 checagens de UI** em DOM simulado. O painel oferece notas por efeito, exportação/importação JSON, **sem aprovação automática**. Requisitos `CRAFT-D40–D45`, critérios `SEM-Q01–Q10`. **Sem mudança no motor, ingredientes, saves, arte ou jogo publicado.**

**Saúde/Magia — contrato de recursos (05/11/2026):** [relatório de dano, restauração, capacidade e regeneração](docs/estudo-recursos-alquimicos-v1.md), [roadmap de mecânicas, seção 22](docs/roadmap-crafting-mecanicas-menus.md), [handoff de curadoria](docs/curadoria-itens-consistencia-carcaca.md) e [PR #99 — simulador/JSON/painel isolados (draft)](https://github.com/pedromaintenance/peren-o-bruxo/pull/99). Dez IDs estudados com **31/31 testes V8** e **14/14 checagens de UI em DOM simulado**. Evidência importante: `game.js` legado trata `Regenerate Health/Magicka` como **cura/MP imediatos**, igual a `Restore`; distinguir regeneração por tempo requer migração explícita. Permanecem **ABERTAS** ordem de dano/cura, comportamento do valor atual ao alterar máximo, `diminuir_magia` (máximo vs eficácia), unidade e empilhamento da regeneração, PV zero, aplicação/alvo, efeitos ocultos, custo, potência e expiração. Magnitudes do painel são **somente testes**, não derivadas de intensidades I–III. Requisitos `CRAFT-D46–D52`, aceites `REC-Q01–Q10`. **Não tocou clássico, Phaser, curadoria, receitas ou saves.**

**Aplicação contextual de preparados (07/11/2026):** [estudo de uso em combate/exploração/descanso](docs/estudo-aplicacao-contextual-alquimia-v1.md), [roadmap de mecânicas, seção 23](docs/roadmap-crafting-mecanicas-menus.md), [handoff de curadoria](docs/curadoria-itens-consistencia-carcaca.md) e [PR #100 — transação em memória + painel HTML (draft)](https://github.com/pedromaintenance/peren-o-bruxo/pull/100). **3 contextos × 5 famílias = 15 cenários de decisão**, sem novos usos aprovados. **37/37 testes de lógica V8** e **15/15 checagens do painel com DOM simulado**; Node CI, browser, Phaser e dispositivo real pendentes. **Risco crítico:** o motor de combate Phaser já diminui `battle.potions` e `progress.js` reconcilia o saldo no fim; um executor adicional que também debite a mochila pode cobrar duas vezes. O inventário da branch de transição é somente leitura. A PoC bloqueia efeitos não implementados, alvos/rotas sem aprovação, Tônicos de duração, Bálsamos, legado e descanso automático, preservando sigilo e ID de transação. Requisitos `CRAFT-D53–D60`, aceites `CTX-Q01–CTX-Q12`. **Sem alterações de gameplay, curadoria, saves, receitas, arte ou Pages.**

**Pré-alfa sem retrocompatibilidade de saves + uso real de preparados (07/11/2026):** **Decisão canônica do criador:** [Emenda S1](docs/constituicao-design-v1.md) — migrações/compatibilidade com partidas anteriores **adiadas**; reset e nova partida após mudanças estruturais são permitidos, sem apagar armazenamento do usuário automaticamente. **Nova vertical slice implementada (ainda isolada):** [PR #101](https://github.com/pedromaintenance/peren-o-bruxo/pull/101), contra `transition/phaser-only-m0-20261030`. O combate Phaser permite selecionar um preparado criado pela bancada, aplicar provisoriamente `restaurar_saude` (+24 PV QA) e `restaurar_magia` (+12 PM QA), consumir sua instância **no estado de batalha**, e reconciliar o restante com o progresso em vitória/fuga/derrota. Misturas com efeitos sem execução não consomem frasco; turno de combate não cobra ação diária. **CI de verdade aprovado:** [testes Node + build Phaser/Vite + smoke Chromium, success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/42423874692). Ainda faltam playtest e merge autorizado. Próximos gates: calibrar potências, uso em exploração e vias próprias para as demais famílias. **Nenhuma alteração publicada no jogo clássico ou Pages.**

**CI final da PR #101 (07/11/2026):** [build, testes Node e smoke Chromium: success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/42424319985), commit de gameplay `260c863fd8f5`; 21 testes novos do executor + 15 testes da ponte de progresso, incluindo percurso real de Flor Azul/Asa de Borboleta e Flor Vermelha/Chapéu Branco. A branch usa **chave de save nova**, sem apagar saves antigos. [Roteiro de playtest](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/prealfa-consumo-preparados-combate-20261107/phaser-lab/PRE-ALFA-PREPARADOS-PLAYTEST.md). **PR #101 draft, sem merge, sem Pages.**

**Uso de preparados na exploração + vias de Veneno (07/11/2026):** [PR #102 (draft; baseada na PR #101)](https://github.com/pedromaintenance/peren-o-bruxo/pull/102), [estudo técnico](docs/estudo-venenos-uso-exploracao-prealfa-v1.md), [roadmap de crafting, seção 25](docs/roadmap-crafting-mecanicas-menus.md). **Implementado em branch não publicada:** inventário exibe frascos de `alchemy.preparations` e permite uso fora do combate com ledger por ID, 24 PV/12 PM **somente de playtest**, sem ações diárias nesta hipótese. Botão **⚗ BOLSA**, tecla **I** e Xbox **Y** abrem inventário em campo, pausam e retomam a floresta. **Venenos apenas pesquisados:** lançar, impregnar arma, administrar; nenhum dano/resistência/consumo aprovado. **CI Node + Phaser/Vite + dois smokes reais Chromium: [sucesso #42425972550](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/42425972550)**, 19 novos testes de exploração e 12 de Venenos. Requisitos `CRAFT-D66–D70`; branch ainda **sem merge/Pages**. Migração de saves continua adiada pela Emenda S1.

**Fontes de autoridade:** [Constituição de Design v1.0](docs/constituicao-design-v1.md) (aprovada), [auditoria alquímica atual](docs/auditoria-alquimia-peren.md) (dados/decisões curatoriais) e [plano técnico de alquimia e gameplay](docs/plano-alquimia-gameplay-v1.md) (execução, testes e integração). O roadmap específico diferencia **CANÔNICO / PROPOSTA / ABERTO / PROTÓTIPO / ENTREGUE**, apresenta os requisitos `CRAFT-D01`–`CRAFT-D60`, cenários de aceite `AQ-01`–`AQ-32`, `UX-C01`–`UX-C23`, `DOM-Q01`–`DOM-Q10`, `SRC-Q01`–`SRC-Q08`, `SEM-Q01`–`SEM-Q10` e `REC-Q01`–`REC-Q10` e `CTX-Q01`–`CTX-Q12` e instruções de handoff entre conversas.

- **Direção aprovada:** interface `Ofício → família/tipo → efeito/projeto → ingredientes → resultado`, **sem listas planas**. Em alquimia, cinco famílias: **Poções** (atributos positivos), **Venenos** (negativos), **Tônicos** (magia especial temporária), **Elixires** (permanente) e **Bálsamos** (aplicáveis em itens, não consumíveis). Efeitos conhecidos mas indisponíveis ficam atenuados; disponíveis, iluminados; desconhecidos não são revelados.
- **Direção aprovada:** estudar ingredientes, produzir por efeito conhecido **ou experimentar livremente**, inclusive sem conhecer propriedades; com 3+ tipos, cada efeito requer **duas fontes distintas**. Misturas com benefícios e malefícios preservam **todos** os efeitos compartilhados. As receitas especiais de outros ofícios continuam disponíveis em navegação hierárquica.
- **Questões de design em aberto:** descoberta e curadoria de novos combos/sinergias, comparação de intensidades (M1/M2/M3), contribuição da terceira e quarta fontes (F0–F4), critério para eleger o maior efeito, desempates, técnicas/custos e limiar da purificação, fórmula de potência, duração, custos de estudo/falha, extensão de 2 para até 4 ingredientes na interface, aprovação da taxonomia semântica proposta dos 53 efeitos, efeitos persistentes/transformações, uso de preparados, metodologia dos outros ofícios e comércio. **Proposta não é regra automaticamente aprovada.**
- **Estado técnico:** primeira bancada e motor de dois ingredientes estão na [PR #94](https://github.com/pedromaintenance/peren-o-bruxo/pull/94) em *draft*; não foram mesclados nem publicados. Um registro de mistura no save **ainda não** é um objeto utilizável em inventário. A `main` contém o bundle Pages anterior. **Clássico congelado; não migrar saves clássicos nesta pré-alfa.**
- **Próximos gates:** resolver D04/D05/D06 (combinação 2–4 tipos, preparado utilizável e 53 efeitos), D16/D17 (classificação de incompatibilidades, sinergias e catálogo visual); fechar semântica de Elixires/Bálsamos; integrar inventário, exploração, combate, controles e QA; publicar prévia Phaser isolada somente após testes e aprovação pertinente. **Este ciclo alterou apenas documentação.**

**Ordem para retomar o trabalho:** Constituição → roadmap específico → contrato de bancada da PR #94 → plano técnico → auditoria curatorial na `main` → código e testes da branch. As seções históricas abaixo continuam válidas como registro de versões **anteriores**, não substituem esta direção vigente.

---

## Onde jogar e como o projeto está organizado

| Produto | Endereço | Estado |
| --- | --- | --- |
| **Peren clássico (HTML/JS)** | [Peren, o Bruxo](https://pedromaintenance.github.io/peren-o-bruxo/) | Publicado; referência estável, não substituir automaticamente |
| **Phaser M1h-F — protótipo** | [Jogar na Floresta de Mürin](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) | Testável no Pages; **experimental**, save e cache próprios |
| **Ateliê M1h-F** | [Comparar animações](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/review.html?art=m1hf) | Teste visual dos três monstros |
| **Bancada de Teste M1h-F.6** | [Teste de Campo (Android / PWA / Xbox)](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/teste.html) | PR #32 mesclada na `main`; propagação e QA do Pages a verificar | 
| **Código-fonte M1h-F** | [PR #24](https://github.com/pedromaintenance/peren-o-bruxo/pull/24) | Aberta em *draft*, sobre a [PR #23 M1h-E](https://github.com/pedromaintenance/peren-o-bruxo/pull/23) |
| **Publicação Pages** | [PR #25](https://github.com/pedromaintenance/peren-o-bruxo/pull/25) · [Hotfix #26](https://github.com/pedromaintenance/peren-o-bruxo/pull/26) | Publicações estáticas isoladas dentro de `phaser-demo-m1hf/` |

**Nunca confundir merges:** a pasta `phaser-demo-m1hf/` na `main` é um **bundle compilado**; as modificações de motor, assets e testes permanecem na PR de fonte #24. O jogo clássico, `phaser-demo/` e o protótipo M1h-F têm responsabilidades distintas.

## Status e regra de aceite

- **Concluído — publicado:** código e assets estão acessíveis no Pages, com testes automatizados verdes.
- **Implementado — em validação:** código existe e tem testes, mas pode não estar ainda no Pages ou depende de revisão.
- **Pendente:** sem entrega verificável; não marcar como concluído porque uma imagem, mockup ou documento menciona a funcionalidade.
- **Aprovação final:** exige revisão artística e teste em dispositivo físico, além do CI. O CI em Chromium não equivale a playtest manual Android.

## Escopo criativo — um único Modo Livre [DIRETRIZ DO CRIADOR · 21/10/2026]

**Produto:** `Peren, o Bruxo — Mercador da Carcaça` é **um único sandbox** com comércio, exploração, ofícios, magias, encontros e progressão própria. O clássico e a prévia Phaser são **builds** em estágios distintos de desenvolvimento do mesmo jogo, **não** Modo Livre versus Modo Campanha.

**Lore e personagem:** [dossiê integral preservado](lore/peren/Dossie_Peren_Kerrhylon_RPG_Carcaca.json) · [guia de adaptação conceitual](lore/peren/ADAPTACAO_AO_JOGO.md) · [arte oficial de Peren](lore/peren/ASSETS_OFICIAIS.md). A campanha D&D já jogada serve para compreender o protagonista, a mitologia, a geografia, as relações e a estética. **Não existe reencenação jogável da campanha**, missões obrigatórias em Eldroth, segundo save narrativo ou progressão de nível 7.

| ID | Prioridade | Direção autorizada | Situação |
| --- | --- | --- | --- |
| **L-REF** | P0 | Preservar o dossiê da mesa como referência conceitual, sem transformá-lo em objetivo automático | **Mantido** em `lore/peren/`; 21 marcos de RPG documentados, não jogáveis |
| **L-VISUAL** | P1 | Peren oficial: caminhada saudável corrigida, ferida e coleta específica de ervas no único Modo Livre | **v5 publicada na `main`** — [PR #61](https://github.com/pedromaintenance/peren-o-bruxo/pull/61), [CI de arte aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39650331226), [CI do Modo Livre aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39650331189) e [Pages publicado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39650611684). Ervas (`sprite='herb'`) têm animação exclusiva 4×4; cogumelos ficam genéricos. Cam. ferida v4 e 112 quadros não relacionados preservados. QA físico ainda pendente |
| **L-WORLD** | P1 | Enriquecer o sandbox com povos, lugares, facções e mistérios inspirados na Carcaça | **Planejar** conteúdo emergente/opcional, sem copiar linearmente cenas de mesa |
| **L-GAMEPLAY** | P0 | Priorizar mapa, comércio, ofícios, inventário, progressão, encontros, UX, PWA e estabilidade | **Retomado** como direção do projeto |
| **L-CORRECAO** | P0 | Remover seletor Livre/Campanha e páginas jogáveis da campanha paralela | Correção em revisão de código; histórico original recuperável no Git |

**Descontinuação dos protótipos:** PRs [#47](https://github.com/pedromaintenance/peren-o-bruxo/pull/47) a [#54](https://github.com/pedromaintenance/peren-o-bruxo/pull/54) haviam criado uma segunda experiência por erro de interpretação. As telas, scripts e dados de missão duplicados são retirados do produto atual; seus commits são mantidos na história do repositório. A arte oficial e o dossiê **permanecem**. O `peren_campanha_v1` do experimento antigo **não será apagado no navegador, lido, convertido ou mesclado** com o save da experiência livre.

**Integridade:** manter `peren_carcaca_save_v1`, `peren_phaser_save_m1d_v1` e `peren_phaser_save_m1hf_preview_v1` intactos. O Diário mostra apenas a aventura efetivamente vivida no sandbox. Nenhum conteúdo do RPG de mesa deve criar recompensa, missão completada, taxa, XP ou progresso automático. Atualizar PWA sem limpar os dados do site.

## Prioridade imediata — M1h-F.2 (robustez e UX)

| ID | Prioridade | Item e critério de aceite | Estado |
| --- | --- | --- | --- |
| F2-01 | P0 | Encerrar vitória, derrota e fuga sem travar; XP/loot registrados só uma vez; voltar à floresta e continuar após reload | **Publicado** — [PR #26](https://github.com/pedromaintenance/peren-o-bruxo/pull/26). [11 cenários de navegador passaram](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38835950801) |
| F2-02 | P0 | Relatórios de erros no próprio protótipo, exportados pelo jogador **voluntariamente**; somente metadados técnicos, **sem exportar inventário, save completo, jornal ou seed** | **Publicado no Pages (M1h-F.2)** — [PR #27](https://github.com/pedromaintenance/peren-o-bruxo/pull/27), [QA online](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38838431413) |
| F2-03 | P1 | Retrato de encontro coerente com `?art=m1hf`, e resumo antes de confirmar XP, ouro e item reais da criatura | **Publicado no Pages (M1h-F.2)** — [PR #27](https://github.com/pedromaintenance/peren-o-bruxo/pull/27), [QA online](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38838431413) |
| F2-04 | P1 | Feedback de vitória visível depois de voltar ao mapa, sem ser sobrescrito pelo próximo frame do HUD | **Publicado no Pages (M1h-F.2)** — [PR #27](https://github.com/pedromaintenance/peren-o-bruxo/pull/27), [QA online](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38838431413) |
| F2-05 | P0 | Reproduzir vitória, derrota, fuga, clique duplicado e erros de interface; confirmar isolamento de saves em **390×844** e **1280×800** | **11 cenários passaram no Pages** (6 vitórias + 5 cenários de resiliência), em 390×844 e 1280×800. CI contínuo permanece obrigatório — [execução online](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38838431413) |
| F2-06 | P0 | Confirmar PWA/Pages em **Android físico**: navegação, controle touch, reload, modo avião, atualização de SW, desempenho e preservação do save | **Pendente de playtest real** |

### Entrega F2 — definition of done

- Testes Node, Vite e Playwright passando **no build candidato**, inclusive conclusão de combate e importação/exportação do save de teste.
- Revisão na rota pública com os arquivos corretos (não apenas em `localhost`).
- Nenhuma modificação de `peren_carcaca_save_v1` ou `peren_phaser_save_m1d_v1`. A prévia usa `peren_phaser_save_m1hf_preview_v1`.
- Service worker e manifesto permanecem dentro do diretório `phaser-demo-m1hf/`; atualização não apaga caches de outros jogos.
- Registrar o resultado do playtest manual ou a pendência correspondente. **Não limpar dados de navegador como etapa padrão de atualização.**
- Código-fonte na PR #24; publicar **somente** o bundle isolado por PR de release (ex.: `release/phaser-m1hf2-pages`) → `main`, após comparar o diff e confirmar que apenas `phaser-demo-m1hf/` mudou.

## Release M1h-F.2 — entregue no Pages

- **Pacote publicado:** [PR #27](https://github.com/pedromaintenance/peren-o-bruxo/pull/27), contendo apenas alterações em `phaser-demo-m1hf/`; o jogo clássico segue separado.
- **QA no endereço público:** [GitHub Actions (success)](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38838431413). Incluiu as três criaturas, seis vitórias completas (dois tamanhos), cinco cenários de resistência, save/reload e botões de diagnóstico.
- **Melhorias visíveis:** retratos M1h-F nos encontros; saque/XP/moedas da tabela real de monstros na tela de desfecho; mensagem de recompensa preservada ao voltar à floresta; aviso de versão correta na cidade.
- **Suporte a bugs:** copiar/baixar relatório JSON com metadados técnicos limitados; sem envio automático nem exportação do save completo. O jogador decide se compartilha o relatório.
- **Pendente:** verificação em Android físico, offline/PWA instalada, desempenho e aprovação artística. Portanto, **a prévia está publicada, mas não é uma release definitiva do Phaser**.
- **Acesso:** [jogar M1h-F.2](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [revisar arte](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/review.html?art=m1hf).

## M1h-F.3 — Comparação direta de arte e PWA offline [PUBLICADO · REVISÃO ARTÍSTICA PENDENTE]

- **Comparador visual `compare.html`**: dois atlas reais (M1h-E à esquerda e M1h-F à direita), três criaturas de Mürin, sete ações sincronizadas, pausa, FPS, zoom e inspeção dos quatro quadros. **Estado: publicado no Pages**, pela [PR #28](https://github.com/pedromaintenance/peren-o-bruxo/pull/28); testes locais de Chromium e build passaram. A avaliação humana permanece pendente.
- **Parecer artístico voluntário**: checklist de silhueta a 1×, movimento, combate, identidade sombria, retrato e legibilidade, mais observações e escolha E/F. O usuário pode copiar ou baixar Markdown; sem gravar no `localStorage` e sem transmissão de dados.
- **Métricas técnicas**: comparação de quadros únicos e da proporção de pixels visíveis. Não substituem julgamento humano ou aprovação de estilo.
- **QA:** [comparador e PWA testados no Pages (success)](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38882157864), incluindo três criaturas × sete ações, dois tamanhos de tela (390×844 e 1280×800), navegação offline, saves preservados, seis vitórias e cenários de resiliência. O código dos testes permanece na [branch de fonte](https://github.com/pedromaintenance/peren-o-bruxo/tree/feature/phaser-m1h-f-free-assets/phaser-lab/scripts).
- **PWA offline: publicada e validada** — [PR #29](https://github.com/pedromaintenance/peren-o-bruxo/pull/29). Navegação usa a página HTML específica do cache antes do fallback do jogo; [testes de navegador offline no Pages passaram](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38882157864) para jogo, três criaturas, comparador, ateliê e bancada CC0, sem sobrescrever saves. **Ainda falta comprovação em Android físico**.
- **Gate final:** testar a página publicada, colher feedback humano e só então trabalhar no redesenho de cada criatura ou aprovar um atlas como padrão. **Nenhum sprite foi aprovado automaticamente.**

Documentação técnica: [docs/27-m1h-f-3-comparador.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/27-m1h-f-3-comparador.md).

## Próxima prioridade — Refinamento artístico por criatura (M1h-F.4 / M1i-A)

- [x] Três monstros de Mürin com **7 ações × 4 quadros** de atlas `256×448`, retratos `160×160` e assets gratuitos com origem rastreada; opção `?art=m1hf`.
- [x] Galho Infectado: base de vegetação CC0; raízes, galhos e seiva corrompida.
- [x] Fungo Violeta: base Kenney CC0; chapéu, micélio e esporos violetas.
- [x] Ettercap: poses Kenney CC0, múltiplos olhos, membros e carapaça retocados.
- [ ] Revisar a **legibilidade a 1× e 2×**, silhuetas, frames de ataque/sofrimento/morte, paleta escura e unidade estética de Mürin.
- [ ] Aprovar **em jogo**, não apenas por captura de atlas; corrigir quaisquer elementos que pareçam sprites de plataforma infantil.
- [ ] Revisar efeitos e retratos nas telas de encontro e combate, incluindo contraste em telas OLED e celulares pequenos.
- [ ] Auditar licenças/atribuição e transformação por arquivo; referências: [documentação dos assets M1h-F](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/26-m1h-f-audicao-kenney-cc0.md).
- [ ] Não fazer merge do novo padrão gráfico antes de aprovação explícita.

## M1h-F.4 — Resgate de save experimental [PUBLICADO · QA ONLINE APROVADO]

A versão M1h-F.4 está **publicada no Pages** via [PR #30](https://github.com/pedromaintenance/peren-o-bruxo/pull/30). A recuperação segura de saves danificados foi testada em Chromium **390×844** e **1280×800** [diretamente no site público](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38951388551). O jogo clássico e a demo estável permanecem separados.

| ID | Critério de aceite | Estado |
| --- | --- | --- |
| F4-01 | Se o save da prévia não abrir, mostrar tela de recuperação **sem excluir dados** nem iniciar Phaser com progresso inválido | **Publicado no Pages, QA aprovado** — PR #30 |
| F4-02 | Oferecer download do save bruto danificado antes de restaurar ou reiniciar; somente ação explícita e confirmação do jogador | **Publicado, teste de download e confirmação aprovado** — PR #30 |
| F4-03 | Validar backup Phaser v2 (até 2 MB), recusar arquivo inválido sem sobrescrever o anterior, evitar concorrência entre abas | **Publicado; validação de backup e conflitos passou no Pages** — PR #30 |
| F4-04 | Preservar `peren_carcaca_save_v1` e `peren_phaser_save_m1d_v1`; reset afeta somente `peren_phaser_save_m1hf_preview_v1` | **Publicado; isolamento das chaves comprovado no QA** — PR #30 |
| F4-05 | Testes Chromium em 390×844 e 1280×800: baixar original, restaurar, resetar, cancelar, simular conflito e retornar ao jogo | **Aprovado** — [build](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38951389055) e [QA online](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38951388551) |
| F4-06 | Playtest real Android: download TXT, importação JSON, PWA instalada, armazenamento indisponível/quota | **Pendente de teste físico** |

**Documentação de implementação:** [M1h-F.4 — resgate de save](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/28-m1h-f-4-resgate-save.md).

**Gate de publicação cumprido:** Node/Vite/Chromium verde, [PR #30](https://github.com/pedromaintenance/peren-o-bruxo/pull/30) modificou apenas 3 arquivos em `phaser-demo-m1hf/`, e o [QA online](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38951388551) repetiu combates, PWA offline, comparador e resgate. **A fonte da PR #24 permanece em draft**. Nenhum save real de jogador foi usado no QA.

## M1h-F.5 — Diário de Peren [PUBLICADO · QA ONLINE APROVADO]

Esta entrega dá significado aos acontecimentos de Portomonte e Mürin sem fabricar conteúdo narrativo, inventário, recompensas ou missões.

| ID | Entrega e critério verificável | Estado |
| --- | --- | --- |
| F5-01 | **Diário de Peren**, aberto a partir de Portomonte apenas na prévia M1h-F, com dia, nível, vitórias, ofícios e localização atuais | **Publicado** — [PR #31](https://github.com/pedromaintenance/peren-o-bruxo/pull/31) |
| F5-02 | Crônicas originais do save (até 90) e transações recentes (até 80), com nome real de item/monstro e revisão; não inventar horário nem contagem integral | **Publicado** — testes do modelo aprovados |
| F5-03 | Filtros Combates, Coletas, Ofícios, Comércio e Outros; busca insensível a acentos e caixa; acessível em celular e desktop | **Publicado**, [QA no Pages aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38957598003) em 390×844 e 1280×800 |
| F5-04 | Exportar o diário como Markdown `.md` **somente por iniciativa do jogador**; abrir, filtrar, baixar e fechar **não altera o save** | **Publicado**, download Markdown e isolamento das chaves confirmados no QA |
| F5-05 | Teclado Escape, foco acessível e controle Xbox B/Start para fechar, esquerda/direita para alternar aba; retorno seguro a Portomonte | **Publicado**, Escape e foco aprovados em Chromium; controle físico pendente |
| F5-06 | Repetir os testes de batalha, inventário, PWA offline e recuperação de save antes de publicar bundle isolado | **Aprovado** — [CI de build](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38957869361) + [QA online](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38957598003) |
| F5-07 | Teste **Android físico**: rolagem, busca com teclado virtual, exportação Markdown, instalação PWA e uso do controle real | **Pendente de playtest** |

**Fonte/documentação:** [docs/29-m1h-f-5-diario.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/29-m1h-f-5-diario.md) · [PR #24](https://github.com/pedromaintenance/peren-o-bruxo/pull/24).

**Gate de publicação cumprido:** [PR #31](https://github.com/pedromaintenance/peren-o-bruxo/pull/31), com apenas **4 arquivos em `phaser-demo-m1hf/`**; [CI do bundle aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38957869361); [QA online aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38957598003) para Diário, seis vitórias, resiliência, recuperação de saves, comparador e PWA offline. O código-fonte continua na PR #24 em *draft*. A arte não foi promovida automaticamente. **Playtest Android físico e gamepad real pendentes.**

## M1h-F.6 — Bancada de Teste de Campo [PUBLICADA NO REPOSITÓRIO · PLAYTEST FÍSICO PENDENTE]

Em 16/10/2026 foi mesclada a [PR #32](https://github.com/pedromaintenance/peren-o-bruxo/pull/32). O diff foi conferido: **somente** `phaser-demo-m1hf/index.html`, `phaser-demo-m1hf/demo-sw.js` e o novo `phaser-demo-m1hf/teste.html` foram alterados. **Não** substitui o jogo clássico nem modifica o motor, saves ou catálogos.

| ID | Entrega e critério de aceite | Estado |
| --- | --- | --- |
| F6-01 | Checklist responsivo com nove cenários (cidade, toque, combate, backup, diário, recuperação, PWA offline, Xbox e arte), marcação **Passou / Falhou / Não testado** | **Código publicado em `main`** — PR #32 |
| F6-02 | Copiar/baixar relatório Markdown mediante clique; sem envio, armazenamento local, coleta de save ou telemetria | **Implementado**; sintaxe JS e fluxos de marcação, cópia e download verificados em teste de DOM simulado |
| F6-03 | Link visível no rodapé de Portomonte; abrir jogo, comparador e ateliê em outra aba para preservar respostas não exportadas | **Implementado** — somente prévia M1h-F |
| F6-04 | Precache de `teste.html` e nova versão do cache de SW **com prefixo exclusivo M1h-F**, sem excluir caches de outros aplicativos | **Implementado** — resta validar modo avião em aparelho físico |
| F6-05 | Fonte do guia mantida em `phaser-lab/teste.html`, build isolado via `prepare-demo.mjs`, teste Node e documento técnico | **Implementado na branch fonte** — [docs/30-m1h-f-6-playtest.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/30-m1h-f-6-playtest.md) |
| F6-06 | CI de Node/Vite/Chromium e verificação da página publicada (inclusive offline), em 390×844 e 1280×800 | **Pendente de confirmação**; não declarar QA público aprovado somente porque houve merge |
| F6-07 | Android físico: touch, teclado virtual, downloads/cópia, PWA instalada, backup e controle Xbox físico | **Pendente de teste humano** |

**Abrir para teste:** [Jogar M1h-F](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [Bancada de Teste](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/teste.html).

**Regra para o usuário:** manter a bancada aberta em outra aba, preencher o formulário e exportar antes de recarregar/fechar (as respostas não persistem por decisão de privacidade). **Não limpar dados do site**; saves do jogo ficam no dispositivo. A bancada **não certifica** a instalação/PWA/arte: reúne evidência para avaliação.

## M1h-F.7 — Manual da Expedição e saneamento do QA de Portomonte [PUBLICADO · QA ONLINE APROVADO]

**Entregue em 16/10/2026** pela [PR #33](https://github.com/pedromaintenance/peren-o-bruxo/pull/33). Somente a prévia estática `phaser-demo-m1hf/` foi alterada (bundle JS/CSS, `index.html` e `demo-sw.js`); a [PR #24](https://github.com/pedromaintenance/peren-o-bruxo/pull/24) de fonte continua em *draft*. O Peren clássico e a demo M1d permanecem separados.

| ID | Entrega / critério de aceite | Estado |
| --- | --- | --- |
| F7-01 | Corrigir teste de Portomonte antes quebrado por contagem fixa dos botões (`7 !== 6`): conferir comandos visíveis/habilitados, Diário e Manual em 360×800, 390×844 e 1280×800 | **Aprovado** — [Portomonte CI](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38963244393), mais [alquimia](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38963244476) e [HUD](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38963244585) |
| F7-02 | Manual no menu de Portomonte: **Explorar**, **Combate**, **Portomonte** e **Saves e testes**, sem inventar missões ou alterar regras | **Publicado no Pages** — PR #33; [QA público passou](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38964866686) |
| F7-03 | Navegação por toque, teclado (Escape/foco), Xbox (B/Menu/direcional); modal acessível e foco devolvido ao fechar | **QA automatizado em Chromium aprovado** (390×844 e 1280×800); **controle físico pendente** |
| F7-04 | Manual exclusivamente leitura; não acessa nem altera o save e oferece link voluntário para Bancada M1h-F.6 | **Aprovado** — testes Node e teste público de preservação do save |
| F7-05 | CI Node/Vite/Chromium e bundle isolado publicados; QA no site real cobrindo seis vitórias, erro/derrota/fuga, inventário, comparador, Diário, recuperação e PWA offline | **Aprovado** — [build candidato](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38963137694), [QA público](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38964866686) |
| F7-06 | Playtest **Android físico**, gamepad Xbox real e aprovação artística dos três monstros de Mürin | **Pendente de teste humano**, não substituir por aprovação de CI |

**Jogar e avaliar:** [Peren Phaser M1h-F.7](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [Bancada de Teste](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/teste.html) · [Comparador artístico](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/compare.html?art=m1hf).

**Documentação:** [docs/31-m1h-f-7-manual.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/31-m1h-f-7-manual.md). A prévia foi validada publicamente, mas **não é o lançamento definitivo do Phaser**.

## M1h-F.8 — Leitura tática da Floresta de Mürin [PUBLICADA · REVALIDADA NO QA M1h-F.9]

**Publicação:** [PR #34](https://github.com/pedromaintenance/peren-o-bruxo/pull/34) mesclada em 16/10/2026, contendo exclusivamente o bundle de `phaser-demo-m1hf/` (JS/CSS, `index.html`, `demo-sw.js`). O jogo clássico, o protótipo M1d e seus saves permanecem separados. A PR de fonte #24 permanece em *draft*.

| ID | Entrega / critério | Estado |
| --- | --- | --- |
| F8-01 | Exibir **Passos contidos**, **Sob cobertura**, **Passos ruidosos**, **Rastros recentes** e **Caçado** durante a exploração | **Publicado no Pages** — PR #34 |
| F8-02 | Informar folhagem, corrida, solo encharcado e neblina sem revelar monstros ocultos nem alterar `canDetect` | **Implementado e testado** — função pura e sinais do motor |
| F8-03 | HUD compacto para celular, sem telemetria, novas regras ou escrita de save | **Implementado**; comportamento testado em Chromium |
| F8-04 | Testes Node, Vite, seis vitórias, resiliência, três viewports (360×800, 390×844, 1280×800) e saves isolados | **Aprovado no bundle candidato** — [GitHub Actions: success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38966068315) |
| F8-05 | Repetir a bateria no endereço público, incluindo o indicador, Diário, recuperação e PWA offline | **Aprovado na revisão posterior** — [QA público completo M1h-F.9](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38967851147) cobriu leitura tática e os fluxos anteriores; a execução antiga foi iniciada antes da atualização da página e falhou na espera de publicação |
| F8-06 | Validar Android físico, Xbox real, contraste OLED e linguagem visual | **Pendente de playtest humano** |

**Jogar:** [Peren M1h-F.8](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [Bancada de Teste](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/teste.html).

**Documentação:** [docs/32-m1h-f-8-percepcao.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/32-m1h-f-8-percepcao.md). Nenhuma criatura ou sprite foi aprovado artisticamente por esse incremento.

## M1h-F.9 — Coleta contextual [PUBLICADA · QA PÚBLICO APROVADO]

**Publicada em 16/10/2026**, via [PR #35](https://github.com/pedromaintenance/peren-o-bruxo/pull/35) (squash `a7781c4`). A ação `collect()` usa `nearestResource()` com alcance estrito de **57 px**; o feedback novo apenas mostra o alvo já disponível, sem ampliar o alcance, oferecer vantagens extras ou modificar inventário.

| ID | Entrega e critério | Estado |
| --- | --- | --- |
| F9-01 | Indicador **“Ao alcance: nome · quantidade”** sobre o botão Colher, somente para recursos próximos e ainda não coletados | **Publicado na prévia Phaser M1h-F** |
| F9-02 | Destaque visual e `aria-label` contextual, sem bloquear Colher, teclado ou Xbox fora do alcance | **Implementado e testado no candidato** |
| F9-03 | Sinal volátil `registry.harvestCue`, nenhum armazenamento novo ou alteração da transação de coleta | **Verificado** — invariantes de fontes e QA de isolamento |
| F9-04 | Testes Node da mesma borda de 57 px, seeds, recursos já coletados; Chromium em 360×800, 390×844 e 1280×800 com isolamento dos saves | **Aprovado** — [CI do pacote candidato](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38967845101) |
| F9-05 | Publicação exclusiva do bundle `phaser-demo-m1hf/`, diff JS/CSS/índice/SW auditado | **Concluída** — PR #35, sem alterar clássico ou M1d |
| F9-06 | QA no site público de coleta contextual, seis vitórias, Diário, recuperação e PWA offline | **Aprovado** — [QA público após release (success)](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38967851147), Chromium 360/390/1280 px para coleta e 390/1280 px para fluxos gerais |
| F9-07 | Android e Xbox físicos; legibilidade do HUD e aprovação artística | **Pendente de playtest humano** |

**Teste:** [Peren M1h-F.9](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [Bancada de Teste](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/teste.html). **Documentação:** [docs/33-m1h-f-9-coleta.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/33-m1h-f-9-coleta.md). Fonte permanece na PR #24 *draft*.

## M1h-F.10 — Marcos da Trilha / orientação para Portomonte [PUBLICADA · QA PÚBLICO APROVADO]

**Publicação 16/10/2026:** [PR #36](https://github.com/pedromaintenance/peren-o-bruxo/pull/36), commit de release `198e54a`. A alteração afeta **somente a prévia Phaser M1h-F** em `phaser-demo-m1hf/`: JS/CSS compilados, índice e cache offline. O jogo clássico, a demo M1d e os respectivos saves permanecem separados.

| ID | Entrega / aceite | Estado |
| --- | --- | --- |
| F10-01 | Orientação real pela trilha existente (tiles 5/6), ponte e saída, sem GPS nem teleporte | **Publicada no Pages** na prévia Phaser, sem alterar mapa e IA |
| F10-02 | Indicar **Trilha de Mürin**, **Ponte de Mürin**, **Retorno a Portomonte**, **Fora da Trilha** e **Retorno à Vista** | **Concluído**, pistas qualitativas sem revelar inimigos |
| F10-03 | Atualizar HUD por célula percorrida sem escrever no save ou alterar `returnBtn` | **Concluído**; processamento e estados voláteis |
| F10-04 | Node/Vite/Chromium para três viewports (360×800, 390×844, 1280×800), ponte, saída e 3 saves separados | **Aprovado** — [CI de build M1h-F.10](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38984329094) |
| F10-05 | Revisar diff e publicar só `phaser-demo-m1hf/` via PR própria | **Aprovado** — [PR #36](https://github.com/pedromaintenance/peren-o-bruxo/pull/36), quatro mudanças lógicas, sem alterar clássico/M1d |
| F10-06 | QA no Pages após o merge: trilha, combate, Diário, backup, resgate e PWA offline | **Aprovado** — [QA público completo, success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38984333862); marcos e saves em Chromium 360×800, 390×844 e 1280×800 |
| F10-07 | Playtest Android físico, Xbox e revisão de legibilidade/atmosfera | **Pendente de avaliação humana** |

**Testar:** [Peren M1h-F.10 no Pages](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [Bancada de Testes](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/teste.html).

**Especificação:** [docs/34-m1h-f-10-trilha.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/34-m1h-f-10-trilha.md). A PR #24 de fonte permanece em *draft*; não mesclar diretamente na `main`.

## M1h-F.11 — Instinto do Bruxo / leitura pré-combate [PUBLICADA · QA PÚBLICO APROVADO]

**Publicado em 16/10/2026** via [PR #37](https://github.com/pedromaintenance/peren-o-bruxo/pull/37), commit `d43ff5e`. O pacote altera **exclusivamente `phaser-demo-m1hf/`**: JS/CSS compilados com hash, `index.html` e `demo-sw.js`. A PR #24 de fonte permanece *draft*, e o jogo clássico e a demo M1d não foram alterados.

| ID | Entrega / aceite | Estado |
| --- | --- | --- |
| F11-01 | Leitura das três criaturas reais (sentinela, esporos, caçador), com percepção e velocidade derivadas de `MURIN_BEASTS` | **Publicada na prévia**, sem mudanças na IA |
| F11-02 | Exibir PV, PM e poções reais e gravidade informativa dos ferimentos antes da decisão | **Publicada**; leitura não prevê vitória |
| F11-03 | Preservar retrato, Enfrentar/Recuar, Escape/Tab, toque e Xbox, sem escrever no save | **Concluído**; mesmo fluxo de combate/recuo |
| F11-04 | Node/Chromium em 360×800, 390×844, 1280×800, três espécies, recuo e saves isolados | **Aprovado** — [build e testes do candidato, success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38988750958) |
| F11-05 | Isolar a release em `phaser-demo-m1hf/` e auditar o diff | **Concluído** — [PR #37](https://github.com/pedromaintenance/peren-o-bruxo/pull/37), quatro alterações lógicas |
| F11-06 | Repetir QA público após o merge: pré-combate, seis vitórias, resiliência, Diário e PWA offline | **Aprovado** — [QA público do Pages, success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38988750962): três criaturas, recuo, combate, Diário, resgate, PWA e saves isolados |
| F11-07 | Testar legibilidade, atmosfera e comandos em Android/Xbox físicos | **Pendente de playtest humano** |

**Jogar:** [Peren Phaser M1h-F.11](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf). **Fonte/limites:** [docs/35-m1h-f-11-encontros.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/35-m1h-f-11-encontros.md).

## M1h-F.12 — Impacto e dano legível no HUD de combate [PUBLICADA · QA PÚBLICO APROVADO]

**Publicada em 16/10/2026** via [PR #38](https://github.com/pedromaintenance/peren-o-bruxo/pull/38), commit `e175f05`. A release altera **somente `phaser-demo-m1hf/`** (JS e CSS compilados com hash, índice e cache offline), sem modificar o clássico, a demo M1d, as regras de combate ou seus saves.

| ID | Entrega / aceite | Estado |
| --- | --- | --- |
| F12-01 | Calcular **−X PV** ou **+X PV** apenas pelas diferenças de PV entre snapshots da mesma batalha | **Publicado na prévia**, sem novo cálculo de dano |
| F12-02 | Indicadores temporários de dano e cura no HUD do inimigo/Peren, com suporte a `prefers-reduced-motion` | **Publicado**, duração de um segundo |
| F12-03 | Limpar sinais ao encerrar/trocar batalha, sem escrever nos saves ou mexer em ações e recompensas | **Concluído** |
| F12-04 | Node e Chromium em 360×800, 390×844, 1280×800 com impactos e saves isolados | **Aprovado** — [CI do candidato (success)](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38991362735). A primeira execução [falhou por medição tardia do elemento temporário](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38991183958), corrigida e retestada |
| F12-05 | Publicar apenas bundle experimental após diff auditado e CI verde | **Concluído** — [PR #38](https://github.com/pedromaintenance/peren-o-bruxo/pull/38), quatro mudanças lógicas |
| F12-06 | Executar QA no Pages real: indicadores, seis vitórias, resiliência, Diário, resgate e PWA offline | **Aprovado** — [QA público completo, success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38991794817): impactos, seis vitórias, resiliência, Diário, resgate e PWA offline |
| F12-07 | Revisar legibilidade e os comandos em Android e Xbox físicos | **Pendente de playtest humano** |

**Teste:** [Peren Phaser M1h-F.12](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf). **Documentação técnica:** [docs/36-m1h-f-12-impacto.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/36-m1h-f-12-impacto.md). A PR #24 de fonte permanece em *draft*.

## M1h-F.13 — Consequências reais dos comandos de combate [PUBLICADA · QA PÚBLICO APROVADO]

**Publicada em 16/10/2026** via [PR #39](https://github.com/pedromaintenance/peren-o-bruxo/pull/39), commit `2ee29bf`. O diff continha somente **quatro mudanças lógicas** em `phaser-demo-m1hf/`: JS/CSS compilados com hash, índice HTML e cache offline. Nenhuma alteração no clássico, M1d, combate, recompensas, saves ou arte.

| ID | Entrega / aceite | Estado |
| --- | --- | --- |
| F13-01 | Atacar, Defender (+até 4 PM e redução do golpe), Poção (+até 36 PV, consumo de 1), Fugir (sem XP/saque) | **Publicado** em `phaser-demo-m1hf/` |
| F13-02 | Custos e efeitos reais de Raio de Fogo (queimadura), Gelo (reação impedida) e Mísseis (dano arcano) | **Publicado**, sem prever dano futuro |
| F13-03 | Motivos de indisponibilidade por falta de PM/poções, magia não aprendida ou turno ocupado | **Publicado**, sem modificar os botões |
| F13-04 | Atualização pelo foco/controle e movimento intencional do ponteiro; rolável em tela pequena | **Concluído** — corrigida disputa de foco/hover no desktop |
| F13-05 | Testes Node e Chromium em 360×800, 390×844 e 1280×800, sete comandos e isolamento de saves | **Aprovado** — [CI completa (success)](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38993091341), após correções das primeiras execuções |
| F13-06 | Publicar bundle experimental por PR separada, após revisão de diff | **Concluído** — [PR #39](https://github.com/pedromaintenance/peren-o-bruxo/pull/39), somente `phaser-demo-m1hf/` |
| F13-07 | QA após publicação: comandos, seis vitórias, resiliência, Diário, PWA offline e saves | **Aprovado** — [QA público completo, success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38993593655): comandos reais, seis vitórias, resiliência, Diário, PWA offline e recuperação de save |
| F13-08 | Playtest Android e Xbox físicos, legibilidade e acessibilidade visual | **Pendente de avaliação humana** |

**Testar:** [Prévia Phaser M1h-F.13](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf). **Detalhes técnicos:** [docs/37-m1h-f-13-comandos.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/37-m1h-f-13-comandos.md). PR #24 de fonte continua *draft*.

## M1h-F.14 — Histórico da Batalha [PUBLICADA · QA PÚBLICO APROVADO · 17/10/2026]

Incremento posterior à M1h-F.13: painel consultável, fechado por padrão, exibindo somente os acontecimentos **reais** do combate presentes em `BattleScene.publicState().log`. Até 24 mensagens temporárias, recentes primeiro, sem duplicar janelas de atualização e com limpeza por encontro. O motor `combat.js`, ações, saque, IA, dificuldade e saves não mudaram.

**Publicação:** [PR #40](https://github.com/pedromaintenance/peren-o-bruxo/pull/40) mesclada à `main` em 17/10, commit `83798f7`. Diff auditado com **quatro mudanças lógicas** exclusivamente em `phaser-demo-m1hf/` (JS/CSS com hashes, índice e service worker). Código-fonte da PR #24 continua *draft*.

| ID | Entrega / critério de aceite | Situação |
| --- | --- | --- |
| F14-01 | Mensagens reais em ordem recente, sem duplicação por snapshots e sem inventar efeitos | **Implementado e testado** |
| F14-02 | Controle consultável por toque e teclado, lista rolável, 360×800 / 390×844 / 1280×800 | **Aprovado no Chromium de build** |
| F14-03 | Limite 24, reset por chave, nenhuma gravação nos três saves | **Aprovado em testes Node e Chromium** |
| F14-04 | Build Node/Vite, combate e resiliência, economia, PWA e regressões | **Aprovado no CI candidato** — [execução success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39026469758); um teste anterior falhou por leitura prematura de estado, corrigido e reexecutado |
| F14-05 | Publicar bundle isolado, após revisão de diff | **Concluído** — [PR #40](https://github.com/pedromaintenance/peren-o-bruxo/pull/40) mesclada |
| F14-06 | Reexecutar testes contra GitHub Pages após implantação | **Aprovado** — [QA público completo: success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39026858254). Histórico em 360×800, 390×844, 1280×800, sete comandos, seis vitórias, recuo, resiliência, Diário, PWA offline, resgate e saves isolados |
| F14-07 | Android e Xbox físicos, contraste e legibilidade | **Pendente de playtest humano** |

**Jogar (publicação e QA confirmados):** https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf · **Fonte/especificação:** [docs/38-m1h-f-14-historico.md](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/38-m1h-f-14-historico.md). O código-fonte experimental continua separado.

## M1h-F.15 — Laboratório de Controles [PUBLICADA · QA PÚBLICO APROVADO · 17/10/2026]

A página de [Teste de Campo](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/teste.html) agora permite verificar **localmente** conexão USB/Bluetooth, direcional e analógico, A/B/X/Y, Menu/View e corrida RT/RB/L3 usando uma cópia fiel de `readXboxPad()`, adaptador puro compartilhado com o Phaser. A leitura não executa ações, não lê ou grava saves, não coleta telemetria nem exporta automaticamente o ID do dispositivo.

**Release:** [PR #41](https://github.com/pedromaintenance/peren-o-bruxo/pull/41) mesclada em 17/10/2026, commit `3f59c1f`. Alterações restritas a `phaser-demo-m1hf/` (bundle JS com hash, índice, service worker, teste.html e dois scripts de controle); o clássico e M1d não foram alterados. A PR #24 de fonte permanece *draft*.

| ID | Entrega e critério | Estado |
| --- | --- | --- |
| F15-01 | Painel de conexão e resposta do controle com o mesmo parser do jogo | **Publicado na prévia Phaser M1h-F** |
| F15-02 | Estados do analógico, botões e corrida; aviso para controle não padrão; sem automação do checklist | **Implementado** |
| F15-03 | Testes Node/Chromium em 360×800, 390×844, 1280×800, mock de Gamepad e saves separados | **Aprovados** — [CI completo success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39033132391) |
| F15-04 | Pacote PWA com adaptador e laboratório, preservando clássico/M1d | **Publicado pela PR #41**, diff restrito à prévia |
| F15-05 | QA no Pages real: controle, saves, seis vitórias, Diário, PWA offline, resgate | **Aprovado** — [QA público completo: success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39033495855). Leitura simulada de A/RT/analógico/desconexão em três viewports, seis vitórias, resiliência, Diário, PWA offline e recuperação de saves |
| F15-06 | Xbox real USB/Bluetooth, Android físico e legibilidade | **Pendente de teste humano** |

**Testar:** [Laboratório de Controles](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/teste.html) · [Jogar Peren](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [especificação](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/39-m1h-f-15-gamepad.md).

## M1h-F.16 — Recibo do Último Combate [PUBLICADA · QA PÚBLICO APROVADO · 17/10/2026]

Depois da vitória, a Floresta de Mürin passa a mostrar materiais com **nomes do catálogo**, quantidade, XP e moedas realmente aplicados. Em Portomonte, o painel **Último combate** (fechado por padrão) permite consultar o resultado já liquidado. O recibo depende de `applied === true` e não escreve no save, inventa recompensas ou duplica pagamentos. O texto de vitória conserva o contrato anterior `Vitória! +N XP,`.

**Release:** [PR #42](https://github.com/pedromaintenance/peren-o-bruxo/pull/42) mesclada em `main`, commit `919e419`. Diff auditado: apenas JS/CSS com hash novo, `index.html` e `demo-sw.js` dentro de `phaser-demo-m1hf/`. O Peren clássico e o Phaser M1d não receberam mudanças; PR #24 permanece *draft*.

| ID | Critério de aceite | Estado |
| --- | --- | --- |
| F16-01 | Exibir XP, ouro e nomes/quantidades de itens a partir da recompensa real | **Publicado** |
| F16-02 | Aviso tradicional preservado, nenhum recibo falso para fuga, derrota ou pagamento duplicado | **Testes Node e Chromium aprovados** |
| F16-03 | Painel temporário no hub, sem transações ou mudanças no formato de save | **Publicado** |
| F16-04 | Build e regressões dos comandos, seis vitórias, saves, PWA e combate | **Aprovado** — [CI final success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39035571241); correções feitas após duas falhas de regressão anteriores |
| F16-05 | Publicar somente pasta de prévia Phaser | **Concluído** — [PR #42](https://github.com/pedromaintenance/peren-o-bruxo/pull/42) |
| F16-06 | Confirmar página pública, recibo, PWA e integridade dos saves | **Aprovado** — [QA público completo: success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39036357919). Recibo real, seis vitórias, fuga/derrota, controle simulado, histórico, Diário, PWA offline, resiliência e recuperação de save |
| F16-07 | Legibilidade no Android real | **Pendente de teste humano** |

**Jogar — deploy e QA confirmados:** https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf · [documentação técnica](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/40-m1h-f-16-recibo.md).

## M1h-F.17 — Recibo acessível no celular [PUBLICADA · QA PÚBLICO APROVADO · 17/10/2026]

O resumo fechado do recibo em Portomonte agora exibe o desfecho efetivo (vitória/fuga/derrota). Área de toque mínima 48px, letras de 14px, quebra de palavras e suporte nativo a toque e teclado. Não há mudanças de motor, valores de recompensa, saves ou catálogo.

**Publicação:** [PR #43](https://github.com/pedromaintenance/peren-o-bruxo/pull/43) mesclada à `main`, commit `fcc30bb`. Diff auditado de quatro alterações lógicas **apenas na pasta `phaser-demo-m1hf/`** (bundles JS/CSS versionados, índice e cache offline). A PR #24 continua *draft*.

| Critério | Resultado |
| --- | --- |
| Resumo com resultado real visível antes de abrir | **Implementado e publicado** |
| Alvo de toque ≥48 px e fonte ≥14 px em 320×700, 360×800, 390×844, 844×390 | **Aprovado no Chromium de build** |
| Abrir com toque/teclado, recompensa liquidada uma vez e saves isolados | **Aprovado no Chromium de build** |
| Node/Vite e regressões completas de combate, PWA e histórico | **[CI success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39038270977)** |
| Página pública e regressões contra GitHub Pages | **Aprovado** — [QA público completo: success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39038695280), incluindo toque e teclado em quatro viewports, saque único, seis vitórias, resiliência, PWA offline, Diário e saves |
| Android físico, TalkBack, teclado/controle físico e PWA no aparelho | **Pendente de playtest humano** |

[**Jogar: deploy e QA confirmados**](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [Especificação técnica](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/41-m1h-f-17-recibo-mobile.md).

## M1h-F.18 — Janela de Recuo Seguro [PUBLICADA · QA PÚBLICO APROVADO · 17/10/2026]

Após recuar de um encontro, fugir durante o combate ou sofrer um resgate, Peren tem **3 segundos de tempo ativo para reposicionamento**. Durante esse período, contatos de qualquer criatura não abrem outro encontro; patrulha, detecção e perseguição continuam, e o contato volta automaticamente quando o prazo se encerra. Um aviso no HUD indica a contagem. A proteção não ocorre em vitórias, não causa cura nem gera XP, itens ou moedas e não altera os saves.

**Release:** [PR #44](https://github.com/pedromaintenance/peren-o-bruxo/pull/44), mesclada em `main` (commit `7072d2f`). Diff auditado: somente bundles JS/CSS, índice e cache offline em `phaser-demo-m1hf/`. O clássico, o M1d e a fonte experimental da PR #24 permanecem separados.

| Aceite | Estado |
| --- | --- |
| Janela de recuo pré-combate, fuga e resgate sem mudança no motor de combate | **Implementado e publicado** |
| Bloqueio temporário de outro inimigo e restauração das regras após expirar | **Aprovado em testes Node/Chromium** |
| Aviso no HUD e isolamento dos três saves em 360/390/1280px | **Aprovado no CI candidato** |
| Compilação, PWA, seis vitórias e regressões existentes | **[CI completo success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39045454819)** |
| Publicação restrita a `phaser-demo-m1hf/` | **Concluída — PR #44** |
| QA do GitHub Pages público | **Aprovado** — [QA completo: success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39046019277). Janela de recuo em 3 viewports, segundo monstro, seis vitórias, fuga/derrota, histórico, Diário, PWA offline, resiliência e recuperação de saves |
| Teste Android/Xbox físico | **Pendente de playtest humano** |

[**Jogar no GitHub Pages**](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [Especificação](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/42-m1h-f-18-recuo-seguro.md).

## M1h-F.19 — Passos Silenciosos [PUBLICADA · QA PÚBLICO APROVADO · 19/10/2026]

Nova mecânica real de furtividade na Floresta de Mürin, **somente na prévia Phaser**. Modo discreto reduz velocidade de 135 para **82 unidades/s** e o alcance de percepção dos inimigos em **1,35 tiles**; distância, cobertura, neblina e obstáculos continuam aplicando suas regras. Corrida (205 unidades/s) sempre prevalece e é ruidosa, sem bônus de invisibilidade ou ataque furtivo.

**Controles:** `C` mantido no teclado; `LT` mantido no Xbox; botão `◈ DISCRETO` alternável no celular. HUD informa a postura. Nenhum save, comércio, ouro, saque, dano ou custo de magias foi alterado.

**Publicação:** [PR #45](https://github.com/pedromaintenance/peren-o-bruxo/pull/45), mesclada em `main` (commit `eafb263`). Diff auditado exclusivamente dentro de `phaser-demo-m1hf/` (JS/CSS versionados, índice, cache offline e adaptador Xbox). Fonte experimental na PR #24 continua *draft*.

| Critério de aceite | Estado |
| --- | --- |
| Furtividade reduz velocidade e a percepção efetiva da IA, sem mudar linha de visão | **Implementado e publicado** |
| Corrida vence furtividade, mas não remove cobertura/névoa | **Testes Node aprovados** |
| Teclado C, LT Xbox e botão touch; HUD e leitura tática | **Implementado no bundle** |
| Node/Vite/Chromium em 360/390/1280px, detecção e saves protegidos | **[CI candidato: success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39346802332)** após correção de sincronização do teste HUD |
| QA completo do GitHub Pages após publicação | **Aprovado** — [QA público completo: success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39347684596). Furtividade, velocidade, corrida, três viewports, saves, seis vitórias, recuo, resiliência, Diário, PWA offline e recuperação de backups |
| Android e Xbox físicos e ajuste do balanço da furtividade | **Pendente de teste humano** |

[**Jogar no GitHub Pages**](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [Especificação técnica](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/43-m1h-f-19-passos-silenciosos.md).

## M1h-F.20 — Rastros Sonoros [PUBLICADA · QA PÚBLICO APROVADO · 19/10/2026]

Na Floresta de Mürin, correr **com movimento real** emite passos audíveis a até **3,25 tiles**, mesmo atrás de obstáculos visuais. A criatura vai investigar a última posição ouvida; quando Peren para, deixa de produzir novas pistas, mas a investigação existente continua até o destino. **Audição não concede visão nem inicia combate sozinha.** Visão direta, cobertura, cooldown de recuo e regras de combate continuam tendo prioridade.

O painel de discrição indica **BARULHO NA MATA** para criaturas que escutaram, separadamente de **RASTROS RECENTES** (busca) e **CAÇADO** (visão). A opção `noise` tem valor padrão falso e só é habilitada na build experimental M1h-F. Nenhum save, dano, XP, item, preço ou economia foi alterado.

**Publicação:** [PR #46](https://github.com/pedromaintenance/peren-o-bruxo/pull/46) mesclada na `main` (commit `a3790f3`). Diff auditado **somente em `phaser-demo-m1hf/`**: bundle JS com novo hash, índice e cache PWA. O clássico e o M1d permanecem isolados; PR #24 de fonte segue *draft*.

| Aceite | Estado |
| --- | --- |
| Movimento correndo produz audição mesmo através de parede; sem visão ou encontro por som | **Implementado e publicado** |
| Parar ou correr parado não produz novas pistas; investigação segue seu destino | **Aprovado por testes de lógica** |
| HUD distingue audição de perseguição visual | **Implementado e testado no build** |
| Node/Vite/Chromium e regressões incluindo seis vitórias, saves e PWA | **[CI completo success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39349599574)** |
| QA público da F.20 após deploy | **Aprovado** — [QA público completo: success](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39350150632). Audição atrás de parede, ausência de visão/combate por som, três viewports, seis vitórias, fuga/derrota, controles, resiliência, Diário, PWA offline e integridade dos saves |
| Android/Xbox físicos e balanceamento do ruído | **Pendente de teste humano** |

[**Jogar no GitHub Pages**](https://pedromaintenance.github.io/peren-o-bruxo/phaser-demo-m1hf/?art=m1hf) · [documentação técnica](https://github.com/pedromaintenance/peren-o-bruxo/blob/feature/phaser-m1h-f-free-assets/docs/44-m1h-f-20-rastros-sonoros.md).

## Vertical slice — M1 (Portomonte ↔ Floresta de Mürin)

| Sistema | Implementação atual | Critério restante |
| --- | --- | --- |
| Movimentação, coleta, seed e colisão | Protótipo Phaser; vários testes automatizados | Teste em dispositivo, mapa sem softlock, frames por segundo reais |
| Encontros e IA | Galho, Fungo, Ettercap; névoa, recuo e perseguição | Tunar detecção, feedback de ameaça, prevenção de encontro imediato após fuga |
| Combate JRPG | Ataque, defesa, poção, fuga, três magias e FX | UX, balanceamento, status, travamentos em dispositivo |
| Persistência | Bridge transacional, IDs canônicos, ledger idempotente e backup | Recuperação amigável quando `localStorage` estiver cheio/corrompido, migração formal |
| Portomonte, bolsa e economia | Oficina, comércio, inventário e **Diário de Peren** com filtros e exportação de registros reais no Pages | Auditoria de acessibilidade mobile, controle físico e economia ponta a ponta |
| Arte | Três inimigos alternativos e variantes de Peren | Aprovação de retratos/animações, otimização e direção única |
| PWA | Protótipo Pages isolado, manifesto e cache próprio | Testar instalação e offline em dispositivos reais e atualização sem perda de progresso |

## Horizonte posterior — M2 a M6

| Etapa | Escopo principal | Critério para avançar |
| --- | --- | --- |
| **M2 — Combate** | Combate, magias por ID, animações diferenciadas, status e bosses | Regras cobertas por testes, sem duplicar saque ou aceitar feitiços sem custo |
| **M3 — Biomas** | Regiões, perigos, terrenos, mapas por seed | Entrada/saída alcançáveis e coleta consistente em cada seed |
| **M4 — Cidades** | Nove cidades, vendedores, tutores, viagem | Economia/regiões consistentes e acessíveis no celular |
| **M5 — Cobertura visual** | Catálogo de monstros, magias, itens, receitas e NPCs | Distinguir `provisório`, `implementado` e `aprovado` por recurso |
| **M6 — Lançamento** | Saves, licenças, UX, desempenho, offline, regressões | QA de dispositivo e revisão humana antes de substituir o clássico |

Estes marcos são uma **sequência de trabalho**, não uma promessa de datas. O catálogo atual do Peren clássico é extenso; a cobertura gráfica integral não está pronta.

## Relatar falhas de maneira reproduzível

No **protótipo M1h-F**, após disponível no build atualizado: usar **Copiar diagnóstico** ou **Baixar diagnóstico**. O arquivo não é enviado automaticamente; o jogador decide se quer compartilhar. O relatório tem versão do build, viewport, status do combate, revisão/nível/dia do save de teste e eventos recentes; **não exporta** todo o inventário, jornal, seed, dados do jogo clássico ou saves anteriores.

Ao relatar crash, informar **a ação que o precedeu**, inimigo, navegador/dispositivo, se era o primeiro combate, se o jogo ficou preto ou congelado, e se o problema persiste após atualizar a página. **Não limpar cache/dados locais nem reinstalar sem backup**.

### Histórico verificável

- [PR #23](https://github.com/pedromaintenance/peren-o-bruxo/pull/23) — M1h-E, sprites procedurais alternativos; fonte ainda em revisão.
- [PR #24](https://github.com/pedromaintenance/peren-o-bruxo/pull/24) — M1h-F, sprites CC0, QA e desenvolvimento dos próximos incrementos.
- [PR #25](https://github.com/pedromaintenance/peren-o-bruxo/pull/25) — primeiro pacote isolado do Phaser para Pages.
- [PR #26](https://github.com/pedromaintenance/peren-o-bruxo/pull/26) — correção do encerramento de combate, já publicada.
- [PR #27](https://github.com/pedromaintenance/peren-o-bruxo/pull/27) — M1h-F.2: recompensas, retratos e diagnóstico no Pages; [QA online](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38838431413).
- [PR #28](https://github.com/pedromaintenance/peren-o-bruxo/pull/28) — M1h-F.3: comparador visual sincronizado de monstros, checklist e parecer Markdown. Publicado na pasta experimental.
- [PR #29](https://github.com/pedromaintenance/peren-o-bruxo/pull/29) — roteamento offline corrigido para as páginas da PWA; [QA real online/offline](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38882157864) aprovado no Chromium.
- [PR #30](https://github.com/pedromaintenance/peren-o-bruxo/pull/30) — M1h-F.4: resgate seguro de save danificado no protótipo experimental. [Build](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38951389055) e [QA público](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38951388551) aprovados; Android físico pendente.
- [PR #31](https://github.com/pedromaintenance/peren-o-bruxo/pull/31) — M1h-F.5: Diário de Peren, filtros, registros reais e exportação Markdown. [CI](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38957869361) e [QA público](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38957598003) aprovados; Android físico pendente.
- [PR #32](https://github.com/pedromaintenance/peren-o-bruxo/pull/32) — M1h-F.6: Bancada de Teste de Campo e precache isolado; fonte em #24, QA Android ainda pendente.
- [PR #33](https://github.com/pedromaintenance/peren-o-bruxo/pull/33) — M1h-F.7: Manual da Expedição integrado à prévia e correção de QA; [build](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38963137694) e [QA ao vivo](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38964866686) aprovados.
- [PR #34](https://github.com/pedromaintenance/peren-o-bruxo/pull/34) — M1h-F.8: HUD de discrição e leitura do ambiente, [CI de build e Chromium aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38966068315); [revalidada no QA público da M1h-F.10](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38984333862).
- [PR #35](https://github.com/pedromaintenance/peren-o-bruxo/pull/35) — M1h-F.9: coleta contextual por raio real de 57 px, [build/Chromium aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38967845101) e [QA público completo aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38967851147).
- [PR #36](https://github.com/pedromaintenance/peren-o-bruxo/pull/36) — M1h-F.10: Marcos da Trilha publicados no Pages, [CI de build/Chromium aprovada](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38984329094) e [QA público completo aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38984333862).
- [PR #37](https://github.com/pedromaintenance/peren-o-bruxo/pull/37) — M1h-F.11: Instinto do Bruxo; [CI Node/Vite/Chromium aprovada](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38988750958) e [QA público completo aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38988750962).
- [PR #38](https://github.com/pedromaintenance/peren-o-bruxo/pull/38) — M1h-F.12: indicadores temporários de dano/cura; [CI do candidato aprovada](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38991362735) e [QA público completo aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38991794817).
- [PR #39](https://github.com/pedromaintenance/peren-o-bruxo/pull/39) — M1h-F.13: consequências de comandos publicadas; [CI de build e Chromium aprovada](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38993091341) e [QA público completo aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/38993593655).
- [PR #40](https://github.com/pedromaintenance/peren-o-bruxo/pull/40) — M1h-F.14: Histórico da Batalha publicado com [QA no Pages aprovado](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39026858254).
- [PR #41](https://github.com/pedromaintenance/peren-o-bruxo/pull/41) — M1h-F.15: Laboratório de Controles na Bancada de Teste, [CI de build](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39033132391) e [QA público completos](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39033495855), com validação física ainda pendente.
- [PR #42](https://github.com/pedromaintenance/peren-o-bruxo/pull/42) — M1h-F.16: recibo com nomes de saque canônicos e mensagem de vitória preservada; [CI candidato](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39035571241) e [QA público](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39036357919) aprovados.
- [PR #43](https://github.com/pedromaintenance/peren-o-bruxo/pull/43) — F.17: recibo legível no celular e [CI candidato](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39038270977) e [QA público](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39038695280) aprovados; Android físico ainda pendente.
- [PR #44](https://github.com/pedromaintenance/peren-o-bruxo/pull/44) — F.18: Janela de Recuo Seguro, [CI candidato](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39045454819) e [QA público](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39046019277) aprovados; teste Android/Xbox físicos pendente.
- [PR #45](https://github.com/pedromaintenance/peren-o-bruxo/pull/45) — F.19: Passos Silenciosos, [CI candidato](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39346802332) e [QA do Pages](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39347684596) aprovados; validação física e balanceamento humano pendentes.
- [PR #46](https://github.com/pedromaintenance/peren-o-bruxo/pull/46) — F.20: Rastros Sonoros publicados, [CI candidato](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39349599574) e [QA público](https://github.com/pedromaintenance/peren-o-bruxo/actions/runs/39350150632) aprovados; Android/Xbox e balanço humano pendentes.
- [Fluxos de teste M1h-F](https://github.com/pedromaintenance/peren-o-bruxo/actions) — CI; verificar a execução específica antes de declarar uma revisão como aprovada.

**Regra para atualizar este arquivo:** cada incremento deve registrar escopo, estado real, critérios de aceite, PR/commit, ambiente publicado e pendências de QA, com linguagem que distinga claramente `source`, `bundle Pages` e `release clássico`.

## Recursos adicionais de desenvolvimento — avaliação transversal (03/12/2026)

Consultar o [catálogo de bibliotecas, ferramentas e assets](additional-dev-resources.md) no planejamento de novos ciclos. Considerar as prioridades específicas deste projeto e registrar a decisão de adoção, adiamento ou rejeição com justificativa. Prototipar isoladamente, validar licença, compatibilidade, desempenho, acessibilidade, PWA offline e regressões antes de integração. Este registro não altera a ordem dos marcos vigentes, não autoriza migração de engine e não representa dependências instaladas.
