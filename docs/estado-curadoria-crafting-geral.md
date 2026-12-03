# Estado da curadoria geral de crafting — Peren, o Bruxo

**Atualizado:** 07/11/2026 · **Responsabilidade deste chat:** curadoria e auditoria editorial. **Fora do escopo:** editar receitas, fórmulas, UI, rendimento, preços, loot, saves ou game engine sem aprovação e coordenação com o fluxo de mecânicas.

## Cobertura

| Frente | Objetos / receitas revisados documentalmente | Estado |
|---|---|---|
| Alquimia — ingredientes | 111 ingredientes, 53 efeitos, 111 auditorias ecológicas, 106 pareceres territoriais procedurais e cinco localizações preservadas historicamente | Revisão inicial documentada; decisões autorais abertas |
| Forja | 89 receitas; 84 equipamentos de 7 linhagens e 5 lingotes | Reconstrução estática + alertas por receita |
| Joalheria | 14 receitas de anel/colar | Reconstrução estática + alertas de materiais e slot |
| Curtume | 20 receitas de vestimentas/bolsas | Reconstrução estática + alertas de ofício e equipamento |
| Cozinha | 16 receitas | Reconstrução estática + 16 pareceres de coerência gastronômica |
| Escrita | 320 receitas de grimórios | Reconstrução estática; 34 grimórios sem receita |
| Encantamento | 113 receitas de relíquias | Reconstrução estática; 102 insumos de quantidade zero; 140 relíquias sem receita |
| Materiais-base gerais | 33/33 | Matriz de emprego e dúvidas de proveniência; 15 sem uso positivo em qualquer receita gerada, incluindo as 4 alquímicas específicas |
| Objetos de suprimento iniciais | 20 entradas de GEAR | Classificação do gerador; 4 fórmulas alquímicas diretas associadas |
| Equipamentos PHB sem receita | 135 entradas inferidas por reconciliação do manifesto | **Não houve exame individual das fichas compiladas** |

**A contagem integral do gerador fecha: 2.785 itens e 2.316 receitas.** As 572 receitas não alquímicas foram reconstruídas em matrizes por ID e com requisitos, resultados e alertas editoriais. Os dados compilados grandes permanecem sem conferência integral campo a campo por limitação da leitura do conector.

## Dossiês de referência

- **[Relatório geral das sete estações](auditoria-crafting-geral-v1.md):** metodologia, reconciliação dos 2.316 registros, P0, 16 comidas, 33 matérias-primas, slots, produção, economia e próximas decisões.
- **[Matriz de 139 receitas de produção tradicional](../data/auditoria-crafting-nao-alquimico-v1.json):** Forja, Joalheria, Curtume e Cozinha, mais 139 produtos e 33 matérias-primas de base.
- **[Matriz de 433 receitas de Escrita e Encantamento](../data/auditoria-crafting-escrita-encantamento-v1.json):** 320 grimórios, 113 relíquias, 34 magias e 140 itens mágicos sem receita, com IDs e insumos reconstruídos.
- **[Curadoria dos ingredientes](estado-curadoria-ingredientes.md)** e [fechamento territorial](fechamento-primeira-passagem-territorial-ingredientes.md): discussão de ecologia e alquimia, não substituir pela auditoria de outros ofícios.
- **[Roadmap das mecânicas e menus](roadmap-crafting-mecanicas-menus.md):** contrato dos sete ofícios, distinção entre orientação por receitas tradicionais e experimentação livre.

## Handoff prioritário

| Prioridade | Achado | Responsável por implementação | Critério de aceite |
|---|---|---|---|
| **P0** | 102/113 receitas de encantamento com quantidade **0** de Cristal de Alma Maior | Mecânicas e dados | Definir omissão condicional de requisito inexistente; manter nível, valores e saves; testar Laboratório e 113 receitas |
| **P0** | Joias enviadas ao slot de relíquia; luvas/botas/capuzes compartilham slot único com peitorais; bolsas não possuem fluxo de equipar | Equipamento, UI e persistência | Decidir contratos de slots e bônus, sem quebrar equipamentos já equipados no save |
| **P1** | Cinco lingotes produzidos e não consumidos; 70 receitas usam minérios brutos em vez de lingotes | Forja/economia | Decidir cadeia de refino e migração das 98 fichas de equipamento |
| **P1** | 16 receitas culinárias com incoerências nome/insumo e o mesmo efeito de cura | Curadoria + Cozinha | Revisar individualmente as 16 e obter decisão autoral antes de alterar |
| **P1** | Produção de grimórios em Linho de Deméter, sem Pergaminho Vazio; 34 não fabricáveis | Escrita | Decidir suporte de escrita e modos de aquisição dos itens de alto nível |
| **P1** | Encantamentos selecionados por índice par, sem equipamento-base; 140 relíquias sem receita | Encantamento | Distinguir item físico, ritual e tipo de relíquia, com seleção autoral |
| **P1** | 15 materiais sem emprego em receita do gerador | Curadoria de materiais + Mecânicas | Escolher uso econômico, comercial ou de crafting; nenhum item deve ganhar origem regional arbitrária |
| **P2** | Falta de custo de trabalho, operações e progressão perceptível específica para quatro ofícios tradicionais | Design dos ofícios | Definir qualidades, ferramentas, oficinas e tratamento de insumos por ofício, com testes |

