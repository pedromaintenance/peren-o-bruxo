# Encantamento — 113 receitas e 253 relíquias

**03/12/2026 · Parecer editorial não homologado.** Base `395ab90bd0c48f453c2b49e0a7535f1fe878f88e`. [Matriz individual](../data/auditoria-encantamento-113-v1.json). Nenhuma edição do catálogo ativo, gerador, economia, gameplay ou saves.

## 1. Reconciliação

Foram lidos integralmente os 2.785 itens, 2.316 receitas, 253 relíquias e matrizes anteriores. As 113 receitas de Encantamento coincidem campo a campo nos requisitos, estação, perícia, nível, resultado e quantidade; referências de insumo válidas. 140 relíquias sem receita. 102 linhas com Cristal de Alma Maior ×0 permanecem inválidas no Laboratório. O gerador escolhe índice de inserção par e nível <5, não natureza nem raridade real do objeto. Níveis de fabricação 32/48/64. 113 receitas sem corpo físico explícito.

Para produzir uma de cada: mat-cristal-de-alma-maior ×11; mat-cristal-de-alma-menor ×113; mat-po-de-gema ×263; mat-tinta-runica ×113. Zero não implica consumo. Não substituir por 1; a proposta de omissão do requisito zero mantém o custo previsto, mas requer aprovação e testes do fluxo de engenharia.

## 2. Famílias editoriais (propostas)

| Família | Total | Fabricável | Sem receita |
|---|---:|---:|---:|
| arma | 28 | 14 | 14 |
| instrumento_ou_objeto_maravilhoso | 41 | 16 | 25 |
| joia_ou_talisma | 39 | 14 | 25 |
| protecao_ou_vestimenta | 32 | 16 | 16 |
| vestivel | 26 | 14 | 12 |
| transporte | 7 | 3 | 4 |
| foco_magico | 26 | 14 | 12 |
| consumivel_ou_municao | 35 | 15 | 20 |
| conhecimento | 8 | 4 | 4 |
| arma_senciente_candidata | 4 | 0 | 4 |
| artefato_fonte | 7 | 3 | 4 |

A classificação é pelo nome e contexto cadastral; não equivale à revisão de cada descrição integral de D&D. Cada ID contém proposta de suporte, operação, alertas e efeito genérico legado. Objetos híbridos podem mudar de família após revisão autoral. Nenhuma classificação entra no runtime.

## 3. Artefatos e erro de extração

O gerador aceita a palavra artefato mas o ramo de raridade padrão atribui incomum (nível 2, valor 270) quando não encontra as outras palavras. Os três artefatos fabricáveis confirmados diretamente nos cabeçalhos do Guia do Mestre do projeto são **Espada De Kas, Livro Dos Grandes Feitos, Olho E Mão De Vecna**. Não importar sua cosmologia como cânone da Carcaça. A fonte os distingue de itens comuns, e o catálogo lhes permite fabricação repetida pela paridade. A lista dos sete últimos itens recebe alerta de artefato; a verificação individual dos outros quatro e a revisão de seus poderes ficam pendentes. Proposta: preservar IDs e suspender qualquer decisão sobre aquisição/fabricação ordinária até definição de identidade, singularidade e procedência; não apagar receitas ou elevar raridade agora.

## 4. Função e integração

No clássico, todos são categoria relíquia e disputam um slot, com bônus passivos genéricos por nível. `useRelic()` aplica arcane: 98, heal: 2, shield: 8, lightning: 2, fire: 3 entre os 113, por palavras no nome; não implementa os poderes individuais da fonte. Cargas de 2+nível por combate. Consumíveis, instrumentos, armamentos e tomos precisam contratos distintos; uma poção não vira equipamento permanente por ter origem no DMG. Não se inferem efeitos de exploração ou comportamento Phaser a partir desse motor congelado.

## 5. Economia condicional

Comércio 9, compra teórica dos insumos positivos e venda da unidade na mesma cidade, fórmulas do clássico. Sortimento reconstruído dia 1 usando todos os itens compilados de categoria material e quotas do mercador, sem simular quantidade, tempo, transporte ou demanda.

| Oficina | Saldo + | Zero | Saldo − | Receitas com todos os insumos no sortimento |
|---|---:|---:|---:|---:|
| Garganta | 113 | 0 | 0 | 0 |
| Boca do Abismo | 113 | 0 | 0 | 0 |
| Shadar-Riverie | 113 | 0 | 0 | 0 |
| Eldroth | 113 | 0 | 0 | 0 |

Cristais de alma, pó de gema e tinta rúnica possuem zonas procedurais, não comprovação de origem ecológica, captura de almas, extração ou propriedade da Corte. A descrição de prisioneiros alimentando uma pedra de encantamento em Jardins da Corte é um gancho cadastrado, não prova de que todo cristal dependa de sacrifício. Peren inicia Encantamento 0, Portomonte sem bancada, menor receita 32. Tutores e deslocamento são barreiras no clássico, não avaliação da pré-alfa.

## 6. Decisões pendentes

| ID | Questão | Recomendação editorial, não aprovada |
|---|---|---|
| ENC-01 | Requisitos zero | Omissão condicional, preservando custo; testar 113 receitas e saves. |
| ENC-02 | Suporte | Separar fabricar corpo, encantar corpo e fabricar objeto ritual; integração com ofícios. |
| ENC-03 | Cristais | Definir o que armazenam, aquisição, consentimento e alternativas; não inventar proveniência. |
| ENC-04 | Artefatos | Revisar raridade da fonte, identidade e singularidade antes de liberar produção. |
| ENC-05 | Consumíveis e tomos | Distinguir consumo, leitura, munição e equipamento; avaliar ofício adequado. |
| ENC-06 | Poderes e slots | Mapear efeitos específicos e contexto; evitar dano arcano universal. |
| ENC-07 | 140 sem receita | Seleção autoral por natureza, raridade e aquisição, não por paridade. |
| ENC-08 | Economia | Medir abastecimento e trabalho no runtime ativo antes de alterar preços. |

## 7. Handoff

Aprofundamento editorial inicial dos seis ofícios não alquímicos: 572/572. Isso não é aprovação de todas as decisões nem implementação. Próximo lote sugerido: auditoria dos 135 equipamentos PHB sem receita, seguida de dossiê consolidado de decisões P0 para o fluxo de mecânicas. Os 111 ingredientes mantêm curadoria anterior. QA estático: 253 IDs únicos, 113 correspondências, 140 sem receita, 102 zeros, nenhuma referência de insumo ausente. Sem teste de gameplay, CI ou Pages neste parecer.
