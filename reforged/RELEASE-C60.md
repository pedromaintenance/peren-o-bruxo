# Peren Reforged — Alpha 1 candidata (C60)

## Instalação e início
A candidata é uma compilação independente do Phaser, destinada à rota /reforged/. Abra via servidor HTTP(S); não abra index.html via file://. Após a primeira visita online e instalação do service worker, a cópia local deve permitir recarga offline. Não limpe dados do navegador para atualizar: isso pode apagar o progresso.

## Progresso
Use Progresso → Exportar backup antes de atualizar. A chave Reforged permanece peren_phaser_save_reforged_v1 (modo calibrado tem chave separada). Não há importação automática de clássico ou pré-alfa. Em caso de erro, baixe o save danificado antes de restaurar um backup explícito. Não compartilhe o backup se contiver dados que não deseja divulgar.

## Jogar
Portomonte: Explorar cidade; WASD/setas ou analógico para caminhar, toque para traçar caminho; E/A para interagir; R/Y para entrar; T/RB para aguardar 30 minutos; Esc/B para retornar ao menu. O mural reúne encomendas e notícias. A expedição mantém combate, coleta, alquimia, crafting e economia do motor anterior.

## Critérios de aprovação
- Testes unitários e build; integridade SHA-256 do pacote e do commit.
- Suítes urbanas e de menus/combate em 1366×768, 390×844, 320×640 e 844×390.
- Recarga offline após cache instalado; conflito de save e recuperação explícita no Chromium.
- Revisão manual: controle Xbox físico, Safari/iOS, Android real, legibilidade e desempenho; não declarar homologação desses dispositivos por emulação.
- Sem publicação automática. Arte, diálogos, horários e plantas urbanas são provisórios.

## Distribuição e rollback
O artefato candidata é gerado pelo CI somente se todos os testes passarem. Verificar RELEASE-MANIFEST.json, VERSION.txt e o SHA de origem. Para publicar, copiar apenas o conteúdo validado para /reforged/ em commit isolado após revisão; preservar as outras rotas e a chave de save. Registrar o SHA da distribuição anterior antes de trocar. Em falha, restaurar os arquivos da rota a partir desse SHA, sem apagar localStorage. O service worker de rollback legado está em release/rollback-demo-sw.js; revisar seu escopo antes de usar. O rollback de código não garante compatibilidade reversa de todo save: exportar backup antes da atualização.

## Limites
Não é uma release pública. Não há nova campanha, nova facção, arte final ou novo schema. Navegação e controles reais fora do Chromium emulado ainda exigem playtest.
