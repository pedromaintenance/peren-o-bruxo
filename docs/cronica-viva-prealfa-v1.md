# Crônica Viva — Consequências visíveis da Era da Carcaça (v0.1, 03/12/2026)

## Diagnóstico do sistema
A pré-alfa Phaser anterior (`94825492`) tinha relógio erisiano a partir de **922 EC**, sobrevivência mortal com fome/sono e o registro persistente dos três acontecimentos canônicos de 983, 984 e 999 EC. As regras já passavam pelo CI e estavam publicadas apenas em `/prealfa/`, mas os marcos históricos só produziam flags e registros no diário; o campo não possuía um ambiente historicamente alterado. O HUD não era explicitamente inscrito no evento de atualização de relógio.

Esta evolução integra o relógio ao cenário sem alterar a cronologia, as condições biológicas, os saves, o inventário, o preço dos itens, a IA e o combate.

## Variação temporal
O horário é calculado exclusivamente a partir de `worlds.clock` no save; não da hora do computador. Para a pré-alfa, adotamos **iluminação visual provisória**, alterável por balanceamento:

| Horário do mundo | Período | Escurecimento |
| --- | --- | ---: |
| 00:00–04:59 | Madrugada | 34% |
| 05:00–07:59 | Amanhecer | 15% |
| 08:00–16:59 | Dia | 0% |
| 17:00–19:59 | Crepúsculo | 17% |
| 20:00–23:59 | Noite | 34% |

Essas condições não alteram taxas de fome, dano, detecção, sorte, comércio ou criaturas. O jogo continua sem avançar o relógio fora da Carcaça e sem recuperar minutos enquanto a aba está suspensa. A iluminação de cada campo é atualizada em tempo real, inclusive quando Peren está parado.

## Consequências dos marcos históricos

**983 EC — Invasão do Abismo**: quando o relógio efetivamente cruza o marco, a transação existente persiste `abismo_invadido_por_demonios` e `templo_das_sombras_destruido`. Agora o jogador também recebe aviso em tela e a **Boca do Abismo ganha até cinco fendas carmesins cenográficas** geradas em posições livres, próximas à passagem. Cada entrada em nova seed dessa região reproduz as marcas após o evento. Não há demônios adicionados, dano, novos tesouros ou regras inventadas. A posição do Templo das Sombras é desconhecida no mapa da pré-alfa e não foi fabricada.

**984 EC — Golpe em Gualápolis**: aparece aviso em tela, a ocupação fica registrada na crônica e o estado `gualapolis_tomada_pelo_senhor_do_rio` persiste. Gualápolis não integra os nove assentamentos do catálogo atual; **não** é reposicionada em Drakport ou no Rio Ancestral por inferência.

**999 EC — Construção do Templo do Crepúsculo**: aparece aviso em tela, documento histórico e `templo_do_crepusculo_construido`. A localização não é inventada, não são adicionados comerciantes ou serviços extraordinários.

**Notificações**: os avisos são acionados apenas para novos eventos da sessão; os marcos antigos permanecem no diário e na cidade sem reaparecer ao recarregar. Múltiplos marcos disparados por um salto futuro aguardam confirmação em sequência, sem desfazer a viagem. Importar um save histórico não reencena automaticamente os acontecimentos já transcorridos.

## Contratos de segurança
- O módulo `world-epoch.js` é somente de consulta: read-model de datas, flags e biomas; não escreve nem serializa saves.
- Nenhum evento futuro é revelado se o relógio ainda não alcançou o ano, mesmo se um save adulterado possuir flag precoce.
- Fendas são sprites geométricos sem física e não alteram caminhos, coleta, encontros, recompensas ou inventário.
- A tela de marco histórico tem botão de confirmação, pausa a exploração se necessário e não interfere em batalha, tela da morte ou inventário.
- Nada muda no clássico da raiz; a experiência Phaser permanece isolada e em PR draft.

## Testes
`tests/world-epoch.test.mjs` valida intervalos do dia, não vazamento de história futura, visual pós-983 e posicionamento seguro das fendas. `scripts/world-epoch-browser-smoke.mjs` usa Chromium para verificar que dormir na virada de 982→983, 983→984 e 998→999 apresenta os três avisos, que as flags persistem, que as fendas aparecem e que o relógio muda na exploração mesmo com Peren imóvel.

## Próximo desenvolvimento
Para transformar a história em **missões e alterações políticas materiais**, será necessário estabelecer e aprovar: (a) localização e representação de Gualápolis; (b) ruínas do Templo das Sombras; (c) posição e arquitetura do Templo do Crepúsculo; (d) facções e objetivos próprios dos demônios do Abismo; (e) cronograma de mudanças de mercado, territórios e NPCs. Não tratamos fendas cenográficas como substituto de todo esse conteúdo.
