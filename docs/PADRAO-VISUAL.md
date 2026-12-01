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
- **Dicas:** o sublinhado pontilhado só aparece ao passar o mouse; o cursor de ajuda já indica.
- Cada página carrega `base.css` e, depois, só a sua folha (`series.css`, `saude.css`...). A
  folha da página não redefine fonte, cores nem componentes.

## Barra superior

A mesma em todas as páginas: a marca à esquerda e, à direita, "Ônibus ao vivo" e os grupos em
menus suspensos. O grupo da página atual fica sublinhado.

| Grupo | Páginas |
|---|---|
| (direto) | Ônibus ao vivo |
| Dados abertos | Documentação, Baixar dados, Histórico por linha, Acervo oficial |
| Coleta | Qualidade da coleta, Saúde da plataforma |
| Análises | Mapa de indicadores, Relatório de associações |

No celular, os grupos ficam atrás do botão **Menu** ([js/comum/menu.mjs](../js/comum/menu.mjs)).

## Esqueleto de toda página: pergunta em cima, resposta embaixo

1. **Faixa escura** (`<section class="faixa">`) com o título e a consulta. A consulta é um bloco
   branco, como uma barra de busca, só com os campos essenciais e a ação principal, cujo nome é
   um verbo ("Ver histórico", "Ver no mapa"). Opcionais ficam em
   `<details class="mais-opcoes">`, fechado; campo obrigatório nunca vai ali dentro.
2. **Resultado** na área clara, logo abaixo. Mensagens de estado (carregando, vazio, erro)
   ficam à vista. Vazio não é erro: diga o que mudar.
3. A frase que explica a página é a **dica do título** (`<h1 data-dica="…">`).
4. **Números de apoio** em "Detalhes" recolhido e **explicações** em dicas. Nada de rodapé,
   crédito de equipe, trilha, selo ou rótulo em caixa alta.

A página inicial abre com a frase "Os ônibus de São Paulo, em dados abertos.", os quatro atalhos
das tarefas principais e o mapa ao vivo logo abaixo.

**Mapas:** não há selo nem crédito sobre o mapa. O crédito que a licença do OpenStreetMap
(ODbL) exige fica na linha de fonte, embaixo do mapa ("Mapa: colaboradores do OpenStreetMap").
Não remova essa linha.

## Dicas ([js/comum/dicas.mjs](../js/comum/dicas.mjs))

- Basta pôr `data-dica="texto"` em qualquer elemento, inclusive nos criados pelo JavaScript.
- A dica aparece ao passar o mouse, ao focar com o teclado ou ao tocar. É lida pelos leitores de
  tela (`aria-description`) e fecha com Esc.
- O cursor de ajuda indica os textos que têm dica; o sublinhado pontilhado aparece ao passar o
  mouse.
- A dica é curta: uma ou duas frases sobre o que a caixa quer dizer. Dado não vai em dica.

## Página nova

1. Copie o `<header class="topo">` de uma página existente, marque a atual com
   `aria-current="page"` e inclua a página nova no menu das outras.
2. Carregue a fonte, `css/base.css`, a folha da página, `js/comum/menu.mjs` e
   `js/comum/dicas.mjs`.
3. Inclua o caminho em `PAGINAS` no [servidor.py](../servidor.py).
