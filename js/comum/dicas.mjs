// Dicas: a tela mostra só o essencial; a explicação de cada caixa aparece ao passar o mouse,
// ao focar com o teclado ou ao tocar (celular). Basta pôr data-dica="texto" no elemento.
// Funciona também em elementos criados depois pelo JavaScript (delegação de eventos).

const balao = document.createElement('div');
balao.id = 'dica-balao';
balao.className = 'dica-balao';
balao.setAttribute('role', 'tooltip');
balao.hidden = true;
let alvo = null;

const FOCAVEIS = 'a[href], button, input, select, textarea, summary, [tabindex]';

// Caixa sem nada focável dentro passa a receber foco, para quem usa teclado também ler a dica.
function prepararFoco(raiz = document) {
  for (const el of raiz.querySelectorAll?.('[data-dica]') ?? []) {
    if (!el.matches(FOCAVEIS) && !el.querySelector(FOCAVEIS)) el.tabIndex = 0;
    if (!el.hasAttribute('aria-description')) el.setAttribute('aria-description', el.dataset.dica);
  }
}

function posicionar() {
  const r = alvo.getBoundingClientRect();
  const largura = Math.min(320, window.innerWidth - 24);
  balao.style.maxWidth = `${largura}px`;
  const b = balao.getBoundingClientRect();
  let x = r.left + Math.min(r.width, 280) / 2 - b.width / 2;
  x = Math.max(12, Math.min(x, window.innerWidth - b.width - 12));
  let y = r.top - b.height - 8;
  balao.dataset.lado = 'cima';
  if (y < 8) { y = r.bottom + 8; balao.dataset.lado = 'baixo'; }
  balao.style.left = `${x + window.scrollX}px`;
  balao.style.top = `${y + window.scrollY}px`;
}

function mostrar(el) {
  if (!el?.dataset.dica) return;
  alvo = el;
  balao.textContent = el.dataset.dica;
  balao.hidden = false;
  posicionar();
}

function esconder() {
  balao.hidden = true;
  alvo = null;
}

function iniciar() {
  document.body.append(balao);
  prepararFoco();
  new MutationObserver(mudancas => {
    for (const m of mudancas) for (const no of m.addedNodes) {
      if (no.nodeType !== 1) continue;
      if (no.matches('[data-dica]')) prepararFoco(no.parentElement ?? document);
      else prepararFoco(no);
    }
  }).observe(document.body, { childList: true, subtree: true });

  document.addEventListener('mouseover', e => {
    const el = e.target.closest?.('[data-dica]');
    if (el && el !== alvo) mostrar(el);
    else if (!el && alvo && !alvo.contains(document.activeElement)) esconder();
  });
  document.addEventListener('focusin', e => mostrar(e.target.closest?.('[data-dica]')));
  document.addEventListener('focusout', () => { if (alvo && !alvo.matches(':hover')) esconder(); });
  // Toque: tocar numa caixa com dica mostra a dica; tocar fora esconde.
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-dica]');
    if (el) mostrar(el);
    else esconder();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') esconder(); });
  window.addEventListener('scroll', () => { if (alvo) posicionar(); }, { passive: true });
  window.addEventListener('resize', () => { if (alvo) posicionar(); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();
