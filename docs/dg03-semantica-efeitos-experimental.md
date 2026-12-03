# DG-03 — Contratos semânticos de 53 efeitos (Ciclo XI)

03/12/2026 · Branch `experimento/dg-03-semantica-efeitos`, sobre DG-02 `924a9d764a64696fbf52cadb28990b811d5856bd`. [Contratos estruturados](../data/contratos-semanticos-alquimia-53-v1.json). Propostas testáveis, não aprovação autoral de novos valores nem integração.

## Resultado

53/53 IDs, 11 grupos propostos, fontes e intensidades conferidas com PR #98 e curadoria. Dois efeitos têm executor provisório na fonte pinada atual da pré-alfa `a802756e43b8a4254588aaa34365fa8d6c87be62` (VERSION.txt de main inspecionado), 8 outros têm simulador de recursos QA na PR #99, 43 ficam em contrato de design sem executor. `prepared-use.js` permanece no mesmo blob `b5b9400cfa9ede8b8765f838866fe84bc3010258` da referência anterior DG-02. Restauração de Saúde +24 PV, Magia +12 PM são valores existentes **temporários**, não fórmulas derivadas de I–III nem aprovação definitiva. Exploração usa uma instância, sem ação diária, com custo de 2 minutos em progress.js; combate mantém fronteira própria. Nenhuma alteração da fonte pinada, do bundle ou do save.

| Universo de pares (curadoria vigente) | Quantidade |
|---|---:|
| Pares possíveis | 6105 |
| Pares válidos | 1365 |
| Só efeitos com executor provisório | 106 |
| Efeito suportado + não suportado | 21 |
| Nenhum efeito com executor | 1238 |

Filtro por IDs: não prova disponibilidade, família atribuída, estado do alvo, inventário nem que qualquer par já é utilizável na UI. Gate diagnóstico retorna candidato, não autorização de consumo. Os quatro preparados especiais legados não entram no universo de pares.

## Contratos e decisões

Cada ficha contém fontes e intensidades de origem, estado alterado, operação, alvo e tempo propostos, dependência de sistema, limite semântico, cenário de aceite e parâmetros ainda nulos. A execução integral não elimina um efeito porque o motor ainda não o entende. `dano_magia` afeta reserva atual na proposta, `diminuir_magia` permanece máximo versus eficácia em aberto. Regeneração é taxa, não restauração imediata; Vampirismo preserva transformação progressiva aprovada no conceito sem fixar estágios ou duração. Voo, respiração subaquática e visão a distância exigem capacidades do mundo, não apenas um bônus de combate.

## Evidência e testes

Reutilizados **sem alteração** os módulos experimentais de PR #99 e #100, isolados do runtime. O gate e teste novo conferem os 53 IDs contra o executor real extraído do commit fonte; testam rejeição integral dos 51 não suportados e 6.105 pares. O teste também confronta ordem de dano/cura, capacidade, regeneração, idempotência e sigilo em simuladores QA com valores fictícios. Não confundir teste de simulador com implementação de gameplay. CI da branch tem permissão somente leitura. Nenhum deploy, merge ou teste visual foi realizado.

## Próximo gate

DG-04: inventário, slots e identidade de equipamentos, em paralelo com revisão autoral de SEM-D01–D06. A integração mecânica de DG-02/DG-03 requer bancada de múltiplos ingredientes, instâncias, efeitos persistentes, relógio, resistência, escolha de potência/duração e políticas de aplicação; não ativar 51 efeitos por fallback. Priorizar recursos e transação antes de estados extraordinários, sem reduzir seus poderes por balanceamento. S1 continua válida.
