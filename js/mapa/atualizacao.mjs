export const LIMITE_DEFASAGEM_SEGUNDOS = 60;
// Coleta a cada 30 s + gravação + consulta: com 10 s a tela não soma outros 30 s
// de espera. Sem ciclo novo a API responde 304 (ETag), sem reenviar a frota.
export const INTERVALO_CONSULTA_MS = 10_000;

export function descreverUltimaColeta(ultimaColetaEm, agoraMs = Date.now()) {
  const defasagem = calcularDefasagemSegundos(ultimaColetaEm, agoraMs);
  if (defasagem === null) return { texto: 'Sem coleta registrada', desatualizada: true };
  const instante = new Date(Date.parse(ultimaColetaEm));
  const hora = instante.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const desatualizada = defasagem > LIMITE_DEFASAGEM_SEGUNDOS;
  // Idade na unidade que a pessoa usa: segundos, minutos, horas ou dias (nunca "há 5343 min").
  const minutos = Math.floor(defasagem / 60), horas = Math.floor(minutos / 60), dias = Math.floor(horas / 24);
  const idade = defasagem < 60 ? `${Math.floor(defasagem)} s`
    : minutos < 60 ? `${minutos} min`
      : horas < 24 ? `${horas} h`
        : `${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  // Coleta de outro dia: a hora sozinha confunde, então vai junto a data.
  const quando = horas < 24 ? `às ${hora}`
    : `em ${instante.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' })} às ${hora.slice(0, 5)}`;
  return { texto: `Última coleta ${quando} (há ${idade})${desatualizada ? ' · coleta atrasada' : ''}`, desatualizada };
}

export function calcularDefasagemSegundos(coletadoEm, exibidoEmMs = Date.now()) {
  if (typeof coletadoEm !== 'string' || !coletadoEm) return null;
  const instanteColeta = Date.parse(coletadoEm);
  if (!Number.isFinite(instanteColeta) || instanteColeta > exibidoEmMs) return null;
  return (exibidoEmMs - instanteColeta) / 1000;
}

export function criarBuscaPosicoes(fetchImpl = fetch) {
  return async (url, { etagLocal, ...opcoes }) => {
    const resposta = await fetchImpl(url, {
      ...opcoes,
      // A primeira carga precisa do corpo e deve renovar o cache do navegador.
      cache: etagLocal ? 'no-cache' : 'reload',
    });
    if (resposta.status !== 304 || (etagLocal && resposta.headers.get('ETag') === etagLocal)) {
      return resposta;
    }

    // O navegador pode receber um 304 sem ter o corpo que ele valida.
    opcoes.signal?.throwIfAborted();
    return fetchImpl(url, { ...opcoes, cache: 'no-store' });
  };
}

export function criarCoordenadorDeRequisicoes(fetchImpl = fetch) {
  let sequenciaAtual = 0;
  let controladorAtual = null;

  return {
    iniciar(url, opcoes = {}) {
      controladorAtual?.abort();
      const controlador = new AbortController();
      controladorAtual = controlador;
      const id = ++sequenciaAtual;
      const promise = fetchImpl(url, { ...opcoes, signal: controlador.signal })
        .then((response) => ({ response }));
      return { id, promise };
    },
    eAtual(id) {
      return id === sequenciaAtual;
    },
    cancelar() {
      sequenciaAtual += 1;
      controladorAtual?.abort();
      controladorAtual = null;
    },
  };
}

export function criarEstadoPosicoes() {
  let veiculos = [];
  return {
    obter() {
      return veiculos;
    },
    substituir(novosVeiculos) {
      if (!Array.isArray(novosVeiculos)) throw new TypeError('A lista de veículos deve ser um array.');
      veiculos = novosVeiculos;
      return veiculos;
    },
  };
}
