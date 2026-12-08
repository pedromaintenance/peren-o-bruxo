# Peren Reforged — C58 | Uma cidade que respira
## Base homologada
C57 (PR #166, execução 47958279222) aprovado: 647/647 testes unitários, quatro viewports urbanos e quatro de menus/combate, integridade de save e pacote. Não confundir aprovação de candidata com publicação.
## Relógio e dinâmica urbana
- Relógio exibido no HUD: hora erisiana e fase (madrugada, amanhecer, dia, crepúsculo, noite), a partir de lightForClock e do mesmo relógio persistido que rege a Carcaça.
- Sombreamento noturno nas ruas e interiores; luzes quentes nas portas abertas à noite.
- Rotina de mercadores: entrada pela manhã, atendimento interno das 11 às 15, posição exterior alternativa após as 15, ausência quando fechados. Mudanças por reposicionamento ao reconstruir a cena, não por uma simulação contínua de caminhada dos NPCs.
- Horários provisórios de abertura: Sofia 06–18; Jonathan 07–23; Alina 08–20; oficinas 08–18; templo 24h; portão livre. Fechamento restringe entrada e atendimento urbano físico; saída de qualquer interior sempre possível. Menus tradicionais continuam acessíveis como rota de compatibilidade; não é uma restrição global do motor econômico.
- Aguardar 30 min (T, RB ou botão) usa bridge.execute({type:'passTime',minutes:30}), portanto aplica fome, descanso, efeitos, relógio e eventos históricos pelas regras atuais. Sem relógio paralelo ou novo campo de save. Caminhada urbana permanece sem custo temporal automático nesta etapa; não há avanço durante diálogos.
## QA
Quatro novos testes unitários: fases/luz, limites de horários, rotinas/posições, meia-noite. Chromium mantém testes C57 e verifica espera canônica em quatro resoluções; cenário noturno adicional no desktop confirma iluminação, ausência de mercadores fechados e oficina bloqueada. Regressões anteriores são executadas independentemente. Sem deploy automático.
## Limites e decisões
Horários, posições, iluminação e rotina são propostas provisórias, não calendário canônico de estabelecimentos da lore. Ainda faltam trajetos animados, rotinas semanais, turnos independentes dos NPCs, testes físicos Xbox, efeitos de clima e integração de horários à economia global. CI do C58 precisa confirmar a implementação antes de homologação.
