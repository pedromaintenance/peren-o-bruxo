# DG-05 — Logística e sobrevivência

03/12/2026 · Experimento isolado sobre DG-04 e3d8eb5f43c967845817a859f0eb859d34163988. Fonte Phaser inspecionada: 0810c57ffa03dfcc3ed90a6ea4de2b83ecbdbfa9. Nenhum merge, deploy, catálogo ou runtime alterado.

## Matriz e diagnóstico

76 IDs únicos: 4 bolsas de curtume, 14 armazenamento, 11 exploração, 6 luz, 3 acampamento, 2 coleta, 6 ferramentas, 11 consumíveis PHB, 18 alimentos existentes e 1 água material. 75 sem peso cadastrado. Peso desconhecido não significa zero. Fonte: matriz DG-04 e catálogo; nenhuma reauditoria de PHB.

Phaser já tem fome e sono, mortalidade, fisiologia, relógio dimensional, custo de ações e comida com recuperação de saciedade. Coleta concede o lote do nó sem consultar bolsa/ferramenta; inventoryTotal conta unidades; sono 1–12 horas, bloqueado fora da dimensão Carcaça; avanço biológico usa tempo efetivamente transcorrido. Sede não existe no modelo e água purificada é material, não bebida implementada. Não modificar esses contratos.

## Hipóteses executáveis, não homologadas

- Carga: 10 unidades de estoque + 5 por uma bolsa ativa (4 bolsas de curtume e mochila PHB). Bolsa equipada fora da contagem, slot independente de armadura. Não empilhar bônus; retirada bloqueada se exceder capacidade; estoques antigos acima da capacidade não são apagados. Contagem abstrata não equivale a volume nem kg. Uma unidade de conteúdo continua contando dentro do recipiente.
- Recipientes: cantil, frasco, garrafa e jarra por instância; duas unidades de água material como fixture, sem misturas, sem beber, sem criar líquido. Transferência conserva quantidade e recipiente. Capacidade e compatibilidade reais em aberto; não confundir recipiente de PHB com embalagem alquímica.
- Luz: tocha 60 minutos; lâmpada/duas lanternas 120 minutos por óleo, exige caixa de fogo. Tempo é entrada de minutos efetivamente avançados no relógio do mundo, sem relógio paralelo de jogo. Extinguir tocha descarta restante; lanterna retorna vazia, combustível residual não recuperado. Vela e outros detalhes sem execução. Luz não modifica dano, visibilidade gráfica ou calendário; expiração impede nova ação escura, não interrompe ação em andamento.
- Ferramentas: picareta de minerador e equipamento de pescaria exigidos em tarefas de cenário com chave e saída autorizada; sem gerar nós, loot, espécie ou tabela regional. Martelo é candidato para fabricação, mas a transação experimental rejeita fabricação para não contornar ingredientes/perícia/estação. Demais ferramentas ficam na matriz, não executáveis. Coleta manual do runtime não é alterada.
- Abrigo: tenda em local explicitamente permitido, sem bônus biológico automático; saco de dormir e cobertor ficam em revisão. Sem dano climático, sede, conservação de comida ou mudança da fisiologia. Alimentos existentes preservados; ração PHB não recebe cura inferida.

## QA e integração

Executar node tests/qa_dg05_logistica.mjs. Testa correspondência de IDs e pesos, uma bolsa, capacidade e retirada, rollback, recipientes distintos, conservação, combustível, expiração exata, trabalho sem ferramenta/luz, claim duplicado, abrigo e roundtrip JSON. O workflow também executa QA DG-04 e smoke da biologia real em worktree fixo. Roundtrip não valida save real; sem teste visual, build ou publicação. Aguardam integração: inventário, migração sem perdas, calendário como fonte única, coleta procedimental e comércio. Não impor limite a save existente até decisão de design; não adicionar hidratação sem definir fisiologia por forma.

## Decisões abertas

Unidade final (massa, volume, slots híbridos), valores por material e qualidade, quantidade de líquido e conteúdo de embalagem, luz mágica e clima, custo de tempo de cada ação, permissões por nó/receita e efeito real de abrigo. O protótipo não resolve esses pontos com bônus implícitos. Próximo ciclo: recuperar roadmap canônico DG-06 antes de executar.
