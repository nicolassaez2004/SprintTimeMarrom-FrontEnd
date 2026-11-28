// US21-T04-FE: leitura da resposta de GET /relatorios/associacoes (US21-T04). Nada é recalculado:
// coeficientes, intervalos e amostra vêm prontos da API. Os textos descrevem associação, nunca causa.

export const VARIAVEIS = {
  chuva_10mm: { nome: 'Chuva', incremento: 'a cada 10 mm a mais de chuva acumulada no mês, no posto vinculado ao trecho' },
  velocidade_kmh: { nome: 'Velocidade dos próprios ônibus (proxy de tráfego)', incremento: 'a cada 1 km/h a mais de velocidade' },
  intercepto: { nome: 'Intercepto', incremento: 'valor de referência do modelo (categorias de referência e variáveis em zero)' },
};

export const MODELOS = {
  principal: { titulo: 'Modelo principal', descricao: 'Chuva, com controles de linha e sentido, infraestrutura do trecho e mês do ano.' },
  secundario: { titulo: 'Modelo secundário', descricao: 'O principal mais a velocidade dos próprios ônibus, usada como aproximação do tráfego.' },
};

export const DESFECHOS = {
  AUMENTO_ATRASO_TRECHO_MENSAL: 'aumento médio de atraso no trecho (destino menos origem), por trecho e mês',
};

// Controles categóricos do backend: cada coeficiente `categoria=nível` é a diferença em relação ao
// nível de referência (`categorias_referencia`), não um efeito por unidade.
export const CONTROLES = {
  linha_sentido: 'Linha e sentido',
  infra_classificacao: 'Infraestrutura do trecho',
  mes_calendario: 'Mês do ano',
};

// Códigos de falha do ajuste (US21-T03B) e do registro; motivos desconhecidos são mostrados como vieram.
export const MOTIVOS_INVALIDO = {
  MATRIZ_SEM_POSTO_COMPLETO: 'as variáveis do modelo não puderam ser separadas umas das outras com os dados disponíveis',
  MATRIZ_SEM_POSTO_COMPLETO_OU_GRAUS_DE_LIBERDADE: 'as variáveis do modelo não puderam ser separadas umas das outras, ou faltaram observações para estimá-las',
  AMOSTRA_INSUFICIENTE: 'a quantidade de trechos-mês ficou abaixo do mínimo do plano de análise',
  GRUPOS_INSUFICIENTES: 'faltaram grupos espaciais ou temporais para estimar a incerteza',
  RESULTADO_NAO_FINITO: 'o ajuste produziu valores não numéricos',
  COVARIANCIA_INVALIDA: 'a estimativa de incerteza não foi válida',
  INTERVALO_INVALIDO: 'os intervalos de confiança calculados não foram válidos',
};
export const motivoInvalido = motivo => {
  if (typeof motivo !== 'string' || !motivo.trim()) return 'motivo não informado';
  if (motivo.startsWith('ERRO_AJUSTE')) return 'o ajuste do modelo falhou';
  return MOTIVOS_INVALIDO[motivo] ?? motivo;
};

