# DG-06 — Bancada de alquimia avançada (escopo provisório)
03/12/2026. Base DG-05 feafe00182b865ae4189d8f77ce7c45934991680. O título original do pacote DG-06 do roadmap de 13 não foi recuperado; adotada como hipótese de continuidade a alquimia avançada do planejamento anterior de oito ciclos. Não renumera os outros pacotes. Nenhum merge, deploy, alteração de catálogo, runtime ou save.

## Base e diagnóstico
DG-02 auditou 1744 receitas e 6105 pares de 111 tipos; DG-03 contratou 53 efeitos. Reutilizado examineMixture sem alterações. A fonte real Phaser 0810c57ffa03dfcc3ed90a6ea4de2b83ecbdbfa9 ainda prepara dois tipos, usa 50 minutos por tentativa, consome os dois ingredientes em falhas e limita a lista a 400 preparados por truncamento. discoverShared atribui todos os efeitos a ambos os tipos, adequado para dois mas inadequado para três/quatro fontes. O experimento não altera o runtime. O limite de 400 aqui rejeita uma nova instância em vez de descartar as antigas. Não é migração.

## Bancada isolada
- 2–4 tipos distintos, uma unidade de cada; calcula efeitos com duas ou mais fontes reais, independente de ordem. Índices I–III continuam índices de origem, não potência final.
- Prévia só revela efeito se duas fontes selecionadas já o têm conhecido pelo personagem; não revela validade, número de efeitos ocultos, sinergia nem impureza antecipadamente.
- Tentativa válida cria instância única, consome insumos, aprende apenas nas fontes reais e registra recibo. Falha consome insumos e tempo no modelo de QA, como acontece para pares no runtime. Duração fixa de 50 min é extensão hipotética a 3/4 fontes. Relógio de teste não avança mundo, não altera biologia.
- Idempotência por ID de transação e assinatura ordenada. Estoque insuficiente, instância cheia, duplicação e comandos inválidos rejeitados sem mutação.
- Precedência A2: Impuro > sinergia aprovada > comum. Poção da Fada preserva todos os efeitos; sinergias candidatas não nomeiam preparados. Comum não recebe nome/família por dominância enquanto fórmula estiver aberta.
- Uso de instâncias experimentais sempre bloqueado; nenhum efeito removido, nenhuma potência ou duração inventada. Purificação permanece gate bloqueado sem regra aprovada. Não concede transformações permanentes, bálsamos, venenos executáveis ou bônus de sinergia. As cinco famílias existentes mantêm suas distinções; classificação completa e administração ficam em revisão.

## QA
node tests/qa_dg06_alquimia.mjs testa os 6105 pares de curadoria (1365 válidos / 4740 sem interseção), todas as respectivas transações e repetição; vetores sintéticos de 3–4 fontes, descoberta, sigilo, sinergia, impureza, ausência de aprovação, conservação, limite e roundtrip JSON. CI roda também QA DG-02, DG-03 e DG-05. Não houve teste visual, Caderno do Bruxo na UI, integração ao calendário ou save real. Sem homologação autoral dos valores nem autorização de publicação. Próximos pontos: confirmar títulos DG-06/DG-07 no roadmap original, resolver dominância, potência/duração, purificação e vias de aplicação antes de integrar.
