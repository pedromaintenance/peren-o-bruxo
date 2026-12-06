# DG-19 — Venenos e tônicos: laboratório de vias e liquidação
06/12/2026. Base DG18 fd630a59caa6e150a5f25b9ee18371dd074f7249; run 47688932575 aprovado.
Fontes: phaser-lab/src/poison-route-proposal.js (três vias de pesquisa, todas bloqueadas para gameplay), alchemy.js (classificação provisória), DG16/DG17/DG18 e contratos DG03/DG07 fixados em e651f0aaa1e6881cc0123435e59de24717ae200d. A Constituição v1/A2/S1 não aprova fórmulas de resistência, custos, vias ou alvos automaticamente.

## Recorte
Módulo alchemy-delivery-dg19.js, schema QA_ONLY separado, sem import por jogo/UI. A classificação atual atribui 16 efeitos a venenos e 9 a tônicos; família inferida não concede via ou executor. Somente diminuir_forca e invisibilidade têm cenário DG19, reutilizando condições DG18 sem dano, mudança de atributo, detecção, IA ou combate real.
- thrown_flask: cenário abstrato de combate com alvo fictício qa-target; resultado de entrega explicitamente fornecido pela fixture, não cálculo de ataque.
- administered: cenário abstrato em combate/exploração, exige consentimento explícito; nenhuma via furtiva, física ou automática implementada.
- weapon_coating: apenas pesquisa, bloqueada até DG20; nenhuma carga ou cobertura aplicada a arma.
- self_tonic: cenário voluntário de Peren em combate/exploração; não herda via de veneno, nem aceita falha de acerto. Vampirismo e demais efeitos continuam bloqueados.
Revalidar composição DG16 e classificação, família de todos os efeitos, alvo/contexto e executor DG18; Impuro ou lote misto rejeitado integralmente. Nenhum frasco real é consumido. Nenhuma alteração de catálogo.

## Comparação de liquidação QA
Resultado aceito: um frasco QA consumido e condição criada por DG18. Entrega falha ou resistência confirmada: comparar preserve (zero frasco) e consume_resolved (um frasco, sem condição). Indeterminação, alvo/contexto incorreto, ausência de consentimento obrigatório, incompatibilidade, empilhamento ou efeito não suportado: erro sem débito em ambas as políticas. O gate DG18 é simulado antes de qualquer débito, inclusive em falha resolvida. Isso é convenção conservadora do laboratório, não regra final de combate. Resistência e entrega são entradas de teste, sem probabilidades, dano, custos de turno ou tempo inventados. Sem modelo de ação hostil ou administração real.
Ledger próprio para replay idempotente e colisões de comando, DG18 continua autoridade de estado/relógio. Avanço temporal delega a DG18, sem segundo relógio. Projeção pública genérica; condições visíveis somente segundo conhecimento de origem. Não é autenticação de cliente. Não importar wrapper nem envelope interno como save de jogador.

## QA e próximos passos
Testes de rotas existentes, dois efeitos com pares canônicos, duas políticas de falha, consentimento, resistência indeterminada, mistura incompatível, adulteração, replay, sigilo, empilhamento e expiração. Regressões anteriores e build sem promoção; verificar CI antes de afirmar sucesso. Nenhum playtest humano.
DG20: identidade de instância de equipamento, contratos de bálsamos, aplicação e expiração, concorrência com cobertura de arma e encantamentos. Não converter modelo de equipamento em instância automaticamente. Valores, duração, cargas, resistência e permanência dependem de decisões explícitas. Nenhum merge, publicação, alteração de saves ou gameplay.
