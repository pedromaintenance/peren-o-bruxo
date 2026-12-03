# Dossiê geral de decisões curatoriais — Ciclo VIII

**03/12/2026 · Handoff documental, não homologação.** Base `f98b8c189164169fecc1b82937d768ed28ef6326`. [Backlog estruturado](../data/dossie-decisoes-curatoriais-v1.json). Consolida 54 decisões de sete pareceres em 13 pacotes, com os 14 CRAFT-D indexados. Não substitui a Constituição nem o roadmap.

## Baseline e precedência

Releitura dos compilados: 2.785 itens, 2.316 receitas (1.744 alquímicas, 572 não alquímicas), 111 ingredientes, 53 efeitos, 0 efeitos isolados, 135 equipamentos PHB, 102 receitas com requisito inválido, 0 referências quebradas. A2 prevalece sobre A1: Impuro apenas por incompatibilidade aprovada; sinergia aprovada tem precedência sobre nome dominante comum, todos efeitos mantidos. Poção da Fada continua aprovada, oito candidatos não. S1 (07/11) dispensa retrocompatibilidade na pré-alfa, não integridade da partida atual: nova chave e aviso são permitidos, nunca apagar dados antigos automaticamente. A versão pré-alfa no repo aponta para source_commit=179aea81fcef4072e66a9573edf65b9fee7d609d e bundle game-EO8bYIYX.js; identificação estática, não validação de Pages.

## Backlog transversal

| Pacote | Tema | Prioridade | Dependências | Decisões originais |
|---|---|---|---|---|
| DG-01 | Integridade dos dados | P0 | — | ENC-01, EQP-08 |
| DG-02 | Núcleo alquímico, descoberta e legado | P0 | DG-01 | — |
| DG-03 | Semântica e aplicação dos 53 efeitos | P0 | DG-02 | — |
| DG-04 | Identidade, slots e combate | P0 | DG-01 | FOR-02, FOR-03, JOI-01, JOI-02, JOI-05, CUR-05, CUR-06, ENC-06, EQP-01, EQP-02 |
| DG-05 | Logística, sobrevivência e ferramentas | P0 | DG-03, DG-04 | CUR-01, CUR-08, COZ-01, COZ-05, EQP-03, EQP-04, EQP-05 |
| DG-06 | Cadeias materiais e trabalho artesanal | P1 | DG-04 | FOR-01, FOR-04, JOI-03, JOI-04, CUR-02, COZ-04, COZ-06, ESC-02, ESC-03, ENC-02, EQP-06 |
| DG-07 | Culinária material | P0 | DG-03 | COZ-02, COZ-03, COZ-07 |
| DG-08 | Escrita, aprendizagem e acesso à magia | P0 | DG-03 | ESC-01, ESC-04, ESC-05, ESC-06, ESC-07 |
| DG-09 | Relíquias e artefatos | P0 | DG-03, DG-04, DG-06 | ENC-04, ENC-05, ENC-07 |
| DG-10 | Ecologia, proveniência e cosmologia | P0 | — | FOR-05, JOI-07, CUR-03, CUR-04, ENC-03 |
| DG-11 | Mercados e economia do trabalho | P1 | DG-05, DG-06, DG-07, DG-08, DG-09, DG-10 | FOR-06, JOI-06, JOI-08, CUR-07, COZ-08, ESC-08, ENC-08, EQP-07 |
| DG-12 | Textos, metadados e sinergias | P1 | — | — |
| DG-13 | QA e publicação isolada | P0 release | DG-01, DG-02, DG-03, DG-04, DG-05, DG-06, DG-07, DG-08, DG-09, DG-10, DG-11, DG-12 | — |

As prioridades são propostas de execução, não soma de P0 por item. DG-10 e DG-12 podem ocorrer em paralelo. DG-13 é gate incremental de cada entrega e integração final, não impedimento a prototipar. Cada decisão original mantém sua redação e fonte no JSON.

## Contratos e critérios de aceite

### DG-01 — Integridade dos dados

**P0 · correção experimental**. Roadmap: CRAFT-D12.

