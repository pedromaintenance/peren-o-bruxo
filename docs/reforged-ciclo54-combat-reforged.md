# Peren Reforged — C54 | Combat Reforged
## Base
C53 (PR #162): motor 634/634, desktop e retratos 390×844 e 320×640 aprovados. Alquimia em 844×390 passou; comércio falhou porque a primeira mercadoria ficava fora do viewport.
## Implementação
- HUD de combate com PV e PM em leituras separadas, barras já existentes, condições alquímicas consultáveis e aviso derivado da preparação de ataque especial do inimigo.
- Ações, Preparados e Magias navegáveis pelo controle espacial; A confirma o elemento em foco; LB/RB alternam categorias; setas, Enter/Espaço e PageUp/PageDown seguem a mesma lógica. Atalhos prévios de poção, fogo e fuga preservados.
- Identidade visual do Grimório de Campo estendida à exploração, encontro e combate; cores funcionais para fogo, gelo, mísseis, poção e fuga; disposição em paisagem com painéis separados.
- Mercado em paisagem: filtros lado a lado e espaço reservado à lista e paginação; negociação divide descrição e confirmação.
- Sem novas regras, cálculo de dano, alteração de chaves de save ou publicação automática.
## Validação
CI inclui testes do motor e três testes unitários do HUD; quatro resoluções no navegador, controle virtual, abertura de um encontro real e defesa explícita, com verificação de que alternar categorias não muda o estado de batalha. Capturas e pacote candidato como artefatos.
## Limites
Homologação física Xbox, análise visual humana, condições e descrições excepcionalmente longas, demais ações de combate e liquidação completa de saque no navegador permanecem pendentes. A execução do CI é necessária para confirmar as correções.
