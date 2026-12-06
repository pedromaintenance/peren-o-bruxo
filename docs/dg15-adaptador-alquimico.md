# DG-15 — Adaptador alquímico, candidato de integração
06/12/2026. Base DG14: 813b8bf2c09cbab1e3d40ef6d1d2205033f16aa0. Run DG14 47681707350 concluído com sucesso.

## Contrato
Novo módulo phaser-lab/src/alchemy-adapter-dg15.js, sem import por main.js/progress.js/combat.js. Não há mudança de comportamento do jogo publicado, catálogo, save schema, chaves, relógio ou UI.
- Phaser: id preparo-*, family, ingredients, effects [{id,nome,familia,origens [{ingrediente,intensidade}]}], createdDay.
- DG06: provenance qa-dg06-v1, classification, knownEffectIds, potency/duration nulos e origens diferentes; jamais converter em frasco real automaticamente.
- DG07: provenance qa-dg07-fixture, effects como IDs, known, impure e regras de aplicação QA_ONLY. Não importar esse executor de condições no jogo.
- inspectDG15 é diagnóstico interno, recalcula interseção da curadoria, verifica conjunto completo de efeitos, famílias e origens I–III, rejeita IDs repetidos e lote adulterado. Saves sem origens são preservados e sinalizados como legado; nenhuma migração implícita.
- simulateDG15 delega às funções existentes de prepared-use.js, sem criar segunda fórmula de PV/PM. Mantém +24 PV/+12 PM provisórios, limites, consumo único e diferença atual de combate/exploração (exploração sem benefício não gasta frasco). Não resolve turno de combate, nem grava save. O executor verdadeiro e o ledger de progress.js continuam autoridade.
- Recebimento público genérico; diagnósticos, nomes e contagem de efeitos ocultos permanecem internos. O adaptador não é mecanismo de segurança contra adulteração de localStorage; é gate de consistência experimental.
- Usa clockPosition do mundo somente para leitura. Nenhuma duração, custo temporal adicional ou segundo relógio. Valores QA de DG06/DG07 não são canonizados.
- O módulo não prova procedência criptográfica; valida conteúdo e marcações conhecidas. A autenticação de saves não faz parte deste ciclo.

## QA
Testes de equivalência dos executores, dois efeitos simultâneos, bloqueio integral de lote misto/adulterado, identidades, legado, sigilo, recursos inválidos, ator morto, backup JSON, replay e rollback do storage real. Fixtures sintéticas não são saves de jogadores. Regressão de alquimia, combate, inventário, tempo e DG13 na mesma fonte; DG06/DG07 testados separadamente no commit e651f0aaa1e6881cc0123435e59de24717ae200d. Resultado deve ser confirmado pelo Actions; nenhuma aprovação presumida.

## Pendências DG16
Bancada 2–4: reproduzir regra de pelo menos duas fontes distintas; preservar falha, descoberta por fonte, classificação de mistura e idempotência. Resolver limite de 400 (runtime atual usa slice(-400), DG06 rejeita cheio), colisão de identidade após restauração de save, custo e semântica do relógio, sem mudar regra de produção publicada por conta própria. Não liberar uso de frascos DG06 nem efeitos DG07 sem homologação. Nenhuma publicação.
