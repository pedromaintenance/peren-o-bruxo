# Peren, o Bruxo — Pré-alfa C39 | Aceite da candidata
Candidata de teste, não publicação. Extraia dist, sirva por HTTP (python -m http.server 8000) e abra http://localhost:8000. Exporte o backup do seu progresso antes de testar. O modo calibrado é opcional e possui save separado; o original permanece padrão. Não importar um backup sobre um save importante. Não limpar dados do navegador.
## Sessão
Versão/commit, dispositivo, SO, navegador, resolução, entrada (mouse/teclado/toque/Xbox físico), modo, origem do save, duração real. Registrar evidência somente por escolha do jogador.
## Aceite funcional (todos pendentes de validação humana)
- [ ] Novo jogo original: Portomonte, comida, sono, primeira coleta, combate, venda, recarga.
- [ ] Calibrado: começar separado, comparar combate de dificuldade 1, viajar a região de perigo maior, recarregar e voltar ao original. Confirmar saves independentes.
- [ ] Comércio: levar ingredientes a Thargrid, consultar Onde vender meu saque?, identificar cidade compradora, viajar, vender respeitando demanda e confirmar ouro e quantidade. Nenhuma venda automática.
- [ ] Alquimia: fabricar poção, veneno, bálsamo e elixir por recursos adquiridos; testar efeitos, consumo e persistência.
- [ ] Profissões: treinar, aceitar encomenda, comprar insumos, produzir e entregar uma única vez; reparar e equipar. Progredir para prata e, em jornada mais longa, mitral.
- [ ] Política, masmorra e pesquisa: aceitar decisão deliberada, explorar e registrar consequência; evitar duplicação após reload.
- [ ] Desktop, toque e Xbox físico: navegar menus e bancada; foco, rolagem, abrir/fechar, troca de dificuldade; desconectar/reconectar.
- [ ] Offline: após primeira carga completa, desconectar a rede, recarregar original e calibrado, trocar de modo; conferir inventário e ouro. Reconectar.
- [ ] Backup: exportar e restaurar voluntariamente em ambiente de teste; não apagar clássico.
## Qualidade da experiência
Notas 1–5 para clareza de objetivos, sensação de perigo, utilidade da alquimia, valor dos materiais, descoberta de mercados, variedade de renda, interface e vontade de continuar. Registrar três frustrações e três momentos de descoberta. Não confundir rentabilidade de política automatizada com diversão. Tempos e custos reais, sem exigir atingir mitral numa única sessão.
## Registro de defeito
Prioridade P0 (perda de save/bloqueio total), P1 (fluxo essencial quebrado), P2 (problema contornável), P3 (estética); passos reproduzíveis, esperado/obtido, frequência e ambiente. Sem envio automático.
## Gate
CI integral verde na revisão exata; nenhuma regressão P0/P1 aberta; evidência humana desktop/toque/Xbox/offline; revisão explícita de economia/dificuldade; reconciliação segura com main, teste de integração após reconciliar, backup e plano de rollback; aprovação do autor antes de merge/deploy. C38 verde não aprova C39 nem substitui teste humano. Ver docs/prealfa-consolidada-ciclo39.md no repositório.
