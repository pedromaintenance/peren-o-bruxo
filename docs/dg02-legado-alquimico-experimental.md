# DG-02 — Legado alquímico, Ciclo X

03/12/2026 · Branch experimental `experimento/dg-02-legado-alquimico`, sobre DG-01 `ca01b41d8f81b0f61c4220cdd508e315fd9a7f73`. [Matriz reproduzível](../data/auditoria-legado-alquimico-1744-v1.json). Nenhum catálogo ou runtime alterado.

## Resultado

| Situação | Receitas |
|---|---:|
| efeitos_alterados | 158 |
| sem_intersecao | 796 |
| comparacao_indeterminada | 191 |
| mesmos_ids_de_efeito | 595 |
| especial_fora_do_modelo | 4 |

1.744 receitas e 1.744 produtos: 1.740 pares combinatórios e quatro especiais (Poção Restauradora, Poção de Foco, Antídoto e Elixir de Proteção) com água purificada ou cristal de alma menor, sem dois ingredientes curados. Não classificá-las como falhas de interseção. 155 registros previamente sinalizados; 690 sem interseção não tinham flag; 502 registros combinatórios contêm rótulos ambíguos/ausentes/nulos. A ausência de interseção prevalece independentemente de rótulo antigo.

Dos 6.105 pares possíveis, 1365 válidos, 4740 inválidos. 944 válidos no legado; 421 válidos sem receita anterior. Estes últimos estão na matriz, não são novas receitas nem prova de disponibilidade. Todos os 53 efeitos têm ao menos um par. Os IDs históricos, custos, produtos e potências não mudaram.

## Método

Aliases posicionais atributos/efeitos da curadoria conferidos com o compilado. Ravage Magicka tem dois candidatos; rótulos Stamina e outros ausentes não são convertidos automaticamente. Um ID novo sem alias antigo unívoco não comprova ganho histórico se há rótulos indeterminados. Mesmos IDs não equivalem a mesma potência, duração, aplicação ou categoria.

Reutilizado sem alteração o protótipo da [PR #97](https://github.com/pedromaintenance/peren-o-bruxo/pull/97), commit `45582f3c38d4091e026da09df14a627913d9c867`. Fonte pré-alfa pinada `179aea81fcef4072e66a9573edf65b9fee7d609d`: resolveAlchemyPair aceita dois tipos. Comparação exaustiva de 6.105 pares entre ambos e ordem inversa: nenhuma divergência de efeitos. Protótipo aceita 2–4 tipos, reconhece incompatibilidades e sinergias aprovadas. Os índices de intensidade não são potências. A auditoria prioriza Impuro sobre sinergia e comum, sem escolher título dominante enquanto fórmula estiver aberta.

## QA e limites

`node tests/qa_dg02_legado.mjs` reproduz integralmente matriz, testa paridade, comutatividade, mistura sem efeito, IDs repetidos e desconhecidos, 3–4 tipos, Poção da Fada, coexistência de sinergia e incompatibilidade e multiefeito comum. Vetores sintéticos de QA não são receitas. Workflow somente da branch experimental, sem escrita. Nenhuma mudança na fonte pinada, pré-alfa publicada, clássico, saves, catálogo ou preços; não houve teste de consumo, descoberta na UI, build Phaser ou Pages. O estado da CI deve ser verificado no run. Próximo: definir semântica DG-03, preparação/instância e transação em coordenação com PRs #94–102; não apagar legado nem ativar novas receitas automaticamente.
