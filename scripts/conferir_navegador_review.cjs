// Revisão US21-T04-FE, US28-T04-FE e US30-T03B no navegador (Playwright + Chrome).
// Uso: node scripts/conferir_navegador_review.cjs [--us28-real]
//  - Frontend em http://127.0.0.1:5173 (python servidor.py --sem-navegador).
//  - US21 e US30: RESPOSTAS CONTROLADAS. Corpos gravados do backend real (tests/fixtures/*.json);
//    variações derivadas deles (controles categóricos, medição antiga) são marcadas como tais.
//  - --us28-real: INTEGRAÇÃO REAL. API em :5000 e worker `python -m app.jobs --tipo EXTRACAO_BRUTOS`
//    numa base MySQL isolada com brutos da linha 99516 em out/2026 e indicadores dos painéis.
// Evidências em docs/evidencias/review-us21-us28-us30/.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

const FRONT = 'http://127.0.0.1:5173', API = 'http://127.0.0.1:5000';
const PASTA = path.resolve(__dirname, '../docs/evidencias/review-us21-us28-us30');
const ler = nome => require(path.resolve(__dirname, `../tests/fixtures/${nome}`));
const json = (rota, status, corpo) => rota.fulfill({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
const espera = ms => new Promise(r => setTimeout(r, ms));
const verificacoes = [];
const ok = (tarefa, tipo, descricao) => verificacoes.push({ tarefa, tipo, descricao, resultado: 'OK' });

async function us21(contexto) {
  const fx = ler('relatorio-us21.json');
  const controles = structuredClone(fx.publicado.corpo);  // DERIVADA da resposta real: mês, controles e sinais
  controles.mes = '2025-06';
  const p = controles.resultado.modelos.principal.coeficientes;
  p.chuva_10mm = { coeficiente: 0.0042, erro_padrao: 0.001, ic95: [0.0019, 0.0065], p_valor: 0.002 };
  p["linha_sentido=('L2', '1')"] = { coeficiente: 3.2, erro_padrao: 1, ic95: [1.1, 5.3], p_valor: 0.01 };
  p['infra_classificacao=CORREDOR'] = { coeficiente: -4.1, erro_padrao: 1, ic95: [-6.2, -2], p_valor: 0.003 };
  p['mes_calendario=05'] = { coeficiente: 0, erro_padrao: 0.5, ic95: [-1.05, 1.05], p_valor: 1 };
  controles.resultado.modelos.secundario.coeficientes.velocidade_kmh = { coeficiente: -1.5, erro_padrao: 0.3, ic95: [-2.1, -0.9], p_valor: 0.001 };
  const respostas = { '2025-01': fx.publicado, '2025-02': fx.nao_encontrado, '2025-03': fx.invalido, '2025-04': fx.erro_503,
    '2025-06': { status: 200, corpo: controles } };
  let atrasar = null;
  await contexto.route(`${API}/api/relatorios/associacoes**`, async rota => {
    const mes = new URL(rota.request().url()).searchParams.get('mes');
    if (mes === atrasar) await espera(1500);
    if (mes === '2025-05') return rota.abort('connectionrefused');
    const r = respostas[mes];
    return r ? json(rota, r.status, r.corpo) : json(rota, 404, { mes, situacao: 'NAO_ENCONTRADO', mensagem: '' });
  });
  const pagina = await contexto.newPage();
  const abrir = async mes => { await pagina.goto(`${FRONT}/associacoes.html?mes=${mes}`); await pagina.waitForSelector('#carregamento', { state: 'hidden' }); };
  const texto = async () => pagina.locator('main').innerText();

  await abrir('2025-01');
  let t = await texto();
  assert.match(t, /Relatório de janeiro de 2025/); assert.match(t, /2,18 s/); assert.match(t, /1,51 a 2,84/);
  assert.match(t, /160 trechos-mês/); assert.match(t, /não prova de causa/);
  const leituras = (await pagina.locator('.coef-table .reading').allInnerTexts()).join('\n');
  assert.ok(leituras.length > 0); assert.doesNotMatch(leituras, /\bcausou|\bprovoca|devido a|\bculpa/i);
  await pagina.screenshot({ path: path.join(PASTA, 'us21-publicado.png'), fullPage: true });
  ok('US21-T04-FE', 'resposta controlada (corpo real)', 'publicado: mês, coeficiente, IC95%, amostra e linguagem de associação');

  await abrir('2025-06');
  await pagina.locator('details.controls').first().evaluate(d => { d.open = true; });
  t = await texto();
  assert.match(t, /0,0042 s/); assert.match(t, /-1,50 s/); assert.match(t, /1,50 s menor/);
  assert.match(t, /Controles do modelo \(3 coeficientes\)/); assert.match(t, /Infraestrutura do trecho: CORREDOR/);
  assert.match(t, /em relação a VIA/); assert.match(t, /Mês do ano: 05/); assert.match(t, /0,00 s/);
  await pagina.screenshot({ path: path.join(PASTA, 'us21-controles-sinais.png'), fullPage: true });
  ok('US21-T04-FE', 'resposta controlada DERIVADA', 'controles categóricos separados; sinal, zero e coeficiente pequeno preservados');

  for (const [mes, padrao, arquivo] of [['2025-02', /Ainda não há relatório publicado/, 'us21-sem-relatorio.png'],
    ['2025-03', /considerado inválido[\s\S]*não puderam ser separadas/, 'us21-invalido.png'],
    ['2025-04', /indisponível agora/, 'us21-erro-503.png'], ['2025-05', /Não foi possível conectar/, 'us21-erro-conexao.png']]) {
    await abrir(mes);
    t = await texto();
    assert.match(t, padrao); assert.equal(await pagina.locator('#relatorio').isHidden(), true);
    await pagina.screenshot({ path: path.join(PASTA, arquivo), fullPage: true });
  }
  ok('US21-T04-FE', 'resposta controlada (corpo real)', 'sem relatório (404), inválido (409), 503 e falha de conexão sem coeficientes');

  atrasar = '2025-01';  // resposta antiga chega depois da troca de mês
  await pagina.goto(`${FRONT}/associacoes.html?mes=2025-01`);
  await pagina.fill('#mes', '2025-02');
  await pagina.click('#consultar');
  await espera(2500);
  t = await texto();
  assert.match(t, /Ainda não há relatório publicado para fevereiro de 2025/); assert.doesNotMatch(t, /Relatório de janeiro/);
  ok('US21-T04-FE', 'resposta controlada com atraso', 'resposta atrasada de janeiro não substitui fevereiro selecionado');
  await pagina.setViewportSize({ width: 390, height: 844 });
  await abrir('2025-01');
  await pagina.screenshot({ path: path.join(PASTA, 'us21-mobile.png'), fullPage: true });
  await pagina.close();
}

async function us30(contexto) {
  const fx = ler('saude-us30.json');
  const antiga = structuredClone(fx.parcial.corpo);  // DERIVADA: última sondagem do painel 20 min antes do corte
  antiga.servicos.PAINEL.ultima_medicao.instante = '2026-11-10T15:40:00+00:00';
  let modo = 'parcial';
  await contexto.route(`${API}/api/saude**`, async rota => {
    const mes = new URL(rota.request().url()).searchParams.get('mes');
    if (modo === 'conexao') return rota.abort('connectionrefused');
    if (modo === '503') return json(rota, 503, fx.erro_503.corpo);
    const r = { '2026-11': modo === 'antiga' ? { status: 200, corpo: antiga } : fx.parcial, '2026-02': fx.encerrado, '2026-10': fx.sem_sondagem }[mes];
    return json(rota, r.status, r.corpo);
  });
  const pagina = await contexto.newPage();
  const abrir = async mes => { await pagina.goto(`${FRONT}/saude.html?mes=${mes}`); await pagina.waitForSelector('#carregamento', { state: 'hidden' }); };
  const cartao = chave => pagina.locator(`article:has(#titulo-${chave})`).innerText();

  await abrir('2026-11');
  assert.match(await cartao('API'), /Indisponível na última sondagem[\s\S]*Meta de 99% ainda sem conclusão[\s\S]*Última sondagem registrada: 10\/11, 12:59 · respondeu com erro HTTP \(HTTP 503\)/);
  assert.match(await cartao('COLETA'), /Coleta interrompida[\s\S]*Lacuna aberta desde/);
  assert.match(await cartao('PAINEL'), /Funcionando na última sondagem/);
  await pagina.screenshot({ path: path.join(PASTA, 'us30-mes-parcial.png'), fullPage: true });
  ok('US30-T03B', 'resposta controlada (corpo real)', 'mês parcial: falha da API, lacuna da coleta e painel OK separados; meta sem conclusão');

  await abrir('2026-02');
  assert.match(await cartao('API'), /Meta de 99% atendida no mês/);
  assert.match(await cartao('PAINEL'), /Meta de 99% não atendida/);
  const coleta = await cartao('COLETA');
  assert.match(coleta, /Desconhecida/); assert.match(coleta, /Nenhum ciclo com resultado conhecido/); assert.doesNotMatch(coleta, /^100%/m);
  await pagina.screenshot({ path: path.join(PASTA, 'us30-mes-encerrado.png'), fullPage: true });
  ok('US30-T03B', 'resposta controlada (corpo real)', 'mês encerrado: meta atendida/não atendida só com a API; coleta sem ciclos é desconhecida, não 0% nem 100%');

  await abrir('2026-10');
  assert.match(await pagina.locator('#resumo').innerText(), /Não há medições neste período/);
  assert.match(await cartao('API'), /Sem sondagem neste período[\s\S]*Sem sondagem: disponibilidade desconhecida/);
  await pagina.screenshot({ path: path.join(PASTA, 'us30-sem-sondagem.png'), fullPage: true });
  modo = 'antiga';
  await abrir('2026-11');
  assert.match(await cartao('PAINEL'), /Sem sondagem recente[\s\S]*Última sondagem registrada: 10\/11, 12:40/);
  assert.match(await pagina.locator('#resumo').innerText(), /Sem medição atual ou no período: Painel \(site\)/);
  await pagina.screenshot({ path: path.join(PASTA, 'us30-medicao-antiga.png'), fullPage: true });
  ok('US30-T03B', 'resposta controlada DERIVADA', 'sem sondagem no mês e medição antiga aparecem como desconhecidas, com o horário recebido');

  for (const [m, padrao, arquivo] of [['503', /indisponível agora/, 'us30-erro-503.png'], ['conexao', /Não foi possível conectar à API/, 'us30-erro-conexao.png']]) {
    modo = m;
    await abrir('2026-11');
    assert.match(await pagina.locator('#erro').innerText(), padrao);
    assert.equal(await pagina.locator('#relatorio').isHidden(), true);  // nada de "todos saudáveis"
    await pagina.screenshot({ path: path.join(PASTA, arquivo), fullPage: true });
  }
  ok('US30-T03B', 'resposta controlada', 'falha ao consultar /saude é erro de atualização; nenhum serviço anunciado como saudável');
  await pagina.close();
}

async function us28Real(contexto) {
  const pagina = await contexto.newPage();
  const pedidos = [];
  pagina.on('request', r => { if (r.url().includes('/api/extracoes')) pedidos.push({ metodo: r.method(), url: r.url(), t: Date.now() }); });
  pagina.on('requestfinished', r => { const p = [...pedidos].reverse().find(x => x.url === r.url() && !x.fim); if (p) p.fim = Date.now(); });
  await pagina.goto(`${FRONT}/brutos.html#extracao`);
  await pagina.evaluate(() => localStorage.clear());
  await pagina.fill('#extracao-linha-campo', '99516');
  await pagina.fill('#extracao-inicio', '2026-10-02');
  // Período novo a cada ensaio (US28_FIM): um pedido idêntico seria reaproveitado já pronto (idempotência).
  await pagina.fill('#extracao-fim', process.env.US28_FIM || '2026-10-27');
  await pagina.selectOption('#extracao-formato-campo', 'CSV');
  await pagina.click('#solicitar-extracao');
  await pagina.waitForFunction(() => ['aguardando', 'processando'].includes(document.querySelector('#estado-extracao')?.dataset.estado));
  const id = await pagina.locator('#extracao-id').innerText();
  assert.equal(await pagina.locator('#extracao-pronta').isHidden(), true);
  await pagina.waitForFunction(() => document.querySelector('#estado-extracao')?.dataset.estado === 'processando', null, { timeout: 120000 });
  await pagina.waitForSelector('#progresso-extracao:not([hidden])', { timeout: 60000 });
  await pagina.screenshot({ path: path.join(PASTA, 'us28-real-processando.png'), fullPage: true });
  // Laço de eventos durante a extração: atraso máximo de timers de 50 ms em 5 s.
  const atraso = await pagina.evaluate(() => new Promise(fim => { let max = 0, ant = performance.now(), n = 0;
    const t = setInterval(() => { const agora = performance.now(); max = Math.max(max, agora - ant - 50); ant = agora; if (++n === 100) { clearInterval(t); fim(Math.round(max)); } }, 50); }));
  const painel = await contexto.newPage();
  const inicioPainel = Date.now();
  await painel.goto(`${FRONT}/series.html?linha=9000-27&sentido=0&tipo=CUMPRIMENTO_VIAGENS&inicio=2026-10-01&fim=2026-10-07`);
  await painel.waitForSelector('#resultado-series:not([hidden])', { timeout: 30000 });
  const painelMs = Date.now() - inicioPainel;
  const t0 = Date.now();
  await painel.selectOption('#sentido', '1');
  await painel.waitForFunction(() => location.search.includes('sentido=1') && document.querySelector('#carregando-series').hidden, null, { timeout: 30000 });
  const filtroMs = Date.now() - t0;
  await painel.screenshot({ path: path.join(PASTA, 'us28-real-painel-durante-extracao.png'), fullPage: true });
  await painel.close();
  ok('US28-T04-FE', 'integração real', `painel aberto em ${painelMs} ms e filtro trocado em ${filtroMs} ms durante a extração; atraso máximo do laço de eventos ${atraso} ms`);

  const postsAntes = pedidos.filter(p => p.metodo === 'POST').length;
  await pagina.goto(`${FRONT}/brutos.html#extracao`);  // sem o código na URL: retoma pelo navegador
  await pagina.waitForFunction(i => document.querySelector('#extracao-id')?.textContent === i, id);
  assert.equal(pedidos.filter(p => p.metodo === 'POST').length, postsAntes);
  ok('US28-T04-FE', 'integração real', 'reabrir a página retoma o mesmo pedido, sem novo POST');
  await pagina.waitForFunction(() => document.querySelector('#estado-extracao')?.dataset.estado === 'pronto', null, { timeout: 900000 });
  const href = await pagina.locator('#baixar-extracao').getAttribute('href');
  const api = await (await fetch(`${API}/api/extracoes/${id}`)).json();
  assert.equal(href, `${API}${api.arquivo.download}`);
  assert.match(await pagina.locator('#arquivo-extracao').innerText(), new RegExp(api.arquivo.sha256));
  await pagina.screenshot({ path: path.join(PASTA, 'us28-real-pronto.png'), fullPage: true });
  const gets = pedidos.filter(p => p.metodo === 'GET' && p.url.endsWith(id));
  const sobrepostas = gets.slice(1).filter((p, i) => gets[i].fim && p.t < gets[i].fim).length;
  const intervalos = gets.slice(1).map((p, i) => p.t - gets[i].t);
  assert.equal(sobrepostas, 0);
  ok('US28-T04-FE', 'integração real', `download só em pronto, link e SHA-256 iguais aos da API; ${gets.length} consultas, nenhuma sobreposta, intervalo mínimo ${Math.min(...intervalos)} ms`);

  // Falha de comunicação (controlada): mensagem distinta e nenhum POST novo.
  await contexto.route(`${API}/api/extracoes/**`, rota => rota.abort('connectionrefused'));
  const posts = pedidos.filter(p => p.metodo === 'POST').length;
  const outra = await contexto.newPage();
  outra.on('request', r => { if (r.url().includes('/api/extracoes')) pedidos.push({ metodo: r.method(), url: r.url(), t: Date.now() }); });
  await outra.goto(`${FRONT}/brutos.html?extracao=${id}#extracao`);
  await outra.waitForSelector('#erro-acompanhamento:not([hidden])');
  assert.match(await outra.locator('#erro-acompanhamento').innerText(), /Não foi possível conectar[\s\S]*nenhuma nova extração será criada/);
  assert.equal(pedidos.filter(p => p.metodo === 'POST').length, posts);
  await outra.screenshot({ path: path.join(PASTA, 'us28-controlado-falha-conexao.png'), fullPage: true });
  ok('US28-T04-FE', 'resposta controlada', 'falha de comunicação distinta de erro do processamento; tentar de novo não cria pedido');
  await contexto.unroute(`${API}/api/extracoes/**`);
  return { pedido: id, atraso_maximo_laco_ms: atraso, painel_abertura_ms: painelMs, troca_filtro_ms: filtroMs,
    consultas_estado: gets.length, intervalos_ms: intervalos };
}

(async () => {
  await fs.mkdir(PASTA, { recursive: true });
  const navegador = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const resultado = { executado_em: new Date().toISOString(), navegador: navegador.version(), verificacoes };
  try {
    const contexto = await navegador.newContext({ viewport: { width: 1366, height: 900 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
    const erros = [];
    contexto.on('page', p => p.on('pageerror', e => erros.push(e.message)));
    if (process.argv.includes('--us28-real')) resultado.us28 = await us28Real(contexto);
    else { await us21(contexto); await us30(contexto); }
    assert.deepEqual(erros, []);
    resultado.erros_de_pagina = erros;
  } finally {
    await navegador.close();
  }
  const arquivo = path.join(PASTA, process.argv.includes('--us28-real') ? 'us28-real.json' : 'us21-us30-controlado.json');
  await fs.writeFile(arquivo, `${JSON.stringify(resultado, null, 1)}\n`);
  console.log(JSON.stringify(resultado, null, 1));
})().catch(erro => { console.error(erro); process.exit(1); });
