// Menu no celular: a navegação fica recolhida atrás do botão "Menu". No computador o botão
// não aparece e o menu fica sempre visível (css/padrao.css).
const menu = document.getElementById('menu-principal');
const botao = menu?.querySelector('.menu-botao');

function definir(aberto) {
  menu.classList.toggle('menu-aberto', aberto);
  botao.setAttribute('aria-expanded', String(aberto));
  botao.textContent = aberto ? 'Fechar' : 'Menu';
}

if (menu && botao) {
  botao.addEventListener('click', () => definir(botao.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (evento) => { if (evento.target.closest('a')) definir(false); });
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && menu.classList.contains('menu-aberto')) {
      definir(false);
      botao.focus();
    }
  });
}