**Encaminhamento:** Omitir requisito zero do cristal maior, nunca substituir por 1. Pá e rótulos em patch separado; preservar IDs.

**Aceite:** 102 zeros removidos na cópia experimental, 11 positivos mantidos, 113 receitas equivalentes em insumos positivos, 0 referências quebradas. Comparar compilado e laboratório.

### DG-02 — Núcleo alquímico, descoberta e legado

**P0 · lei aprovada; parâmetros abertos**. Roadmap: CRAFT-D01, CRAFT-D02, CRAFT-D03, CRAFT-D04, CRAFT-D05, CRAFT-D08, CRAFT-D14.

**Encaminhamento:** Reutilizar protótipos já documentados após verificar fonte real. Efeitos por tipos distintos, compatibilidade antes de sinergia; não reduzir mistura a receita fixa. Classificar 1744 receitas legadas sem apagar.

**Aceite:** Comutatividade; repetição não duplica fontes; 3+ tipos; interseção vazia; Poção da Fada; Impuro aprovado; multiefeito comum; inventário atômico; rastrear todas as receitas legadas.

### DG-03 — Semântica e aplicação dos 53 efeitos

**P0 · lei aprovada; parâmetros abertos**. Roadmap: CRAFT-D06, CRAFT-D07.

**Encaminhamento:** Definir alvo, potência, duração, aplicação, resistência, acumulação e persistência. Separar recursos correntes/máximos/taxas; doenças, vampirismo e vias de veneno. Taxonomia não é fórmula aprovada.

**Aceite:** 53 contratos com testes ou bloqueios explícitos; mistura híbrida preservada; doença e transformação persistentes; sem Stamina nem consumo duplo.

### DG-04 — Identidade, slots e combate

**P0 · decisão de design**. Roadmap: CRAFT-D13.

**Encaminhamento:** Separar forma/material/qualidade/encantamento; joias físicas não conjuram por categoria; armas com papéis táticos, munição e controle; comparar slots simples e modulares.

**Aceite:** Equipar peças conforme contrato; joia comum sem ataque arcano; rede com controle, munição com unidade explícita; gravação correta da build atual.

### DG-05 — Logística, sobrevivência e ferramentas

**P0 · decisão de design**. Roadmap: CRAFT-D09.

**Encaminhamento:** Examinar fome/sono da fonte pré-alfa; definir bolsas, recipientes, luz, abrigo, carga, pesca, mineração e consumíveis. Não fundir IDs ger/phb automaticamente.

**Aceite:** Bolsa, ração, antídoto, pesca e picareta com função contextual testada; distinguir recipiente e conteúdo; sem duplo débito ou perda de itens por excesso.

### DG-06 — Cadeias materiais e trabalho artesanal

**P1 · decisão de design**. Roadmap: CRAFT-D09, CRAFT-D13.

**Encaminhamento:** Refino, lingotes, gemas, fibras, utensílios, escrita e suporte físico de encantamento; distinguir operação implícita de etapa explícita. Ferrugem/Ouro Rúnico não canonizados por inferência.

**Aceite:** Cinco lingotes com uso decidido ou justificativa de reserva; grafo sem ciclo produtivo infinito; amostras de cada ofício; insumos correspondem à forma.

### DG-07 — Culinária material

**P0 · decisão de design**. Roadmap: —.

**Encaminhamento:** Rever Guisado de Caatinga, Prato dos Anões, Chá dos Sonhos e Ensopado de Algas; coerência de nome, técnica e insumo sem presumir toxicidade real ou tradição regional.

**Aceite:** 16 receitas com justificativa material; quatro casos resolvidos ou bloqueados; manter IDs e distinguir tradição de topônimo.

### DG-08 — Escrita, aprendizagem e acesso à magia

**P0 · decisão de design**. Roadmap: —.

**Encaminhamento:** Distinguir suporte, cópia, pesquisa, leitura, conhecimento, conjuração e XP. Rever 34 grimórios sem receita e 29 utilidades com fallback arcano; autonomia e mortos exigem deliberação.

