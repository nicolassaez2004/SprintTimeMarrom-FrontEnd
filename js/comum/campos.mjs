// Erro de preenchimento aparece no próprio campo (balão nativo do navegador), não numa caixa
// separada; some assim que a pessoa corrige. Campo dentro de "Mais opções" fechado é aberto antes.

// Com `liberarNoReenvio`, o aviso é só um alerta: o próximo clique em enviar (ou Enter, que o
// navegador converte em clique no botão) limpa o erro antes da validação nativa, para que o
// envio chegue ao submit. Sem isso o balão bloquearia o reenvio até a pessoa editar o campo.
export function avisarNoCampo(campo, mensagem, { liberarNoReenvio = false } = {}) {
  if (!campo?.setCustomValidity) return false;
  const recolhido = campo.closest?.('details:not([open])');
  if (recolhido) recolhido.open = true;
  campo.setCustomValidity(mensagem);
  campo.reportValidity?.();
  const form = liberarNoReenvio ? campo.form : null;
  const aoClicar = evento => { if (ehEnvio(evento.target)) limpar(); };
  const limpar = () => {
    campo.setCustomValidity('');
    campo.removeEventListener('input', limpar);
    campo.removeEventListener('change', limpar);
    form?.removeEventListener('click', aoClicar, true);
  };
  campo.addEventListener('input', limpar);
  campo.addEventListener('change', limpar);
  form?.addEventListener('click', aoClicar, true);
  return false;
}

const ehEnvio = alvo => Boolean(alvo?.closest?.('button:not([type]), button[type="submit"], input[type="submit"]'));

// A data final nunca antes da inicial: o próprio seletor impede (min acompanha a inicial).
export function ligarPeriodo(inicio, fim) {
  if (!inicio || !fim) return;
  const ajustar = () => { fim.min = inicio.value ? inicio.value : ''; };
  inicio.addEventListener('change', ajustar);
  ajustar();
}

export function periodoInvertido(inicio, fim) {
  return Boolean(inicio?.value && fim?.value && fim.value < inicio.value);
}
