# US28-T04-FE — Painel e acompanhamento durante uma extração real

O que foi conferido: a tela de acompanhamento (US28-T03B, `brutos.html#extracao`) e o painel
(US23-T02B, `series.html`), com uma extração **real** em andamento.

Ambiente da conferência:
- API Flask no waitress e worker `python -m app.jobs --tipo EXTRACAO_BRUTOS` em outro processo.
- MySQL 8.0.46 local, base isolada `us28_medicao`, a mesma da US28-T04 (backend).
- Linha 99516, de 02/10 a 25/10/2026, CSV: 2,07 milhões de registros, cerca de 4 min de geração.
- Navegador do app, com o site em `http://localhost:5173`.

| Verificação | Resultado |
|---|---|
| Pedido aceito (202) | "Aguardando", com "O arquivo ainda não está pronto"; sem link e sem progresso inventado |
| Tela utilizável durante a geração | Atraso máximo do laço de eventos de **14 ms** em 8 s de medição. Consultar outro dia do catálogo e "Atualizar lista" responderam normalmente |
| Painel em outra aba | `series.html`: trocar o sentido (ida → volta) recarregou a série em ~2,5 s, com a extração rodando |
| Processando | "Processando" com "N registros gravados até HH:MM, segundo o servidor", acompanhando o servidor (30.000 → 285.000 → 540.000 → 1.170.000 …); nunca percentual |
| Recarga da página | Aberta sem o código na URL, retomou o mesmo pedido pelo `localStorage`: um único GET, nenhum POST novo |
| Pronto | Só quando a API respondeu `pronto`. Link `.../api/extracoes/{id}/arquivo`, nome, 652,6 MB e SHA-256 **idênticos** aos da API |
| Erro | Worker sem permissão de gravar o arquivo: depois das 3 tentativas, "Erro" com a mensagem do servidor ("A geração do arquivo falhou após esgotar as tentativas…"), sem link |

Testes automáticos novos em [tests/extracoes.test.mjs](../tests/extracoes.test.mjs):
- uma consulta pendente não trava a tela: trocar de pedido e "deixar de acompanhar" funcionam
  na hora, e a resposta atrasada de outro pedido é ignorada;
- "pronto" e o download só aparecem com a resposta `pronto` correspondente (um `pronto` sem
  arquivo é recusado).

`node --test "tests/**/*.test.mjs"` → 208 testes, sem falhas.

Nenhum defeito foi encontrado. O código de acompanhamento não precisou de mudança.

## Revisão de 28/11/2026

**Integração real**, registrada em
[us28-real.json](evidencias/review-us21-us28-us30/us28-real.json). Ambiente: Chrome headless;
API waitress em `:5000`; worker `python -m app.jobs --tipo EXTRACAO_BRUTOS`; MySQL 8.0.46
isolado com brutos sintéticos de out/2026 e 90 dias de indicadores.

- Pedido feito pela tela: CSV da linha 99516, de 02/10 até o último dia escolhido. O pedido seguiu
  aguardando → processando, com progresso só quando o servidor informou, até pronto.
- Durante a geração, `series.html` abriu com resultado em 207 ms e a troca de sentido levou 93 ms;
  atraso máximo do laço de eventos: 0 ms.
- Reabrir `brutos.html` sem o código na URL retomou o mesmo pedido, sem novo POST.
- O download só apareceu em `pronto`; link e SHA-256 iguais aos de `GET /api/extracoes/{id}`.
- Foram 11 consultas de estado, nenhuma sobreposta, a cada 5,0 s. A exceção foi a consulta
  imediata ao reabrir.

**Resposta controlada.** Com a API inacessível, a tela mostra falha de comunicação ("o pedido
continua registrado; nenhuma nova extração será criada"), distinta do estado `erro` do
processamento, e não envia POST. Os demais estados difíceis (erro após tentativas, resposta
atrasada de outro pedido, 503 com nova tentativa) estão em `tests/extracoes.test.mjs`.

**Correção.** Depois de uma tentativa interrompida, o backend volta o pedido para `aguardando` com
`tentativas > 0`. A tela dizia "ainda não processado"; agora diz "Aguardando nova tentativa no
servidor (N tentativas anteriores)". Novo teste em `tests/extracoes.test.mjs`.

Não há aviso por e-mail. A interface mostra o estado enquanto a página está aberta ou quando é
reaberta.
