# DG-40 — Homologação técnica acumulada (QA, não release)
07/12/2026. Base DG39 8d7dd3ebf7676af32cac96eeaae7040aea77df7e; run 47760943965 concluído com sucesso. DG13 candidato inicial f348fb7efd69d4976ff42f3ab489c1cfbda8f104. DG40 não modifica motor, arte, catálogos, versão publicada ou saves. Não confundir implantação experimental com aprovação autoral.

## Escopo acumulado
DG26 recuperação; DG27 2–4 fontes; DG28 identidade/recibos; DG29 intensidade marginal; DG30 regeneração; DG31 modificadores; DG32 dano tipado; DG33 mobilidade/percepção; DG34 arremesso hostil; DG35 bálsamos em peitorais; DG36 permanência e transformação; DG37 Retificação; DG38 armazéns; DG39 planejador dos sete ofícios. DG01–12 executados separadamente no commit fixado e não fundidos. O candidato integra somente os portos seletivos jogáveis da cadeia DG26–39.

## Matriz alquímica
dg40-matriz-alquimica.json confronta o contrato DG03 com a curadoria e os executores efetivos. 53 propriedades, 23 com pelo menos uma via experimental, 30 bloqueadas com dependência específica. Todas as 23 têm exemplo de par exclusivo. Teste percorre 6105 pares, compara contagem, proíbe aplicação parcial de propriedades bloqueadas, fabrica e restaura um exemplar real de cada uma das 23, e confere os executores. Isso não afirma que cada mistura multifamiliar funciona nem que todos os efeitos estão completos. Nenhum parâmetro numérico homologado pelo autor.

## Dívida histórica de testes
DG39: 649 testes, 638 passaram, 11 falharam, nenhum cancelado ou pulado. DG40 atualiza quatro contratos obsoletos sem alterar código executável:
- Guia: quatro capítulos; cidade com seis instruções (calendário, fome/sono).
- Recuperação: dormir 8h avança 480 minutos, não muda automaticamente o dia; verificar relógio e revisão preservados.
- Orientação: testar buildExpedition, wrapper que fornece identidade regional à cena.
- Pipeline M1h-F: geradores antigos desativados; cópias do arquivo imutável verificadas byte a byte para atlas e retratos de três espécies, mantendo demais verificações.
Sete falhas esperadas permanecem nos testes M1h-A/B/C/D: quatro expectativas de layout 1536×256 contra arquivo 768×512 e três diferenças de retratos. Não apagar, pular, transformar em sucesso ou alterar sprites para satisfazer testes históricos. O CI exige exatamente essas sete falhas, zero canceladas ou puladas, e preserva o TAP integral; suite integral NÃO verde. O teste de atlas runtime já verifica os 128 quadros 48×64 pixel a pixel; não prova conformidade artística das variantes antigas.

## Decisões autorais pendentes
- Alquimia: potência marginal, duração, resistência, empilhamento, fórmulas mistas, permanência, custos/risco de Retificação, veículos próprios, economia de preparados e resíduos, transformação vampírica e sua fisiologia.
- Equipamento: identidade universal, slots, qualidade, precedência com encantamentos, relíquias e artefatos.
- Logística: 803 itens sem peso; capacidade, bolsas, ferramentas, transporte, custo dos armazéns.
- Ofícios: 35 insumos compartilhados, 0 dependências diretas, 70 possíveis consumidores de lingotes; nenhuma substituição aprovada.
- Ecologia, economia e cosmologia: modelos DG10/11 não promovidos automaticamente, mercado regional e eventos ainda exigem validação de regras.
- Arte: divergências de variantes históricas, comparação visual e escolha autoral; não modificar originais.
- Saves: limite de importação, crescimento de recibos, rollback deliberado e combate transitório não persistido. Testes não equivalem a prova de ausência de bugs.
- Distribuição: main diverge do candidato (DG40 intermediário 326 à frente/211 atrás); nunca fundir toda a branch ou sobrescrever distribuição sem revisão. Não publicar sem aprovação.

## Protocolo humano
Descompactar em pasta nova; servir localmente com python3 -m http.server 41840 --bind 127.0.0.1 e acessar http://127.0.0.1:41840/ em perfil de navegador exclusivo de QA, sem importar save pessoal. Não abrir com file://. Confirmar VERSION.txt, QA-STATUS.txt, SHA256SUMS e relatório de dívida. Usar save novo/sintético. Roteiro: iniciar jogo e explorar; fabricar duas, três e quatro fontes, testar restauração, regeneração, modificadores, resistências, tônicos, arremesso; trocar peitoral tratado; cancelar e confirmar transformação; retificar Impuro; depositar, trocar de cidade e retirar materiais; executar fila de ofícios; verificar backup/restore, combate, morte e recarga. Registrar versão, passos, resultado esperado/observado e evidência; usar mais de uma sessão. Reprovação em qualquer cenário crítico bloqueia publicação.

## Gate de saída
Pipeline exige QA DG01–12, suite integral com dívida explícita, testes de contratos e de matriz, build e catálogos idênticos, 19 smokes Chromium e manifesto SHA256 de todo pacote. Artefato privado de QA, sem deploy. Candidato não equivale a release; homologação humana, decisões autorais e revisão de distribuição continuam pendentes. Próxima etapa sugerida: DG41 triagem das sete falhas artísticas, revisão de risco de save/distribuição e playtest; não publicar automaticamente.