// Precisão útil sem esconder o sinal: duas casas; abaixo de 0,01 em módulo, dois algarismos
// significativos (0,004 não vira "0,00"). Zero exato é "0,00"; ausência é "—".
export function formatarValor(valor) {
  if (!Number.isFinite(valor)) return '—';
  const opcoes = valor !== 0 && Math.abs(valor) < 0.01
    ? { maximumSignificantDigits: 2 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return new Intl.NumberFormat('pt-BR', opcoes).format(valor);
}

// Separa variáveis de interesse, intercepto e controles categóricos, sem alterar os números.
export function classificarCoeficientes(coeficientes, referencias = {}) {
  const grupos = { principais: [], intercepto: null, controles: [] };
  for (const [nome, coef] of Object.entries(coeficientes)) {
    const [categoria, ...resto] = nome.split('=');
    if (nome === 'intercepto') grupos.intercepto = coef;
    else if (resto.length && categoria in CONTROLES) {
      grupos.controles.push({ nome, categoria, rotulo: CONTROLES[categoria], nivel: nivelLegivel(resto.join('=')),
        referencia: nivelLegivel(referencias[categoria]), coef });
    } else grupos.principais.push({ nome, coef });
  }
  return grupos;
}

// Nível vindo do Python ("('8000', '1')" ou ["8000", "1"]) em texto legível.
export function nivelLegivel(nivel) {
  if (Array.isArray(nivel)) return nivel.join(' · sentido ');
  const tupla = typeof nivel === 'string' && nivel.match(/^\('(.*)', '(.*)'\)$/);
  if (tupla) return `${tupla[1]} · sentido ${tupla[2]}`;
  return nivel === undefined || nivel === null ? 'não informada' : String(nivel);
}

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const finito = Number.isFinite;

export function validarMes(mes, atual) {
  if (typeof mes !== 'string' || !MES.test(mes)) throw new Error('Informe o mês no formato AAAA-MM.');
  if (atual && mes > atual) throw new Error('Escolha um mês que já começou.');
  return mes;
}

// Só aceita um relatório completo e coerente: coeficiente com intervalo de 95% e amostra.
export function validarPublicado(corpo, mes) {
  const invalido = () => { throw new Error('O serviço de relatórios retornou uma resposta inválida. Tente novamente.'); };
  if (!corpo || corpo.situacao !== 'PUBLICADO' || corpo.mes !== mes) invalido();
  if (!Array.isArray(corpo.fontes) || !corpo.fontes.length || !corpo.metodo || !corpo.resultado?.modelos || !corpo.revisao) invalido();
  if (Number.isNaN(Date.parse(corpo.registrado_em))) invalido();
  for (const nome of Object.keys(corpo.resultado.modelos)) {
    const modelo = corpo.resultado.modelos[nome];
    if (!Number.isInteger(modelo.observacoes) || !modelo.coeficientes || !Array.isArray(modelo.limitacoes)) invalido();
    for (const c of Object.values(modelo.coeficientes)) {
      if (!finito(c.coeficiente) || !Array.isArray(c.ic95) || c.ic95.length !== 2 || !c.ic95.every(finito) || c.ic95[0] > c.ic95[1]) invalido();
    }
  }
  return corpo;
}

// Situação da consulta para a tela: publicado, sem relatório ou inválido. Erros viram exceções.
export function interpretarResposta(status, corpo, mes) {
  if (status === 200) return { situacao: 'PUBLICADO', relatorio: validarPublicado(corpo, mes) };
  if (status === 404 && corpo?.situacao === 'NAO_ENCONTRADO') return { situacao: 'NAO_ENCONTRADO', mes };
  if (status === 409 && corpo?.situacao === 'INVALIDO') return { situacao: 'INVALIDO', mes, motivo: corpo.motivo ?? null };
  if (status === 400) throw new Error('O mês informado não foi aceito. Use o formato AAAA-MM.');
  if (status === 429) throw new Error('Muitas consultas seguidas. Aguarde alguns segundos e tente novamente.');
  throw new Error('A consulta de relatórios está indisponível agora. Tente novamente em instantes.');
}

// Frase de leitura de um coeficiente: associação com sentido, tamanho e incerteza; nunca "causa".
export function leituraCoeficiente(nome, coef, unidade, fmt) {
  const variavel = VARIAVEIS[nome] ?? { nome, incremento: `a cada unidade a mais de ${nome}` };
  if (nome === 'intercepto') return `Valor de referência do modelo: ${fmt(coef.coeficiente)} ${unidade}.`;
  const [a, b] = coef.ic95;
  if (a <= 0 && b >= 0) {
    return `${variavel.incremento[0].toUpperCase()}${variavel.incremento.slice(1)}, o intervalo de 95% vai de ${fmt(a)} a ${fmt(b)} ${unidade} e inclui zero: não há associação clara neste relatório.`;
  }
  const sentido = coef.coeficiente > 0 ? 'maior' : 'menor';
  return `${variavel.incremento[0].toUpperCase()}${variavel.incremento.slice(1)}, o aumento de atraso no trecho foi em média ${fmt(Math.abs(coef.coeficiente))} ${unidade} ${sentido} (intervalo de 95%: ${fmt(a)} a ${fmt(b)} ${unidade}). É uma associação observada, não prova de causa.`;
}

// Escala comum para desenhar os intervalos das variáveis de interesse (sem intercepto e controles),
// sempre incluindo o zero.
export function escalaIntervalos(coeficientes) {
  const valores = Object.entries(coeficientes).filter(([n]) => n !== 'intercepto' && !n.includes('=')).flatMap(([, c]) => c.ic95);
  if (!valores.length) return null;
  let min = Math.min(0, ...valores), max = Math.max(0, ...valores);
  if (min === max) { min -= 1; max += 1; }
  const folga = (max - min) * 0.08;
  min -= folga; max += folga;
  return { min, max, posicao: v => ((v - min) / (max - min)) * 100 };
}

export const resumoHash = hash => (typeof hash === 'string' && hash.length > 12 ? `${hash.slice(0, 12)}…` : hash ?? '—');
