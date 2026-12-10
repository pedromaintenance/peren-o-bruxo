# Ciclo 14 — Reputação e encomendas
Corrige ReferenceError em normalizeClassic do ciclo 13 (catalog, não c). Revalidação integral necessária.
- Confiança por cidade e mercador, 0–100, +2 materiais, +3 preparado. Comprar/vender normalmente não concede confiança. Níveis 0/10/30/60.
- Uma encomenda determinística por mercador/dia, entrega direta, profissões existentes. Alquimista pede ingredientes locais comuns e após 10 de confiança pode pedir poção, veneno ou tônico não impuro. Quantidade 2, sobe a 4 em confiança 30. Recompensa de materiais limitada à compra local atual; preparado recebe prêmio de 5%, ou 15% na Boca do Abismo após invasão. Urgência histórica é hipótese experimental.
- Estoque adicional de raro/épico já comercializado +1 em 30, +2 em 60. Não esconde fontes anteriores. Entrega valida mercador, cidade, ID, dia e posse. Save conserva relações, sem nova chave.
- Painel no comércio com confiança, encomenda e escolha explícita de frasco. Sem botão Xbox específico. Facções formais, alianças, rivalidades, reputação negativa e missões narrativas aguardam aprovação autoral.
- Seis novos testes incluídos no CI. Sem promoção à main/Pages; equilíbrio, execução no navegador e playtest pendentes.
