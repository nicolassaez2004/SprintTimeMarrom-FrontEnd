import { buscarSeries } from './cliente.mjs';
import { CAMPOS, TIPOS, buscaDaSelecao, contagensFormatadas, dataHora, lerSelecao, validarFiltros, valorFormatado } from './modelo.mjs';
import { API_BASE as base } from '../comum/config.mjs';
import { escapar as h } from '../comum/formatacao.mjs';
import { instalarGraficos } from './graficos.mjs';
import { esperaAteProxima, lerAtualizacao, rotuloPonto, textosAtualizacao } from './atualizacao.mjs';
import { REGULARIDADE, detalheRegularidade } from './regularidade.mjs';
import { ESPERA, buscarComExcesso, detalheEspera } from './espera.mjs';
import { instalarExportacao, instalarExportacaoPainel } from './exportacao.mjs';
import { avisosQualidade, estadoQualidade, textoIndeterminado } from './avisos.mjs';
import { fixarPainel } from './painel-exportacao.mjs';
import { instalarRanking } from './ranking.mjs';
import { avisarNoCampo, ligarPeriodo, periodoInvertido } from '../comum/campos.mjs';
import { carregarCatalogo, linhaConhecida, mensagemLinhaDesconhecida } from '../comum/linhas.mjs';

instalarGraficos();
instalarExportacao();
instalarExportacaoPainel();
instalarRanking();

const el = id => document.getElementById(id);
const form = el('filtros-series');
let controle = null, pagina = 1, bloqueadoAte = 0, timer = null, timerAtualizacao = null;
const campos = () => Object.fromEntries(CAMPOS.map(c => [c, form.elements[c].value]));

function limparResultado() {
  el('resultado-series').hidden = true;
  document.dispatchEvent(new CustomEvent('series:limpar'));
}

// US17-T03A-FE: regularidade mostra agrupamento, motivo da ausência e intervalos usados.
function contagensDoPonto(p) {
  if (p.tipo !== REGULARIDADE) return `<small>Contagens: ${h(contagensFormatadas(p.contagens))}</small>`;
  const r = detalheRegularidade(p);
  return [r.agrupamento, r.motivo, r.intervalos].filter(Boolean).map(t => `<small>${h(t)}</small>`).join('');
}

// US18-T03A-FE: espera e excesso em linhas separadas, cada um com unidade e motivo.
function celulaResultado(p) {
  const qualidade = avisosQualidade([p])[0];
  const aviso = qualidade ? `<span class="aviso-qualidade-linha" role="status"><strong>Dados incompletos: ${h(qualidade.percentual)}.</strong> Motivo: ${h(qualidade.motivo)}</span>`
    : ['indeterminada', 'nao_informada'].includes(estadoQualidade(p.qualidade_coleta))
      ? `<span class="aviso-qualidade-linha qualidade-indeterminada">Qualidade da coleta indeterminada (não é 0% de falhas): ${h(textoIndeterminado(p.qualidade_coleta))}</span>` : '';
  if (p.tipo === ESPERA) {
    const d = detalheEspera(p);
    return `${aviso}<strong class="${p.valor === null ? 'sem-valor' : ''}">${h(d.espera)}</strong>${d.motivoEspera ? `<small>${h(d.motivoEspera)}</small>` : ''}`
      + `<strong class="${p.excesso.valor === null ? 'sem-valor' : ''}">${h(d.excesso)}</strong>${d.motivoExcesso ? `<small>${h(d.motivoExcesso)}</small>` : ''}`
      + `${d.programada ? `<small>${h(d.programada)}</small>` : ''}<small>Intervalos entre passagens: ${h(p.contagens.numerador ?? 'não considerados')}</small>`;
  }
  return `${aviso}<strong class="${p.valor === null ? 'sem-valor' : ''}">${h(valorFormatado(p.valor, p.unidade))}</strong>${p.valor === null ? `<small>Unidade: ${h(p.unidade)} · ausência preservada</small>` : ''}${contagensDoPonto(p)}`;
}

