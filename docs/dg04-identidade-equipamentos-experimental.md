# DG-04 — Identidade, slots e combate (Ciclo XII)

03/12/2026 · Experimento isolado sobre DG-03 `c46afeabb900b406f4088c41d50a5a07f5a17656`. Fonte real pré-alfa inspecionada `0810c57ffa03dfcc3ed90a6ea4de2b83ecbdbfa9`. [Matriz por ID](../data/contratos-identidade-equipamentos-v1.json). CRAFT-D13; FOR-02/03, JOI-01/02/05, CUR-05/06, ENC-06, EQP-01/02.

## Escopo e evidência

506 objetos: 84 Forja (exclui 5 lingotes), 14 Joalheria, 20 Curtume (inclui 4 bolsas), 253 relíquias (113 fabricáveis + 140 sem receita) e 135 PHB. Sem duplicar IDs. 151 candidatos equipáveis no protótipo, restantes bloqueados ou fora de escopo. Catálogo fonte da pré-alfa tem o mesmo blob de itens. Não é auditoria nova de descrições D&D; usa os pareceres versionados e o compilado.

O runtime atual mantém weapon/armor/relic; equipamento é retirado da mochila ao vestir e devolvido na troca. Escudos e vestes concorrem no slot armor; acessórios em relic recebem ataque/defesa por nível mesmo sem encantamento documentado. Não confundir isso com ativação arcana do clássico, que é outro runtime. O experimento não transfere esses bônus. A matriz conserva valores legados como evidência, não como fórmula nova.

## Duas arquiteturas

A simples mantém três posições e troca fácil mas não distingue peças. A modular experimental usa arma, mão secundária, cabeça, torso, mãos, pés, costas, antebraços, pescoço e dois anéis. Capuz/elmo competem; traje/peitoral competem (camadas a decidir). Arco ocupa duas mãos e exige liberar o escudo; troca explícita sem desequipar silenciosamente. Duas cópias do mesmo anel exigem duas unidades. Não cria slots sem peças disponíveis nem resolve bolsas neste ciclo. Empunhadura de armas não explicitada na fonte é hipótese de teste, não regra homologada.

Forma, insumo de receita, qualidade e encantamento separados. Ferrugem/Ouro Rúnico são linhagens documentadas, não prova metalúrgica. Qualidade nula, nenhum poder aprovado por inferência. 253 relíquias ficam em revisão DG-09, sem encaixe ou efeito automático. 37 armas PHB e 49 armas Forja com papéis de teste; sete armas PHB e sete arcos Forja têm requisito candidato de munição. Pacotes existentes 20/50 são abertos uma única vez em unidades de QA; custo candidato de uma unidade por disparo, sem disparo real. Rede propõe controle sem dano direto, resistência/duração indefinidas; não aplica condição. Estatísticas, qualidade, dual wield, alcance, arremesso e execução de combate aguardam decisão.

## QA

`node tests/qa_dg04_equipamentos.mjs` reproduz matriz, testa equipar/desequipar cada candidato, conservação de estoque, troca, dois anéis, conflito de mãos, pacote de munição e intenção de rede, bloqueio de relíquias e roundtrip JSON do estado experimental. Workflow também executa suíte existente equipment-consumables.test.mjs da fonte real, sem escrever nela. Roundtrip não é migração ou save/load integrado. S1 permite nova partida, nunca apagar dados antigos. Nenhum código de jogo, catálogo ou publicação alterado. Sem build, teste visual, deploy ou merge. Próximo DG-05: bolsas, carga, ferramentas, luz e sobrevivência, preservando as decisões abertas de slots.