Nenhum desses pontos foi implementado neste ciclo. Esta lista é uma **fila de decisões e QA**, não autorização para mexer em dados em produção.

## Critérios para os próximos lotes de auditoria

1. Revisar **cada objeto e seus insumos** usando a matriz por ID: nome, corpo/material, técnica, local, valor, uso e efeito real no motor.
2. Diferenciar achado **objetivo** (quantidade zero, ausência de etapas, slot incorreto) de **opção de design** (forjar metal bruto, usar linho em grimório, nomes da culinária).
3. Quando houver discrepância, oferecer opções com trade-offs e recomendar a menos destrutiva, sem declarar uma solução canônica por inferência.
4. Para lore, não equiparar nome de região à origem do recurso, nem supor que uma ocupação econômica documentada comprove todas as mercadorias dali.
5. Para engenharia, comparar futuramente os JSONs compilados do clássico/Phaser e verificar o comportamento real, sem apagar saves.

**Último marco:** auditoria documental inicial de todos os sete ofícios, com 33 materiais e 572 receitas tradicionais/não alquímicas rastreados, 102 alertas objetivos de quantidade e backlog editorial separado da implementação.

## Primeiro aprofundamento — Forja 89/89 (08/11/2026)

- [**Parecer de Forja — 89 receitas, 7 linhagens, 12 formas e 5 lingotes**](parecer-forja-cadeia-produtiva-equipamentos-v1.md) publicado com alternativas de refino, slots e validação da economia.
- [**Matriz individualizada**](../data/auditoria-forja-89-v1.json): 84 peças e 5 lingotes, insumos, requisitos, flags, lacunas da forma e linhagem, seis decisões `FOR-01` a `FOR-06` **não aprovadas**, e um cenário quantitativo condicional de preços.
- Achados: **60** equipamentos usam minério bruto e **0** usa os 5 lingotes; **49** armas recebem Defesa não aplicada via slot `weapon` no clássico; **35** escudos/armaduras compartilham `armor`; **7** arcos consomem Ironwood.
- Cenário **hipotético** da Forja em Thargrid, com Comércio 9 e materiais supostamente compráveis: **18** saldos positivos, **1** nulo e **70** negativos. **Não** equivale a lucratividade real: loja/estoque, trabalho, coleta e transportes não foram simulados.
- Correção de referencial de mundo: **Golzdov e Kindau são entidades distintas**. `Osso de Golzdov` não vira material do cadáver de Kindau por analogia.
- **0 decisões mecânicas aprovadas**; nenhum produto, receita, status de slot, preço, atributo, engine, save ou loot foi alterado. Próximo aprofundamento: **Joalheria 14/14**, com os mesmos critérios.

## Segundo aprofundamento — Joalheria 14/14 (08/11/2026)

- [Parecer da Joalheria](parecer-joalheria-14-gemas-slots-mercados-v1.md) e [matriz dos 14 pareceres](../data/auditoria-joalheria-14-v1.json), com oito questões `JOI-01` a `JOI-08` **não aprovadas**.
- **Sete pares Anel/Colar** são equivalentes em insumos e atributos; **seis gemas específicas** não participam de receita do gerador; Pó de Gema participa de **14 Joias + 113 Encantamentos**.
- Os **14 acessórios são equipados como relíquias** no clássico, competem pelo mesmo slot e, conforme `useRelic()`, ativam ataque arcano padrão, embora as receitas não contemplem Encantamento. A Defesa cadastrada não entra diretamente no cálculo do atributo do slot.
- `vendorStock()` não oferece `acessorio` nos perfis de mercador; Joalheria existe somente em **Thargrid** e **Shadar-Riverie** no cadastro atual. O personagem inicia com proficiência zero e a menor receita exige 12, mas há tutores nessas cidades.
- Simulação condicional em ambos os polos, com Comércio 9 e estoque hipotético: **14/14 saldos negativos em cada cidade**; não é lucro/prejuízo real. Nenhuma origem das gemas ou mudança de preço foi homologada.
- **0** alterações no catálogo jogável, slots, engine, assets, receitas, mercado, save ou canon. Próximo ciclo proposto: **Curtume, 20/20**.

