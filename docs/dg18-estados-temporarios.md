# DG-18 — Condições temporárias e resistência
06/12/2026. Base DG17 890448beb6a70af44128fbab04a1b7fb890246bf, run 47688411008 aprovado.
Fontes: DG07 e DG03 pinados em e651f0aaa1e6881cc0123435e59de24717ae200d; DG16 bancada QA, DG17 modelos comparativos, relógio real em carcaca-time.js e progress.js. Os 53 contratos DG07 continuam sem aprovação autoral; não inferir temporalidade pelo grupo.

## Escopo do laboratório
Novo módulo alchemy-conditions-dg18.js encapsula cópia da bancada DG16. Nenhum import por runtime/UI, nenhuma mudança em atributos, combate, fisiologia por magia, catálogo, save schema jogável ou publicação. Cinco efeitos canônicos como cenários QA: aumentar_forca, aumentar_defesa, resistencia_fogo, invisibilidade (alvo Peren); diminuir_forca (alvo fictício qa-target). O alvo fictício não representa IA, combate, veneno ou NPC real. O conjunto é uma seleção de teste, não regra de família. Instância precisa vir da bancada QA, manter família nula e potência/duração finais nulas; re-resolver efeitos e classificação pela curadoria antes do uso. Impuros, instantâneos, permanentes, progressivos e qualquer efeito fora do recorte são bloqueados integralmente.

## Política explícita, não homologada
- Modelo e duração-base (1–1440 min de cenário) escolhidos por comando QA; estimativa DG17 em oitavos da referência, nunca valor de atributo ou percentual de resistência real.
- Resistência é resultado explícito de cenário (pass/resisted/unresolved), sem RNG ou fórmula de combate. Resistido ou indeterminado bloqueia o lote inteiro sem gastar frasco. Essa convenção vem de DG07; custo após resistência e consentimento reais ainda pendentes.
- Empilhamento: uma condição ativa por efeito e alvo, sem soma nem renovação; após expirar/dissipar, nova aplicação possível. Frasco único consumido no sandbox, ledger idempotente por operação; replay não reaplica nem cobra. Nenhum efeito secundário descartado.
- Condições armazenam início e fim absolutos no calendário Carcaça. Relógio único: passTime existente avança envelope, biologia e eventos históricos; outras dimensões congelam tempo. Sem contador separado, sem custo temporal de uso inventado. Expiração em t >= fim. Dissipação é intervenção QA explicitamente autorizada, sem custo adicional; não é feitiço de dissipação. Condições expiradas ficam no histórico de laboratório; política de compactação futura.
- Visibilidade baseada em conhecimento de pelo menos duas fontes; projeção pública não expõe metadados ocultos. Diagnóstico, ledger e condições internas não são UI. Sem autenticação de saves ou validação contra adulteração arbitrária do cliente; schema QA não é importável como save jogável.
- Nenhuma aplicação de resistência a dano de fogo, invisibilidade a detecção, bônus de força/defesa ou penalidade de força no motor real; apenas registro de condições. Vampirismo permanece transformação progressiva para DG22.

## QA
Cinco pares canônicos de efeito único, resistência, alvo incorreto, lote misto e adulteração, expiração exata, reaplicação, idempotência após serialização, dissipação, sigilo, relógio congelado, virada de dia e evento 983 EC. CI executa regressões DG13/DG15–17 e DG03/DG06/DG07 pinados. Resultado não presumido; consultar Actions. Sem playtest humano.

## DG19
Estudar vias reais de aplicação dos venenos e tônicos, alvos, entrega/veículo, consentimento, resistência e custo em caso de falha; não tratar família inferida como permissão de uso. Integrar contratos somente após decisão específica. Não fundir branches nem publicar.
