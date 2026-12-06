# Ciclo 25 — Consolidação da pré-alfa
Base: PR #130, commit b8da974, CI #100 aprovado. Sem merge, sem Pages, sem alteração de catálogos, cânone, calendário ou chave de save.

## Simulação reproduzível
`cd phaser-lab && node scripts/cycle25-consolidation.mjs`
Cinco políticas determinísticas: subsistência sem renda, alquimia urbana, ferreiro experiente em encomendas, coleta em Murin e comércio de prata. Horizonte de 7, 30 e 90 dias pelo relógio real da engine, alimentação paga, sono, ações e custo efetivos, caixa, inventário referencial, progressão e bloqueios. Ferreiro tem 300 XP de forja no início para isolar o efeito da profissão; outras políticas têm atributos iniciais normais e cidade explicitada. Não simula deslocamento por tiles nem luta contra criaturas; a coleta é um cenário otimista, não uma promessa de rentabilidade. Um jogador sem renda pode morrer: isso é resultado da política, não falha do teste.

Asserções: imutabilidade de transações, rejeições sem mutação, caixa não negativo, reconciliação das entradas/saídas, contagens válidas, relógio monotônico e round-trip semanal do save (inventário, mercado, relógio, rotas, ledger, sobrevivência e contratos).

## Auditorias
- Preço de compra e revenda de produtos disponíveis, para Comércio inicial e máximo; sinaliza margens não negativas (inclusive piso de 1 moeda e progressão comercial).
- Cobertura de estações e quantidade de ingredientes por ofício; não confunde existência de receita com cadeia produtiva acessível.
- Probes não destrutivos: coleta comum com nó fabricado e comando legado selectSeed sem cooldown. São diagnósticos da fronteira de confiança local, não correções e não constituem segurança contra edição do próprio save.
- CI mantém todas as suítes, build, smoke Chromium, recarga offline e adaptador Xbox anteriores, acrescenta a simulação e gera qa/cycle25-consolidation.json e candidata peren-prealfa-c25-candidate se aprovado.

## Gate
Aprovação técnica só após resultado do CI. Balanceamento humano, trajetórias de combate real, controle físico Xbox, auditoria visual abrangente e correção dos exploits confirmados continuam pendentes. Nenhuma mudança de preço/progressão sem medir efeitos primeiro; próxima etapa deve usar os resultados numéricos e atacar os problemas prioritários.
