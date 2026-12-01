// Erro de preenchimento aparece no próprio campo (balão nativo do navegador), não numa caixa
// separada; some assim que a pessoa corrige. Campo dentro de "Mais opções" fechado é aberto antes.

export function avisarNoCampo(campo, mensagem) {
  if (!campo?.setCustomValidity) return false;
  const recolhido = campo.closest?.('details:not([open])');
  if (recolhido) recolhido.open = true;
  campo.setCustomValidity(mensagem);
  campo.reportValidity?.();
  const limpar = () => { campo.setCustomValidity(''); campo.removeEventListener('input', limpar); campo.removeEventListener('change', limpar); };
  campo.addEventListener('input', limpar);
  campo.addEventListener('change', limpar);
  return false;
}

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