function renderizar(resposta, filtros, estado = null) {
  const snapshot = fixarPainel(resposta, filtros, pagina);
  const { dados, paginacao, historico, lacunas } = resposta;
  el('cenario-sintetico').hidden = !dados.some(p => p.qualidade.origem === 'SINTETICA');
  const sentido = filtros.sentido === '0' ? 'Ida' : 'Volta';
  el('titulo-resultado').textContent = `${filtros.linha} · ${sentido}${filtros.parada ? ` · parada ${filtros.parada}` : ''}`;
  el('resumo-filtros').textContent = `${TIPOS[filtros.tipo]} · ${filtros.inicio || 'Desde o início'} a ${filtros.fim || 'último resultado'}${filtros.hora_inicio ? ` · ${filtros.hora_inicio}–${filtros.hora_fim}` : ' · dia inteiro'} · ${resposta.consulta.inicio ? `período efetivo ${dataHora(resposta.consulta.inicio)} a ${dataHora(resposta.consulta.fim)}` : 'período fora do histórico coletado'}`;
  el('limites-historico').textContent = historico.inicio_indicadores ? `${dataHora(historico.inicio_indicadores)} a ${dataHora(historico.fim_indicadores)}` : 'Nenhum indicador publicado ainda';
  el('inicio-coleta').textContent = historico.coleta_inicio ? `Coleta do projeto iniciada em ${dataHora(historico.coleta_inicio)}` : 'Início da coleta ainda não informado';
  el('sem-resultados').hidden = dados.length > 0;
  el('valores-series').innerHTML = dados.map(p => `<tr><td>${h(dataHora(p.inicio))}<small>até ${h(dataHora(p.fim))}</small></td><td>${celulaResultado(p)}${estado ? `<small>${h(rotuloPonto(p))}${p.consolidado_em ? ` em ${h(dataHora(p.consolidado_em))}` : ''}</small>` : ''}</td><td><details><summary>Ver versões</summary><small>Conjunto: ${h(p.versao_conjunto)}</small><small>Rede GTFS: ${h(p.versao_gtfs_id)}</small><small>Cálculo: ${h(p.versao_calculo ?? 'Não informado')}</small><small>Correspondência: ${h(p.versao_correspondencia ?? 'Não informada')}</small><small>Reconstrução: ${h(p.qualidade.versao_reconstrucao ?? 'Não informada')}</small></details></td></tr>`).join('');
  el('total-resultados').textContent = `${paginacao.total} ${paginacao.total === 1 ? 'resultado' : 'resultados'} · até ${paginacao.page_size} por página`;
  el('paginacao-series').hidden = paginacao.total <= paginacao.page_size;
  el('pagina-series').textContent = `Página ${pagina} de ${Math.max(1, Math.ceil(paginacao.total / paginacao.page_size))}`;
  el('anterior-series').disabled = pagina <= 1;
  el('proxima-series').disabled = pagina * paginacao.page_size >= paginacao.total;
  el('total-lacunas').textContent = `(${lacunas.length}${resposta.consulta.lacunas_truncadas ? '+' : ''})`;
  el('lacunas-series').innerHTML = lacunas.map(l => `<li>${h(dataHora(l.inicio))} a ${h(dataHora(l.fim))} · ${l.motivo === 'RESULTADO_NULO' ? 'Resultado indisponível' : 'Sem publicação'}</li>`).join('');
  el('nenhuma-lacuna').hidden = lacunas.length !== 0;
  el('aviso-lacunas').hidden = !resposta.consulta.lacunas_truncadas;
  const textos = textosAtualizacao(estado);
  el('estado-atualizacao').textContent = textos.atualizacao;
  el('estado-consolidacao').textContent = textos.consolidacao;
  el('aviso-atualizacao').hidden = true;
  el('resultado-series').hidden = false;
  document.dispatchEvent(new CustomEvent('series:resultado', { detail: {
    resposta: snapshot.resposta.graficos ?? snapshot.resposta, filtros: { ...snapshot.filtros }, snapshot,
  } }));
}

// US23-T03: nova consulta silenciosa na hora prevista da próxima atualização.
// Falha não troca "Atualizado em" nem apaga os valores: só avisa.
function agendarAtualizacao(espera) {
  clearTimeout(timerAtualizacao);
  timerAtualizacao = espera === null ? null : setTimeout(() => { void atualizarEmSegundoPlano(); }, espera);
}

async function atualizarEmSegundoPlano() {
  if (form.getAttribute('aria-busy') === 'true' || el('resultado-series').hidden) return agendarAtualizacao(60_000);
  const atual = new AbortController();
  controle = atual;
  try {
    const filtros = validarFiltros(campos());
    const resposta = await buscarComExcesso(buscarSeries, base, filtros, pagina, { signal: atual.signal });
    if (controle !== atual || atual.signal.aborted) return;
    const estado = lerAtualizacao(resposta);
    renderizar(resposta, filtros, estado);
    agendarAtualizacao(esperaAteProxima(estado));
  } catch (erro) {
    if (controle !== atual || atual.signal.aborted) return;
    el('aviso-atualizacao').textContent = `Não foi possível atualizar às ${dataHora(new Date().toISOString())}. Os valores exibidos continuam os da última consulta bem-sucedida.`;
    el('aviso-atualizacao').hidden = false;
    agendarAtualizacao(erro.tentarEm ? erro.tentarEm * 1000 : 5 * 60_000);
  }
}

