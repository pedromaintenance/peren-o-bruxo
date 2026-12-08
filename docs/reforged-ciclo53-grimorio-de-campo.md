# Peren Reforged — C53 | Grimório de campo
## Base
C52 (PR #161): 634 testes unitários aprovados; Chromium aprovou 1366×768, 390×844 e 320×640, mas falhou em 844×390 por botão de alquimia fora do viewport.
## Implementação
- Camada visual exclusiva do Reforged: ferro escuro, bronze, pergaminho, contornos discretos e estados ativos consistentes para cidade, inventário, oficina, mercado, diário e manual.
- Identificação funcional por borda colorida nas ações principais da cidade, preservando rótulos textuais e arte existente de Portomonte. Viagem recebe painel temático próprio.
- Bancada alquímica em paisagem baixa: duas colunas, ingredientes e botões de ação em uma mesma faixa; regras e feedback permanecem na bancada. Sem escala global nem alteração de transações.
- Atualização dos textos de ajuda do controle para refletir navegação espacial do C52.
- Documentos de release e rollback reincluídos no pacote C52/C53.
## Aceite e limitações
CI compila, roda suíte do motor e regressão Chromium com controle virtual, save integral e quatro resoluções, captura as telas e exige que os controles da bancada estejam dentro do viewport. Arte existente reutilizada, nenhuma nova ilustração; avaliação estética humana, Xbox físico, textos excepcionalmente longos e demais regressões de paisagem ainda requerem homologação. Sem merge ou deploy automático.
