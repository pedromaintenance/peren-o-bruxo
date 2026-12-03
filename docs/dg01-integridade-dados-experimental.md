# DG-01 — Correção experimental dos requisitos zero (Ciclo IX)

**03/12/2026 · Branch experimental:** `experimento/dg-01-integridade-dados`. Base `aee5d3ba1e8ffc5720840eb90c3ffbaabaa252de`. Escopo ENC-01; EQP-08/Pá e rótulos ficam em patch separado. Não houve merge nem publicação do jogo.

## Alteração

O gerador `ferramentas/build_data.py` passa a criar o requisito de Cristal de Alma Maior somente para nível de relíquia >=4 dentro do bloco existente de Encantamento. Mantém o critério legado de seleção, requisitos positivos, ordem de insumos, nível, produto, quantidade de saída, preço e IDs. Omitir zero não equivale a aumentar o consumo. A seleção por paridade e natureza das relíquias pertence a DG-09, não a este patch.

Foram removidos exclusivamente os blocos JSON de quantidade 0 em três arquivos da branch:
- `data/receitas.json`: blob corrigido `441b4aa2abb093b57d30a079ea67622c017bb011`.
- `phaser-demo/data/receitas.json` e `phaser-demo-m1hf/data/receitas.json`: blob corrigido `1dbb50e35680aa2ae897bdf2e96dbb03768e4ad8`.

Os dois conjuntos de receitas tinham diferenças preexistentes; não foram igualados. Os 102 registros de zero por arquivo pertencem a 102 IDs de receita, não 306 receitas diferentes. Nenhum catálogo de itens foi editado. `prealfa/` foi preservada inclusive na branch experimental: é um snapshot publicado, cujo workflow recompila fonte pinada `179aea81fcef4072e66a9573edf65b9fee7d609d`; seus dados não devem ser remendados à mão. A integração futura precisa corrigir a fonte real de build e testar a aplicação. O bundle e a fonte pinada não foram modificados.

## Evidência executada antes do commit

Leitura integral dos dois blobs de receitas e dos 2.785 itens. Comparação registro por registro: 2.316 IDs preservados; 113 receitas de Encantamento, exatamente 102 alteradas e 11 requisitos maiores positivos intactos; zero alterações além de omitir o requisito especificado. A função original `getIssues(r)` do Laboratório foi extraída do JavaScript e executada sobre ambos os catálogos antes e depois: 102 receitas com alertas antes, 0 depois, 0 referências ausentes. O terceiro arquivo legado compartilha o mesmo blob verificado. A comparação preservou inclusive a formatação não afetada.

## Regressão reproduzível

- `node tests/qa_dg01_dados.mjs`: usa o código original do diagnóstico via node:vm e `git show` da base; valida os três arquivos corrigidos e a imutabilidade dos itens, clássico, Laboratório e snapshot.
- `python tests/qa_dg01_gerador.py`: analisa AST e executa somente o bloco real de geração de Encantamento em oito cenários de nível/paridade, sem reimportar PDFs.
- Workflow experimental restrito à branch, sem permissão de escrita. Estado de CI deve ser consultado na execução, não presumido neste documento.

## Limites

O diagnóstico de dados não é teste visual do Laboratório. Não foi executado o gerador completo dependente dos PDFs nem um build Phaser. Não houve teste de gameplay, Pages experimental ou promoção. S1 preserva a integridade de partida atual e não permite apagar dados antigos; este patch não altera código de saves. Próximo gate: verificar CI, manter Pá como alteração separada e classificar o legado alquímico no DG-02 antes da integração.
