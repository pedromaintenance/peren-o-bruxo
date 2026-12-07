# Pré-alfa — Ciclo 01: inventário e progressão material (03/12/2026)

Base publicada: 179aea81 (Crônica Viva). Esta entrega mantém o relógio, a cronologia, o metabolismo, a chave de save Phaser v2 e a edição clássica. Sem saltos temporais.

## Implementação
- Equipar/desequipar em cidade ou exploração, via transação única; a unidade sai da bolsa e a peça substituída retorna. Equipamento modifica o perfil de combate existente. Trocas não curam PV.
- Três slots legados: arma, armadura (inclui escudo) e relíquia (inclui acessórios). Slots corporais detalhados, mão secundária e ferramentas aguardam design próprio.
- Comparação de ataque, defesa e PV máximo na mochila; bloqueio de ações inválidas, durante encontro/combate ou morte.
- Alimentos do catálogo recuperam saciedade (40 pontos antes do custo temporal, regra provisória reaproveitada das rações); refeições com Restore Health usam a potência catalogada. Pão e rações não recebem cura inventada. Poção Restauradora +36 PV (mesmo valor do Phaser em batalha), Poção de Foco +34 PM (referência clássica). Usos comuns em exploração/cidade; nenhum veneno ou efeito ainda não implementado é consumido.
- Equipar/desequipar/usar poção: 2 minutos provisórios; refeições: 10 minutos já existentes. Não há limite diário nem novo modo.
- Teclado e toque por botões; controle A/Y confirma, X categoria, LB/RB foco dos slots equipados, B fecha. Preparados alquímicos mantêm sua transação própria.
- Testes Node e Chromium verificam viagem real à forja de Thargrid (Portomonte não possui forja), a receita canônica da espada de ferrugem, conservação de itens, perfil de batalha, consumíveis e falhas atômicas.

## Pendências
Revisão de slots, efeitos mágicos de equipamento, peso, economia regional, combate com poções de foco e demais consumíveis, teste físico de controle e celular. Não modificar a curadoria nem a cronologia.
