// Barra superior: grupos em menus suspensos (<details>) e, no celular, o botão "Menu".
// Abrir um grupo fecha os outros; clicar fora, apertar Esc ou escolher uma página fecha tudo.
const menu = document.getElementById('menu-principal');
const botao = menu?.querySelector('.menu-botao');
const grupos = [...(menu?.querySelectorAll('.nav-menu') ?? [])];

function fecharGrupos(exceto = null) {
  for (const g of grupos) if (g !== exceto) g.open = false;
}

function definirMovel(aberto) {
  menu.classList.toggle('menu-aberto', aberto);
  botao.setAttribute('aria-expanded', String(aberto));
  botao.textContent = aberto ? 'Fechar' : 'Menu';
  // No celular, o grupo da página atual já vem aberto.
  if (aberto) for (const g of grupos) g.open = Boolean(g.querySelector('[aria-current="page"]'));
}

if (menu) {
  for (const g of grupos) g.addEventListener('toggle', () => { if (g.open && !menu.classList.contains('menu-aberto')) fecharGrupos(g); });
  botao?.addEventListener('click', () => definirMovel(botao.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (evento) => {
    if (!evento.target.closest('a')) return;
    fecharGrupos();
    if (botao && menu.classList.contains('menu-aberto')) definirMovel(false);
  });
  document.addEventListener('click', (evento) => { if (!menu.contains(evento.target)) fecharGrupos(); });
  document.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape') return;
    const aberto = grupos.find(g => g.open);
    if (aberto) {
      aberto.open = false;
      aberto.querySelector('summary').focus();
    } else if (botao && menu.classList.contains('menu-aberto')) {
      definirMovel(false);
      botao.focus();
    }
  });
}
