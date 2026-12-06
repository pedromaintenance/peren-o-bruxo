# Ciclo 27 — Balanceamento das profissões
Base PR #132, CI 102 integralmente aprovado. Resultados do log de 102 (saldo inicial 180 moedas; valores após morte congelados):

| Política C26 | 7 dias | 30 dias | 90 dias | Vivo ao final |
|---|---:|---:|---:|---|
| Sem renda | 153 | 0 | 0 | não |
| Alquimia | 223 | 16 | 7 | não |
| Ferreiro experiente | 221 | 14 | 5 | não |
| Coletor | 784 | 2706 | 8635 | sim |
| Caçador | 209 | 186 | 134 | sim |
| Prata, unidade | 171 | 45 | 1 | não |

## Ajustes experimentais
- Asa de Borboleta comercializada pelos alquimistas de Portomonte e Ironwood; origem biológica continua Ironwood. Ferro bruto comercializado por mineradores de Thargrid (importação de Garganta, sem criar jazida). Estoques seguem limites e reposição existentes.
- Ingredientes comuns não recebem sobretaxa de 50% por nível de uso superior ao perigo da cidade: nível de uso não é raridade. Preços de itens raros e regras de origem mantidos. Preparados não impuros recebem 12 moedas de trabalho no valor-base, sujeitos à saturação existente. Sem modificar efeitos, receitas ou catálogo.
- Reparação/aprimoramento de clientes: prêmio de trabalho de 12/20 passa a 32/40 moedas, com prazo, janela semanal, materiais, reputação e validações inalterados. No futuro, cotação de contratos aceitos pode ser congelada; nesta pré-alfa a remuneração segue a tabela vigente.
- Simulador: aprendiz treina Forja se abaixo de 10; ferreiro experiente continua como comparativo. Prata em lotes de até 5 com reserva de 12 moedas; caçador vende drops aceitos e compra uma poção quando vazio. Não confundir mudança de política com efeito isolado de preço.
- Coletor permanece controle otimista, sem caminhar ou enfrentar inimigos; não reduzir preço de coleta sem amostra de risco real. As 102 receitas de encantamento com quantidade zero sinalizadas no C26 ficam para auditoria de implementação, sem mudar dados autorais.
- Quatro testes novos: margem de preparo, estoque/renovação do ferro, aprendizado e margem de manutenção semanal, lote de prata. A simulação exige saldo positivo e sobrevivência ao dia 90 para alquimista, ambos os ferreiros e comerciante. Baseline sem renda não é obrigado a sobreviver. Relatório qa/cycle27-balance.json emitido antes do gate.
- Artefato peren-prealfa-c27-candidate apenas após aprovação do CI. Sem merge, publicação, alteração de cânone, catálogos ou chave de save. Sem playtest humano. Caçador ainda não paga reposição de equipamento e coleta não mede risco real; as demais profissões não são consideradas validadas por este experimento.
