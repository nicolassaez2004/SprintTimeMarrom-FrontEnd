// Catálogo de linhas (data/linhas-sptrans.json): saber se uma linha existe, sugerir parecidas e
// converter letreiro + sentido no código interno do Olho Vivo. Funções puras + um carregador.

let promessa = null;

export function carregarCatalogo(buscar = globalThis.fetch) {
  promessa ??= buscar('data/linhas-sptrans.json')
    .then(r => (r.ok ? r.json() : null))
    .then(c => (c?.linhas && typeof c.linhas === 'object' ? c : null))
    .catch(() => null);
  return promessa;
}

export function normalizarLetreiro(texto) {
  return String(texto ?? '').trim().toUpperCase().replace(/\s+/g, '');
}

// Letreiro do catálogo correspondente ao texto digitado, ou null se a linha não existe.
export function linhaConhecida(catalogo, texto) {
  const alvo = normalizarLetreiro(texto);
  if (!alvo || !catalogo?.linhas) return null;
  if (Object.hasOwn(catalogo.linhas, alvo)) return alvo;
  return Object.keys(catalogo.linhas).find(l => l.toUpperCase() === alvo) ?? null;
}

// Até `limite` linhas que começam como o texto digitado (ou contêm o número), para a mensagem.
export function linhasParecidas(catalogo, texto, limite = 3) {
  const alvo = normalizarLetreiro(texto);
  if (!alvo || !catalogo?.linhas) return [];
  const todas = Object.keys(catalogo.linhas);
  const numero = alvo.split('-')[0];
  const inicio = todas.filter(l => l.startsWith(numero));
  const contem = todas.filter(l => !inicio.includes(l) && numero.length >= 3 && l.includes(numero));
  return [...inicio, ...contem].slice(0, limite);
}

export function mensagemLinhaDesconhecida(catalogo, texto) {
  const parecidas = linhasParecidas(catalogo, texto);
  return parecidas.length
    ? `A linha ${normalizarLetreiro(texto)} não existe. Você quis dizer ${parecidas.join(', ')}?`
    : `A linha ${normalizarLetreiro(texto)} não existe. Escolha uma das sugestões da lista, por exemplo 8000-10.`;
}

// Olho Vivo: cada letreiro tem um código por sentido (1 = ida, 2 = volta).
export function codigoOlhoVivo(catalogo, letreiro, sentido) {
  const alvo = linhaConhecida(catalogo, letreiro);
  if (!alvo || !catalogo?.olho_vivo) return null;
  const chave = Object.keys(catalogo.olho_vivo).find(k => catalogo.olho_vivo[k] === alvo && k.endsWith(`:${sentido}`));
  return chave ? chave.split(':')[0] : null;
}

export function letreiroDoCodigo(catalogo, codigo) {
  if (!catalogo?.olho_vivo || codigo == null) return null;
  for (const sentido of ['1', '2']) {
    const letreiro = catalogo.olho_vivo[`${codigo}:${sentido}`];
    if (letreiro) return { letreiro, sentido };
  }
  return null;
}