## Terceiro aprofundamento — Curtume 20/20 (09/11/2026)

- [Parecer das 20 receitas de Curtume](parecer-curtume-20-materiais-bolsas-e-slots-v1.md) e [matriz individualizada](../data/auditoria-curtume-20-v1.json) publicados, com **oito decisões CUR-01 a CUR-08 ainda não aprovadas**.
- **Quatro materiais × cinco formas**: 16 peças de `armadura` e quatro Bolsas de Coleta `utilitario`. **15/20 receitas** usam insumos têxteis; não existe neste grafo receita de curtimento/tecelagem/fiação anterior aos materiais.
- No clássico, **16 peças** concorrem pelo slot único `armor`; **quatro bolsas** têm Defesa no cadastro mas não podem ser equipadas pelo botão normal e não alteram `gather()` nem capacidade de carga.
- **Couro Curtido** atende a cinco receitas de Curtume e 35 de Forja; **Linho de Deméter**, a cinco de Curtume e 320 de Escrita. Não presumir produção local de linho pelo templo de Deméter.
- **Fibra de Aranha Yokai** exige revisão taxonômica e de proveniência: povo Yokai e tipo `yokai` não são categorias automaticamente equivalentes. Propostas de aranhas inteligentes em Eldroth não foram homologadas.
- Simulação condicional de compra e venda, Comércio 9, nas quatro cidades com Curtume: **15 saldos positivos, cinco negativos** em cada cidade, sem confirmar estoques, trabalho ou custos de rota. Não é lucratividade real.
- **0** alterações em receitas, itens, equipamento, mercado, motor, Phaser, saves, loot ou canon. Próximo ciclo: **Cozinha 16/16**.

## Quarto aprofundamento — Cozinha 16/16 (09/11/2026)

- Publicados o [parecer completo da Cozinha](parecer-cozinha-16-alimentacao-efeitos-e-procedencia-v1.md) e a [matriz individualizada das 16 receitas](../data/auditoria-cozinha-16-v1.json), com **oito decisões COZ-01 a COZ-08 ainda não aprovadas**.
- **16/16** refeições usam dois ingredientes e rendem duas porções; todas possuem `Restore Health` com potência de **10 a 25**, sem redução de fadiga, saciedade ou integração à viagem no clássico.
- Quatro casos de prioridade **P0**: **Guisado de Caatinga** (Presa de Javali), **Prato dos Anões** (Chifres de Alce), **Chá dos Sonhos** (Cogumelo de Raiz, com Dano à Saúde na curadoria alquímica) e **Ensopado de Algas** (nenhum ingrediente identificado como alga). P0 significa pendência editorial, **não** comprovação de toxicidade ou impossibilidade mágica.
- Cozinha disponível em **Portomonte, Drakport e Além Sul**. Peren começa em Cozinha **12**, com **cinco** receitas de nível **8** no alcance da perícia, condicionado a obter os insumos.
- Simulação **condicional**, Comércio 9: Portomonte **5 positivos / 11 negativos**, Drakport **7 / 9**, Além Sul **6 / 10**. A projeção de sortimento inicial não encontrou os dois insumos de nenhuma receita simultaneamente nos mercadores; isso **não** exclui coleta, inventário próprio ou dias posteriores.
- **Marco:** os **139/139** registros da produção tradicional (Forja 89, Joalheria 14, Curtume 20, Cozinha 16) receberam agora aprofundamento individualizado. Permanecem os **320 de Escrita** e **113 de Encantamento** para análise de segundo nível.
- **0** alterações em receitas, itens, atributos, mercado, engine, saves ou lore. Próxima etapa: **Escrita**.

## Quinto aprofundamento — Escrita 320/320, 34 grimórios sem receita e QA do compilado (10/11/2026)

