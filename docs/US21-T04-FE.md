# US21-T04-FE — Relatório mensal de associações

Página `associacoes.html` ("Clima e tráfego" no menu). Segue o fluxo 2 do diagrama de
componentes: Frontend → `GET /api/relatorios/associacoes?mes=AAAA-MM` (US21-T04) →
QueryService/AssociationService. A página só exibe o relatório pronto
(RelatorioAssociacao/ResultadoAssociacao); não calcula nada.

| Arquivo | Papel |
|---|---|
| [js/relatorios/cliente.mjs](../js/relatorios/cliente.mjs) | Chamada HTTP; 200, 404 e 409 são situações; 400, 429, 503 e falha de rede são erros |
| [js/relatorios/modelo.mjs](../js/relatorios/modelo.mjs) | Validação do contrato, textos de leitura, escala dos intervalos |
| [js/relatorios/app.mjs](../js/relatorios/app.mjs), [associacoes.html](../associacoes.html), [css/associacoes.css](../css/associacoes.css) | Tela |
| [tests/relatorios.test.mjs](../tests/relatorios.test.mjs) | Testes sobre respostas reais |
| [scripts/gerar_fixture_relatorio_us21.py](../scripts/gerar_fixture_relatorio_us21.py) → [tests/fixtures/relatorio-us21.json](../tests/fixtures/relatorio-us21.json) | Respostas reais do ensaio controlado do backend (dados e revisão FICTÍCIOS) |

## O que a tela mostra

- Mês de referência, registro, data da revisão e o aviso **"Associação observada, não causa"**,
  com a interpretação e o desfecho enviados pela API (não é atraso absoluto nem pontualidade).
- **Por modelo** (principal e secundário):
  - coeficiente, intervalo de 95%, erro padrão e p-valor, cada um com sua unidade;
  - um gráfico do intervalo com a linha do zero;
  - uma frase de leitura: o intervalo que inclui zero é apresentado como "não há
    associação clara"; os demais como "associação observada, não prova de causa";
  - amostra (trechos-mês), exclusões, grupos, graus de liberdade e limitações.
- **Fontes**: cada mês da base com versão, clima, tráfego e hash.
- **Método e versões**: cálculo, estimador, incerteza, plano, revisão e bibliotecas.
- **Verificações**: as que a própria API lista como exigidas.
- **Situações sem relatório**:
  - 404: "Ainda não há relatório publicado";
  - 409: "considerado inválido", com o motivo e sem nenhum coeficiente;
  - em nenhum dos dois casos a ausência é tratada como associação nula.

## Verificação

- `node --test "tests/**/*.test.mjs"` → 212 testes, sem falhas (6 novos em `relatorios.test.mjs`).
- No navegador, com o backend real servindo o ensaio controlado:
  - jan/2025: publicado; chuva 2,18 s (IC95% 1,51 a 2,84) no principal; chuva 2,00 s e
    velocidade 0,50 s no secundário; 160 trechos-mês; 8 fontes;
  - fev/2025: sem relatório;
  - mar/2025: inválido (`MATRIZ_SEM_POSTO_COMPLETO`).

## Revisão de 28/11/2026

Defeitos encontrados e corrigidos:

| Defeito | Correção |
|---|---|
| O backend real (US21-T03B) devolve, além de chuva e velocidade, os controles categóricos `linha_sentido=…`, `infra_classificacao=…` e `mes_calendario=…`. A tela os lia como "a cada unidade a mais de linha_sentido=…", com frase de leitura e barra no mesmo gráfico (a fixture só tinha chuva, velocidade e intercepto, por isso não aparecia) | `classificarCoeficientes` separa variáveis de interesse, intercepto e controles. Os controles ficam num bloco recolhível, como "diferença em relação à categoria de referência" (`categorias_referencia`), sem frase de leitura. A escala do gráfico usa só as variáveis de interesse |
| Duas casas fixas: 0,0042 virava "0,00" e −0,004 virava "-0,00" | `formatarValor`: duas casas; abaixo de 0,01 em módulo, dois algarismos significativos. Zero exato é "0,00"; ausência é "—" |
| `MOTIVOS_INVALIDO` só tinha `MATRIZ_SEM_POSTO_COMPLETO`, código que o cálculo não produz (o real é `MATRIZ_SEM_POSTO_COMPLETO_OU_GRAUS_DE_LIBERDADE`) | Mapa com os códigos reais de `app/analises/coeficientes.py` e `ERRO_AJUSTE: …`; motivo desconhecido aparece como veio |
| A versão exibida não identificava o resultado publicado | "Resultado publicado (hash)" com `revisao.hash_resultado`, ao lado da versão do cálculo e do plano |

Testes novos em `tests/relatorios.test.mjs`: coeficientes positivo, negativo, zero e pequeno;
intervalo que cruza zero; controles com referência; campo ausente; motivos reais.
No navegador ([scripts/conferir_navegador_review.cjs](../scripts/conferir_navegador_review.cjs)),
com respostas controladas: as gravadas do backend real e uma derivada delas, marcada, com controles e sinais.
Também conferido no navegador: uma resposta atrasada do mês anterior não substitui o mês selecionado.
Capturas em [docs/evidencias/review-us21-us28-us30/](evidencias/review-us21-us28-us30/).

## Textos para revisão do PO (pendente)

A revisão dos textos pelo PO **ainda não ocorreu**. Textos exibidos:

- Aviso: "Associação observada, não causa", com a interpretação enviada pela API.
- Desfecho: "O que é comparado: aumento médio de atraso no trecho (destino menos origem), por trecho e mês (média, em segundos). Não é atraso absoluto nem pontualidade."
- Variáveis: "a cada 10 mm a mais de chuva acumulada no mês, no posto vinculado ao trecho"; "a cada 1 km/h a mais de velocidade" (velocidade dos próprios ônibus, proxy de tráfego).
- Leitura com intervalo sem o zero: "…, o aumento de atraso no trecho foi em média X s maior/menor (intervalo de 95%: a a b s). É uma associação observada, não prova de causa."
- Leitura com intervalo que inclui o zero: "…, o intervalo de 95% vai de a a b s e inclui zero: não há associação clara neste relatório."
- Controles: "Cada valor é a diferença média do desfecho em relação à categoria de referência, mantidas as demais variáveis. Servem para comparar trechos em condições parecidas; não são o foco do relatório."
- Sem relatório: "Um relatório só aparece depois de calculado e revisado. A falta de relatório não significa que a associação seja zero."
- Inválido: "A análise deste mês não passou nas verificações (motivo). Por isso nenhum coeficiente é mostrado; isso não significa associação nula."

Pontos para o PO decidir: o termo "proxy de tráfego" para leigos e se os controles devem
aparecer para o público ou só no download técnico.
