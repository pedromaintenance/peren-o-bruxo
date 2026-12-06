# DG-14 — Homologação isolada do candidato DG-13
06/12/2026 — P0: validação técnica, sem promoção. P1: preparação da integração DG06/DG07.

## Evidência recuperada
- main observado: 220a042577d5a5f0130f9a2857dc44e3db8d5477; prealfa/VERSION.txt referencia abd24bd8aa4e9a57865a73370b9b57a5e4875543.
- Candidato imutável: f348fb7efd69d4976ff42f3ab489c1cfbda8f104. Comparação com a fonte publicada: 7 commits à frente, 0 atrás, 5 arquivos alterados; somente receitas, gerador, teste, workflow e documentação. Nenhuma alteração de src/ Phaser.
- Comparação com main: 175 à frente, 211 atrás, divergente. Não fazer merge integral, nem fast-forward forçado.
- Run 47680168911: ambos os jobs dg01-12 (146179129433) e phaser-contract (146179129667) concluídos com sucesso; regressões DG01–12, contratos, build, comparação dos catálogos e oito smokes Chromium passaram.
- Artefato 16001040817, peren-dg13-release-candidate, 10.686.381 bytes, SHA256 bc0d069baee62e53ee42c8ec77e2297b2826ae756bb4bf46026e15ced914dca2; screenshots 16000871247. Retenção de 14 dias.
- Correção DG01: 102 requisitos opcionais de quantidade zero removidos, 11 positivos preservados; 2316 receitas e catálogo de 2785 itens, conforme DG13. A homologação adicional testa o ZIP efetivamente entregue, não recompila o candidato.

## Gate adicional DG14
Workflow somente leitura: conferir digest do ZIP original, extrair com validação de caminhos, verificar VERSION.txt e comparar os dois catálogos com a fonte fixada; servir o ZIP em ambiente isolado e repetir os smokes de alquimia, preparados, equipamento e sobrevivência. Não substituir o artefato original nem tocar em main/Pages. Falha bloqueia a promoção; resultado deve ser consultado no run, não inferido daqui. Playtest humano e decisão autoral continuam pendentes.

## P1 — inventário de integração
Fonte real: phaser-lab/src/alchemy.js (dois ingredientes; efeitos compartilhados, família inferida por efeito), prepared-use.js (somente restaurar_saude +24 PV e restaurar_magia +12 PM provisórios, rejeição integral de efeito não suportado, frascos por ID), survival.js (minutos e fisiologia persistente, nenhuma transformação desbloqueada). O próprio executor atual registra que a potência final, a duração e os efeitos permanentes não foram definidos.
Protótipos pinados em e651f0aaa1e6881cc0123435e59de24717ae200d:
- DG06: prototipos/bancada-alquimia-dg06.mjs e tests/qa_dg06_alquimia.mjs. 6105 pares, 1365 válidos, 4740 inválidos; 2–4 fontes; descoberta por fonte, identidade e idempotência; potência nula; misturas impuras bloqueadas, 50 minutos de QA, não regra homologada.
- DG07: prototipos/estados-alquimicos-dg07.mjs e tests/qa_dg07_estados.mjs. 53 contratos, cinco vias QA, resistência, sigilo, expiração, progressão e persistência serializada; todas as políticas sem aprovação autoral. Retificação continua bloqueada.
- A fronteira DG06→DG07 continua bloqueada: instância real não equivale a fixture; não converter famílias nem intensidades automaticamente. DG03→DG06 também bloqueada: semântica não equivale a executor. Manter DG02 legado sem reescrever IDs.

## Próximo recorte proposto (DG15)
1. Mapear formato exato da instância no progress.js e os contratos DG06/DG07; criar adaptador puro, somente leitura, com erros explícitos para formato desconhecido.
2. Reproduzir as duas restaurações já presentes, mantendo valores provisórios e comportamento de consumo existente; preservar sigilo e nunca aplicar lote parcialmente.
3. Testar compatibilidade de saves sintéticos, identidade, colisões, ida/volta JSON, rollback de transação e fluxo de tempo. Não criar um segundo relógio.
4. Produção 3–4 ingredientes, duração, resistência, empilhamento, venenos, tônicos, bálsamos, elixires, vampirismo e Retificação exigem contrato específico antes de promoção. Não desbloquear automaticamente as oito interfaces de DG12.
5. Somente depois da validação e homologação autoral portar seletivamente à fonte real, em branch separada.

## Decisão de escopo
DG14 não muda gameplay, catálogo, valores, saves, assets ou fontes paralelas. Não executa playtest humano, nem autoriza release. O ZIP e os testes são evidência técnica, não garantia de compatibilidade universal. A promoção de DG13 exige autorização explícita, revisão de divergências e plano de rollback.
