// Documentação: monta os endereços da API e organiza o dicionário dos dados brutos devolvido
// por GET /api/downloads/brutos/dicionario. Funções puras.

export function enderecosDaApi(apiBase) {
  const base = apiBase.replace(/\/$/, '');
  return {
    guia: `${base}/docs/indicadores`,
    contrato: `${base}/docs/indicadores/openapi.yaml`,
    dicionario: `${base}/api/downloads/brutos/dicionario`,
  };
}

// Ficha do arquivo: só os itens que a API informou, na ordem em que interessam a quem baixa.
export function fichaDoArquivo(dicionario) {
  const itens = [
    ['Arquivo', dicionario?.arquivo],
    ['Formato', dicionario?.formato],
    ['Organização', dicionario?.recorte],
    ['Fonte', dicionario?.fonte, dicionario?.fonte_url],
    ['Licença', dicionario?.licenca, dicionario?.licenca_url],
  ];
  return itens
    .filter(([, valor]) => typeof valor === 'string' && valor.trim())
    .map(([rotulo, valor, url]) => ({ rotulo, valor: valor.trim(), url: urlSegura(url) }));
}

export function camposDoDicionario(dicionario) {
  if (!Array.isArray(dicionario?.campos)) throw new Error('DICIONARIO_INVALIDO');
  return dicionario.campos
    .filter(campo => typeof campo?.nome === 'string' && campo.nome)
    .map(campo => ({
      nome: campo.nome,
      tipo: [campo.tipo, campo.unidade ? `em ${campo.unidade}` : null].filter(Boolean).join(', ') || '—',
      descricao: campo.descricao || 'Sem descrição.',
      anulavel: campo.anulavel === true,
    }));
}

// Só http(s): um endereço vindo da API nunca vira javascript: num link.
export function urlSegura(url) {
  if (typeof url !== 'string') return null;
  try {
    const endereco = new URL(url);
    return ['http:', 'https:'].includes(endereco.protocol) ? endereco.href : null;
  } catch {
    return null;
  }
}