async function consultar({ resetarPagina = false } = {}) {
  agendarAtualizacao(null);
  controle?.abort();
  const atual = new AbortController();
  controle = atual;
  if (resetarPagina) pagina = 1;
  const selecionados = campos();
  history.replaceState(null, '', `${location.pathname}?${buscaDaSelecao(selecionados, pagina)}`);
  limparResultado();
  form.removeAttribute('aria-busy');
  el('erro-series').hidden = true;
  el('carregando-series').hidden = true;
  el('orientacao').hidden = Boolean(selecionados.linha);
  if (!selecionados.linha) return;
  try {
    const filtros = validarFiltros(selecionados);
    if (!form.reportValidity()) return;
    if (Date.now() < bloqueadoAte) throw new Error('Aguarde o prazo informado antes de consultar novamente.');
    el('carregando-series').hidden = false;
    form.setAttribute('aria-busy', 'true');
    const resposta = await buscarComExcesso(buscarSeries, base, filtros, pagina, { signal: atual.signal });
    if (controle !== atual || atual.signal.aborted) return;
    // Endereço salvo com página além do total: volta à primeira em vez de sugerir ausência.
    if (!resposta.dados.length && resposta.paginacao.total > 0 && pagina > 1) { pagina = 1; return consultar(); }
    const estado = lerAtualizacao(resposta);
    renderizar(resposta, filtros, estado);
    agendarAtualizacao(esperaAteProxima(estado));
  } catch (erro) {
    if (controle !== atual || atual.signal.aborted) return;
    el('erro-texto').textContent = erro.message;
    el('erro-series').hidden = false;
    if (erro.tentarEm) {
      bloqueadoAte = Date.now() + erro.tentarEm * 1000;
      el('tentar-series').disabled = true;
      clearTimeout(timer);
      timer = setTimeout(() => { el('tentar-series').disabled = false; }, erro.tentarEm * 1000);
    }
  } finally {
    if (controle === atual) {
      el('carregando-series').hidden = true;
      form.removeAttribute('aria-busy');
    }
  }
}

function restaurar() {
  const filtros = lerSelecao(location.search);
  for (const campo of CAMPOS) form.elements[campo].value = filtros[campo];
  const numero = Number(new URLSearchParams(location.search).get('page'));
  pagina = Number.isSafeInteger(numero) && numero > 0 ? numero : 1;
}

// Consulta só ao clicar em "Ver histórico": dá para ajustar vários campos antes, sem gastar o
// limite de consultas a cada mudança. Linha fora do catálogo é avisada no campo, com sugestões;
// o catálogo local pode não ter linhas novas, então enviar de novo consulta mesmo assim.
let catalogo = null, linhaAvisada = '';
form.addEventListener('submit', e => {
  e.preventDefault();
  const campoLinha = form.elements.linha;
  const linha = campoLinha.value.trim();
  if (linha && catalogo && !linhaConhecida(catalogo, linha) && linhaAvisada !== linha) {
    linhaAvisada = linha;
    avisarNoCampo(campoLinha, `${mensagemLinhaDesconhecida(catalogo, linha)} Para consultar mesmo assim, clique de novo em Ver histórico.`, { liberarNoReenvio: true });
    return;
  }
  if (periodoInvertido(form.elements.inicio, form.elements.fim)) {
    avisarNoCampo(form.elements.fim, 'A data final deve ser igual ou posterior à inicial.');
    return;
  }
  void consultar({ resetarPagina: true });
});
ligarPeriodo(form.elements.inicio, form.elements.fim);
form.addEventListener('reset', e => {
  e.preventDefault();
  for (const campo of CAMPOS) form.elements[campo].value = campo === 'sentido' ? '0' : campo === 'tipo' ? 'PONTUALIDADE_VIAGENS' : '';
  void consultar({ resetarPagina: true });
});
el('tentar-series').addEventListener('click', () => { void consultar(); });
el('anterior-series').addEventListener('click', () => { pagina = Math.max(1, pagina - 1); void consultar(); });
el('proxima-series').addEventListener('click', () => { pagina += 1; void consultar(); });
window.addEventListener('popstate', () => { restaurar(); void consultar(); });
restaurar();
void consultar();
// O catálogo local é apenas uma ajuda de preenchimento, não uma lista de histórico disponível.
carregarCatalogo().then(c => {
  catalogo = c;
  if (c) el('linhas').innerHTML = Object.keys(c.linhas).map(l => `<option value="${h(l)}"></option>`).join('');
});
