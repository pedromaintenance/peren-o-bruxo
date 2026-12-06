# DG-25 — homologação acumulada (QA, não promoção)
06/12/2026. Base DG24 b37dcb47a21c2cb44fa3b453e2c2a78754a34de0, run 47709719165 aprovado. DG13 candidato f348fb7efd69d4976ff42f3ab489c1cfbda8f104; DG14 gate original 47681707350 aprovado. Fonte experimental DG01–12 e651f0aaa1e6881cc0123435e59de24717ae200d. Até DG24: 44 commits, 42 arquivos novos, nenhum arquivo preexistente do candidato alterado. main observado 220a042577d5a5f0130f9a2857dc44e3db8d5477; fonte publicada abd24bd8aa4e9a57865a73370b9b57a5e4875543. DG24 vs main 219 à frente, 211 atrás, divergente; não fundir integralmente. Artefato DG13 original 16001040817, digest bc0d069baee62e53ee42c8ec77e2297b2826ae756bb4bf46026e15ced914dca2; retenção temporária, não republicar.
## Integração QA
homologation-dg25.js: autoridade única de comando sobre snapshot sintético novo, DG16→18→19→20→21→22→23 e planejamento DG24 paralelo. Journal global (até 256 operações QA), IDs globais e replay idempotente, rejeição de colisões inclusive entre tipos, reconstrução integral a partir de fixture inicial e comandos para detectar divergência de saldo/recibo. Registro de fontes emitidas DG16 e liquidadas por um único domínio, inclusive falha DG19 com consumo. Verifica referência cruzada das condições, tratamentos, elixires, transformações e retificações; não permite resíduos DG23 como frascos. Recibos públicos genéricos; estado/journal/confirmações internas são QA. Não é autenticação, concorrência multiaba, armazenamento durável nem save jogável. Planejamento DG24 não movimenta estoque/tempo do jogador e não cria insumos canônicos.
## Correções de integração
- DG23 confundia XP bruto com nível; usar skillLevel do Phaser, converter fixtures para XP equivalente. Limiar 65/75/85 segue hipótese. 
- DG16 já debita tempo de fabricação; novo helper DG22 reconcilia transições cruzadas após adoção da bancada, sem segundo avanço. 
- Bloqueio bidirecional de efeito temporário/permanente no dispatcher. Chamadas diretas a módulos continuam fora da autoridade; não expor ao runtime.
- Capacidade cheia: bloquear qualquer tentativa antes de verificar interseção, sem revelar validade por diferença de rejeição/consumo e sem expulsar frascos. Política QA conservadora diferente do DG16 isolado.
## Matriz de promoção
| Escopo | Evidência | Status de promoção |
|---|---|---|
| DG01/DG13 correção de 102 requisitos zero; 11 positivos preservados | candidato e artefato verificados DG13–14 | elegível a revisão seletiva e playtest; autorização explícita pendente |
| DG15 adaptação de duas restaurações existentes | QA, executor atual +24 PV/+12 PM provisórios | sem ativação nova |
| DG16/DG17 2–4 fontes e potência | QA, 111 ingredientes, 53 efeitos, modelos comparativos | família, potência, tempo, qualidade pendentes |
| DG18/DG19 duração e vias | QA, alvos sintéticos | resistência, custo, dano, cobertura, stack pendentes |
| DG20 identidade/bálsamos | QA, 506 modelos DG04/151 equipáveis/11 slots | inventário físico, dose, encantamento, logística pendentes |
| DG21/DG22 permanência e vampirismo | QA, reversão e estágios | consequências, cronologia, cura e consentimento autoral pendentes |
| DG23 retificação | QA, conservação/quarentena | técnica, perícia, dominância, custos, resíduos pendentes |
| DG24 cadeias | auditoria 2316 receitas, 35 insumos compartilhados, zero arestas reais | 70 candidatas de lingotes sem proporção, conhecimento/logística/economia pendentes |
| DG25 | dispatcher QA e regressão | não publicar |
## Oito interfaces DG12 permanecem bloqueadas para gameplay
DG06→07: bridge QA existe, família e política final faltam; DG05→04: inventário/slot/carga real não unificado; DG07→09: bálsamo/encantamento sem prioridade; DG08→09: conhecimento/artefato sem executor; DG10→11: presença ecológica não implica estoque; DG06→11: valor/venda QA não homologados; DG03→06: semântica não é executor; DG10→05: coleta e ferramentas sem autorização de loot. 51 efeitos além das duas restaurações não têm execução jogável homologada. Sem promover fontes paralelas.
## Gate final
Workflow somente leitura: regressão DG01–12 pinada, suite Phaser completa incluindo DG13–25, build/cmp catálogos, oito smokes Chromium da versão existente, escopo restrito, sem deploy ou artefato release. CI verde não prova playtest humano nem homologa valores. Consultar run; se falha, reparar antes de qualquer promoção. Próximo marco é decisão autoral: revisar candidato DG13 isoladamente; escolher slice jogável e políticas de efeito antes de portar seletivamente à fonte real; comparar divergências, planejar rollback e testar humano. Não fundir branch acumulada em main. Nenhum dado real de jogador lido ou alterado; nenhum merge, deploy ou publicação.
