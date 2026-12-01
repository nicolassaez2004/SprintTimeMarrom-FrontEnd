# Padrão visual e de fluxo do Observa SP

Prioridade dos clientes: documentação, coleta e funções essenciais, e não painéis com muitos
controles. Na tela fica só o essencial; o que explica algo aparece **ao passar o mouse** (ou ao
focar ou tocar) sobre a caixa correspondente.

O sistema foi gerado com a skill ui-ux-pro-max e está registrado em
[design-system/observa-sp/MASTER.md](../design-system/observa-sp/MASTER.md). A implementação é
[css/base.css](../css/base.css).

## Base visual ([css/base.css](../css/base.css))

- **Estilo:** minimalismo suíço. Conteúdo alinhado à esquerda, em grade, com alto contraste e sem
  enfeites.
- **Fonte:** Atkinson Hyperlegible (Google Fonts), feita para legibilidade máxima. Corpo de 16 px;
  nenhum texto abaixo de 13 px.
- **Cores:**
  - tinta azul-marinho `#0f172a` (títulos e texto);
  - texto secundário `#475569`;
  - bordas `#e2e8f0`;
  - fundo `#f8fafc`;
  - **azul `#0369a1` só no que é clicável:** links, botão principal, foco e página atual no menu.
  - Avisos, erros e sucessos usam fundo claro e texto escuro da mesma cor.
- **Controles:** pelo menos 44 px de altura (toque) e foco sempre visível. Movimento reduzido é
  respeitado.
- Cada página carrega `base.css` e, depois, só a sua folha (`series.css`, `saude.css`...). A
  folha da página não redefine fonte, cores nem componentes.

## Menu

O menu é igual em todas as páginas e é desenhado como uma linha de ônibus: cada página é uma
parada, e a atual é a parada preenchida. Os grupos seguem a ordem de prioridade:

| Grupo | Páginas |
|---|---|
| Agora | Ônibus ao vivo |
| Dados abertos | Documentação, Baixar dados, Histórico por linha, Acervo oficial |
| Coleta | Qualidade da coleta, Saúde da plataforma |
| Análises | Mapa de indicadores, Relatório de associações |

No celular, o menu fica atrás do botão **Menu** ([js/comum/menu.mjs](../js/comum/menu.mjs)).

## Esqueleto de toda página

1. **Título.** A frase que explica a página é a dica do título: `<h1 data-dica="…">`.
2. **Formulário só com o essencial**, terminando na ação principal, cujo nome é um verbo: "Ver no
   mapa", "Ver histórico", "Ver período". Campos opcionais ficam em
   `<details class="mais-opcoes">`, fechado. Campo obrigatório nunca vai ali dentro.
3. **Resultado.** Mensagens de estado (carregando, vazio, erro) continuam à vista, porque são
   retorno do que a pessoa fez. Vazio não é erro: diga o que mudar.
4. **Números de apoio** em "Detalhes" recolhido. **Explicações** em dicas. Nada de rodapé, crédito
   de equipe, trilha, selo ou rótulo em caixa alta.

## Dicas ([js/comum/dicas.mjs](../js/comum/dicas.mjs))

- Basta pôr `data-dica="texto"` em qualquer elemento, inclusive nos criados pelo JavaScript.
- A dica aparece ao passar o mouse, ao focar com o teclado ou ao tocar. É lida pelos leitores de
  tela (`aria-description`) e fecha com Esc.
- Um sublinhado pontilhado indica os textos que têm dica.
- A dica é curta: uma ou duas frases sobre o que a caixa quer dizer. Dado não vai em dica.

## Página nova

1. Copie o `<aside class="sidebar">` de uma página existente, marque a atual com
   `aria-current="page"` e inclua a página nova no menu das outras.
2. Carregue a fonte, `css/base.css`, a folha da página, `js/comum/menu.mjs` e
   `js/comum/dicas.mjs`.
3. Inclua o caminho em `PAGINAS` no [servidor.py](../servidor.py).
