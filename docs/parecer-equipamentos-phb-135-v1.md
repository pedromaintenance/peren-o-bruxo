# Equipamentos convencionais PHB — 135 pareceres por ID

**03/12/2026 · Parecer editorial, não homologado.** Base `02eb5311e6bd7bb9143e13712b1665d4c524920f`. [Matriz individualizada](../data/auditoria-equipamentos-phb-135-v1.json). Confronto integral de itens/receitas compilados e tabelas do Livro do Jogador, PDF do projeto pp. 152–153 (impressas 151–152). Nenhum dado jogável alterado.

## 1. Escopo e extração

135 IDs únicos: 37 armas e 98 utilitários. Nenhuma armadura convencional veio deste recorte de duas páginas (armaduras e escudos são tratados em outra seção); isso não significa que o jogo não tenha armaduras de Forja. 0 receitas produzem ou consomem PHB; 0 recompensas cadastradas de missão apontam para esses IDs. O gerador lê preço, nome e página; calcula preço em moedas do jogo a partir de po ×10, pp ×1, pc ×0,1, arredonda e impõe mínimo 1. Nível = min(5,max(1,round(preço/115)+1)); ataque = 5+int(preço^0,42). Peso, propriedades, dano original e alcance não são importados. A tabela de utilitários tem 99 entradas: **Pá**, 2 po, 2,5 kg, é omitida pelo filtro len(name)<3. A matriz registra a lacuna sem criar novo ID. A grafia Beste Leve consta na fonte; não corrigir ID silenciosamente. A entrada Zarabatana (50) fica sob Munição, não sob armas: propor nome de projétil apenas após confirmação editorial.

## 2. Armas

37 armas equipáveis pelo fluxo clássico. `attack()` aplica dano genérico tipo arma; `atk()` soma ataque da ficha, sem verificar propriedades ou munição. Sete armas possuem munições candidatas (dois arcos, três bestas, funda e zarabatana), quatro lotes existentes. Rede tem ataque 7 apesar de não ter dano na fonte; zarabatana 11 apesar de dano fixo 1; besta de mão 21 contra espada grande 18. Não usar dados D&D como fórmula obrigatória; propor papéis táticos, alcance, controle, recarga e escolha de material antes de rebalancear. 26 armas têm aproximação semântica a formas das sete linhagens existentes, não são equivalências nem novas receitas. As demais exigem revisão de suporte específico. Cada arma tem resumo de propriedades, dano e peso da tabela original para referência.

## 3. Utilitários

Todos os 98 são categoria utilitario e não recebem botão Usar/Equipar na interface normal do clássico. A rotina de coleta seleciona material/ingrediente; não há receita nem missão PHB. Isso não impede venda, aquisição por outros mecanismos futuros ou acesso em versões diferentes. As famílias abaixo são propostas de função, não mudanças de categoria.

| Família | Total |
|---|---:|
| comercio | 2 |
| consumivel | 11 |
| controle | 3 |
| armazenamento | 14 |
| municao_suporte | 2 |
| instrumento | 6 |
| exploracao | 11 |
| foco | 13 |
| luz | 6 |
| escrita | 9 |
| acampamento | 3 |
| coleta | 2 |
| vestuario | 6 |
| ferramenta | 6 |
| municao | 4 |

Há 17 objetos com candidatos de sobreposição/contraste no catálogo: antídotos, poções, rações, recipientes, cordas, tochas, suportes escritos, instrumentos e acampamento. A ração PHB não é a ração ger consumida em travel(); poção e antídoto PHB não passam por usable(). Não fundir IDs nem converter categorias sem revisar inventário, preço, receitas, saves e regras de uso. Foco arcano, foco druídico e símbolo sagrado são grupos da tabela original, não relíquias nem prova de uma tradição da Carcaça. A matriz individual distingue livro em branco, tinta comum, tinta rúnica, munição e recipientes.

## 4. Distribuição comercial

Reconstrução estática de vendorStock com todos os itens compilados, quotas, ranking hash e limite de nível. No clássico, mercador de forja oferece três armas; mineração oferece um utilitário; demais perfis não oferecem essas categorias. Concorrência com equipamentos e utilitários próprios do jogo incluída. No dia 1, 8/37 armas e 2/98 utilitários PHB aparecem em ao menos um mercador. Em 10 rotações (dias 1–30): 31/37 e 15/98, respectivamente. Não é simulação de acesso real, estoque, quantidades, deslocamento, preço efetivo ou pré-alfa. A luneta tem valor cadastral 10.000; o preço deriva diretamente da fonte, sem análise de acessibilidade. Não ajustar preços em massa.

| Cidade | Armas PHB dia 1 | Utilitários PHB dia 1 |
|---|---:|---:|
| Portomonte | 0 | 0 |
| Thargrid | 1 | 1 |
| Ironwood | 1 | 0 |
| Garganta | 1 | 1 |
| Drakport | 1 | 0 |
| Boca do Abismo | 1 | 0 |
| Shadar-Riverie | 2 | 0 |
| Além Sul | 3 | 0 |
| Eldroth | 0 | 0 |

## 5. Decisões propostas (não aprovadas)

| ID | Tema | Recomendação |
|---|---|---|
| EQP-01 | Identidade de arma | Separar forma, material, ataque e função; rede e zarabatana merecem primeiro teste. |
| EQP-02 | Munição | Definir unidade de lote, consumo e recarga; evitar penalidade retroativa de saves. |
| EQP-03 | Ferramentas | Distinguir requisito, bônus contextual e ferramenta durável; mineração, pesca e cozinha como pilotos. |
| EQP-04 | Consumíveis | Resolver rações, antídotos e poções em relação aos IDs ger; não fundir automaticamente. |
| EQP-05 | Inventário | Definir recipientes, capacidade, abrigo, luz e peso; não descartar excesso. |
| EQP-06 | Ofícios | Integrar suportes de escrita, focos, joias, armamento e roupa; evitar receitas forçadas. |
| EQP-07 | Aquisição | Avaliar sortimentos, especialização e circulação; não canonizar fonte regional por inferência. |
| EQP-08 | Extração | Revisar Pá omitida, nomes e unidades; preservar IDs e separar novas entradas de correções. |

## 6. QA e continuidade

135 registros únicos, 37 fichas de arma cruzadas com a tabela, 98 pareceres individuais de utilitários, 0 receitas PHB, 0 links candidatos quebrados. A triagem P0/P1/P2 é editorial, não severidade de bug de runtime; 31 P0, 59 P1, 45 P2. Não houve testes de jogo, inspeção integral de mecânicas da pré-alfa ou alteração de ativos. Próximo ciclo: consolidar decisões P0 de todos os ofícios, separar correções objetivas de opções autorais e preparar handoff de implementação/testes. Reabrir a curadoria alquímica quando forem definidos efeitos e migração das 1.744 receitas.
