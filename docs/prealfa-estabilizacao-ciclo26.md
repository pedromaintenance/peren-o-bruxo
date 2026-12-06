# Ciclo 26 — Estabilização econômica e regressões
Base PR #131, CI 101: 585 testes aprovados, mas simulação interrompida por acesso a worlds.routes.murin antes da primeira normalização. Corrigido o acesso opcional. C25 não foi aprovado integralmente nem gerou candidata.

## Correções
- Coleta exige seed ativa e reconstrução determinística do mapa; quantidade, item e duração vêm do nó gerado, não do cliente. Recibos anteriores continuam idempotentes. Testes antigos que coletavam numa seed fora da rota passaram a usar a seed inicial real.
- selectSeed legado não muda região/cidade nem sai de masmorra; mantém a primeira seleção na revisão zero para compatibilidade, depois exige cooldown de 24h para trocar seed. Repetir a mesma seed não reinicia o cooldown. selectRegion continua via normal de viagem.
- Compra tem piso de duas moedas, revenda de uma; elimina spread nulo ao mesmo nível de Comércio no catálogo auditado. Valores canônicos dos itens não mudam. Não representa validação de todas as estratégias econômicas ou manipulação direta de saves.
- Quatro novos testes de regressão obrigatórios e probes C25 devem rejeitar os comandos inválidos. Relatório emitido antes de falhar se algum probe aceitar.

## Simulação
Sexta política: caçador de Murin, um encontro não liquidado por expedição, RNG determinístico, ataques físicos, poção abaixo de 40% PV e fuga abaixo de 20% sem poções, limite de 100 turnos. Usa newBattle, stepBattle, toCombatProfile e a liquidação real. Registra vitórias, fugas, derrotas, turnos e consumo de poções, além do caixa, fome, sono e progressão. Não vende drops automaticamente nem compra poções de reposição; não mede custo de reposição dos equipamentos nem deslocamentos por tiles. Coleta continua cenário otimista. Nenhuma afirmação de viabilidade sem relatório aprovado. Não ajusta remunerações ou receitas antes dos resultados.

CI mantém testes anteriores, auditorias, build, Chromium, offline e Xbox. Artefato candidato peren-prealfa-c26-candidate somente se CI aprovado. Sem merge, Pages, alteração de cânone, catálogo ou chave de save. Playtest humano continua pendente.