- Publicados [parecer de Escrita](parecer-escrita-320-grimorios-conhecimento-circulacao-v1.md) e [matriz individual dos 320 grimórios](../data/auditoria-escrita-320-v1.json), com **oito decisões ESC-01 a ESC-08** pendentes.
- Os **354 grimórios** derivam das magias indexadas; **320 têm receitas** (D&D níveis 0–7) e **34 não** (níveis 8–9). Os 34 não aparecem em lojas ordinárias, missões ou drops do motor clássico examinado, não sendo prova de impossibilidade de obter em versões futuras.
- O conjunto de 320 receitas exige **640 Linhos de Deméter + 608 Tintas Rúnicas** para fabricar uma de cada. O **Pergaminho Vazio** existe no catálogo mas não é insumo dessas receitas. Escrita e Arcanismo são gates diferentes; métodos de leitura dão **9 vs 12 XP** de Arcanismo.
- **29** das magias fabricáveis com função `utilidade` possuem tipo de combate `arcane` genérico; isso pede distinção entre conhecimento, mundo e uso em combate. A triagem semântica inicial tem **24 P0, 205 P1 e 91 P2**, sem homologação automática.
- **QA integrado de dados:** pela primeira vez os dois compilados grandes de [itens e receitas foram lidos integralmente](qa-crafting-compilado-2026-11-10.md). **572/572** receitas não alquímicas conferidas com os registros do compilado, **0 referências quebradas** e **102 requisitos com quantidade zero em Encantamento**, com [IDs individualizados](../data/qa-crafting-compilado-2026-11-10.json). Essa checagem supera a antiga ressalva de leitura, **mas não** executa teste em jogo nem valida Phaser.
- **0** alterações em itens, receitas, magias, atributos, mercados, gerador, motores, saves ou cânone. Próximo ciclo: **Encantamento 113/113**.


## Sexto aprofundamento — Encantamento 113/113 (03/12/2026)

- [Parecer de Encantamento](parecer-encantamento-113-reliquias-suportes-v1.md) e [matriz por ID](../data/auditoria-encantamento-113-v1.json): 113 receitas e 140 relíquias sem receita, 253 itens. Classificação semântica preliminar, não revisão integral de poderes.
- 102 requisitos zero; 113 sem corpo físico; três artefatos fabricáveis confirmados na fonte, com alerta de raridade. Oito decisões ENC-01 a ENC-08 não aprovadas.
- Aprofundamento editorial inicial: **572/572 receitas não alquímicas**. Nenhuma alteração em catálogo ativo, gerador, gameplay, saves ou cânone. Próximo: 135 equipamentos PHB sem receita.


## Sétimo aprofundamento — Equipamentos convencionais PHB 135/135 (03/12/2026)

- [Parecer dos 135 equipamentos](parecer-equipamentos-phb-135-v1.md) e [matriz individual](../data/auditoria-equipamentos-phb-135-v1.json): 37 armas, 98 utilitários, 0 receitas como produto ou insumo; oito decisões EQP-01 a EQP-08 não homologadas.
- Tabelas do PHB confrontadas (PDF 152–153; impressas 151–152). Pá omitida pelo filtro de comprimento; sete armas com munições candidatas; ataque derivado do preço; 98 utilitários sem ação normal de uso/equipar no clássico. Projeção do dia 1: 8 armas e 2 utilitários distintos no sortimento. Não equivale a teste de jogo.
- Nenhum catálogo jogável, save, fórmula, ID, engine ou cânone foi alterado. Próximo: dossiê consolidado de decisões P0 e handoff de mecânicas, com critérios de teste.


## Oitavo aprofundamento — Dossiê geral de decisões (03/12/2026)

- [Dossiê transversal](dossie-geral-decisoes-curatoriais-v1.md) e [backlog estruturado](../data/dossie-decisoes-curatoriais-v1.json): 54 decisões em 13 pacotes, 14 CRAFT-D indexados, dependências e critérios de aceite. Nenhuma nova decisão homologada.
- Baseline revalidado: 2.785 itens, 2.316 receitas, 111 ingredientes, 53 efeitos, 102 requisitos inválidos, zero referências quebradas. S1 prevalece: compatibilidade histórica de pré-alfa dispensada, integridade da partida atual obrigatória.
- Próximo: DG-01, correção experimental isolada dos 102 requisitos zero, preservando 11 positivos e IDs; Pá em patch separado. Nenhum runtime ou catálogo ativo modificado.