**Aceite:** 320 receitas e 34 sem receita com política de acesso; aprendizagem coerente entre interfaces; utilidade sem dano indevido; consumo/XP testados.

### DG-09 — Relíquias e artefatos

**P0 · decisão de design e autoral**. Roadmap: —.

**Encaminhamento:** Separar objetos consumíveis, tomos, focos e relíquias; seleção por natureza não paridade. Três artefatos fabricáveis confirmados na fonte não homologados para produção ordinária.

**Aceite:** 253 relíquias com classe e política de aquisição; 113 receitas rastreadas; nenhum artefato liberado sem decisão; poderes contextuais testados.

### DG-10 — Ecologia, proveniência e cosmologia

**P0 · decisão autoral**. Roadmap: —.

**Encaminhamento:** Preservar cinco localizações históricas com seus diferentes estatutos; 106 zonas procedurais sem homologação, 11 P0 prioritários. Não confundir Golzdov/Kindau, fibra Yokai ou cristais de alma; distinguir origem editorial e habitat.

**Aceite:** 111 IDs e 53 efeitos preservados; zonas sem evidência explicitamente não homologadas; nenhuma origem, captura de alma ou drop de pessoas inventado.

### DG-11 — Mercados e economia do trabalho

**P1 · decisão de design**. Roadmap: CRAFT-D10.

**Encaminhamento:** Testar estoque, tempo, trabalho, rotas, extração, fabricação e venda; corrigir quotas após determinar funções. Não confundir projeção estática e lucro real.

**Aceite:** Uma cadeia viável por ofício; compra/venda, estoque, XP, arbitragem e escassez testados; nenhuma revisão indiscriminada de preços.

### DG-12 — Textos, metadados e sinergias

**P1 · decisão editorial**. Roadmap: —.

**Encaminhamento:** Betta, Beladona, Escamas de Piranha, Ovos de Tordo, curar_doenca/voar e oito combos candidatos. Cinco fortes, dois não promover, um condicional. Conferir sincronização do catálogo.

**Aceite:** Diff textual separado; atributos e IDs iguais; Poção da Fada preservada; candidatos não executáveis até aprovação.

### DG-13 — QA e publicação isolada

**P0 release · gate incremental**. Roadmap: CRAFT-D11, CRAFT-D12.

**Encaminhamento:** Verificar fonte de VERSION.txt e bundle, branch isolada, pequenos commits e CI. S1 permite nova partida com chave distinta; não apagar dados antigos; promoção não automática. Gate por pacote, não bloqueio de protótipos.

**Aceite:** Hash, build, CI, smoke navegador, Pages e cache conferidos; partida salva corretamente; combate, coleta, mercado, oficinas, PWA e clássico preservados; teste humano quando necessário.

## Ordem de execução

1. DG-01: baseline e correção experimental
2. DG-02 e DG-04: protótipos independentes após DG-01
3. DG-10 e DG-12: deliberação editorial em paralelo
4. DG-03: semântica sobre núcleo
5. DG-05, DG-06, DG-07, DG-08 conforme dependências
6. DG-09: após suportes e funções
7. DG-11: economia após funções
8. DG-13: gate incremental por entrega e integração final

Primeiro ciclo técnico recomendado: DG-01 em branch isolada, omitindo 102 requisitos zero sem alterar os 11 positivos, níveis, custo material ou IDs. Pá em patch separado. Não mexer no catálogo ativo neste ciclo. DG-02 começa por confirmar a fonte experimental e classificar as 1.744 receitas legadas, sem criar uma lista fixa de receitas para a alquimia emergente.

## Limites

54 IDs únicos conciliados, 14 CRAFT-D indexados, dependências acíclicas, fontes com SHA. Taxonomia SEM-D continua no documento de 53 efeitos; prioridades editoriais não são severidades confirmadas de runtime. Nenhum pacote foi homologado, implementado ou testado em execução. Nenhum catálogo ativo, gerador, receita, economia, save, arte ou lore mudou. Em engenharia: curadoria e implementação coordenadas; decisões de cânone e promoção reservadas ao criador.
