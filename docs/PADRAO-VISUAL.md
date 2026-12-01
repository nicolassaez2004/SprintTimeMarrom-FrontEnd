# Padrão visual e de fluxo do Observa SP

Os clientes pediram prioridade para a documentação, a coleta e as funções essenciais, e não para
painéis com muitos controles. O objetivo é que o próximo passo de cada tela seja óbvio.

## Menu

O menu é igual em todas as páginas e é gerado com a mesma marcação. Os grupos seguem a ordem de
prioridade:

| Grupo | Páginas |
|---|---|
| Agora | Ônibus ao vivo |
| Dados abertos | Documentação, Baixar dados, Histórico por linha, Acervo oficial |
| Coleta | Qualidade da coleta, Saúde da plataforma |
| Análises | Mapa de indicadores, Relatório de associações |

- Ele é desenhado como uma linha de ônibus: cada página é uma parada, e a atual é a parada
  preenchida (`aria-current="page"`).
- No celular, fica recolhido atrás do botão **Menu** ([js/comum/menu.mjs](../js/comum/menu.mjs)).

## Esqueleto de toda página

1. **Título e uma frase** dizendo o que a pessoa consegue fazer ali. Sem rótulo em caixa alta
   acima do título, sem trilha "São Paulo / …" e sem selo "Acesso público".
2. **Um formulário só com o essencial**, terminando na ação principal, cujo nome é um verbo: "Ver
   no mapa", "Ver histórico", "Ver período".
3. **"Mais opções"** (`<details class="mais-opcoes">`) para campos opcionais ou avançados. Começa
   fechado, e o resumo diz o que há dentro, por exemplo "linha, local e rede". Campo obrigatório
   nunca fica aqui dentro: com o bloco fechado, o navegador não consegue mostrar o erro.
4. **O resultado.** Vazio não é erro: explique o motivo e o que mudar.
5. **"Como ler"** (`<details class="como-ler">`) no fim, para a explicação do método.

## Componentes ([css/padrao.css](../css/padrao.css), carregado por último)

- **Cores:**
  - marrom da marca `#6f4d39`, para a ação principal e a página atual;
  - texto `#1f2b24`;
  - texto secundário `#56625a`;
  - borda `#dfe4dc`;
  - fundo `#f4f5f1`.
- **Letras:** fonte do sistema e corpo de 15 px. Nenhum texto abaixo de 12 px. Rótulos em caixa
  normal.
- **Botões:** `.button.primary` para a ação principal, uma por formulário; `.button.secondary`
  para as demais. Não usar setas decorativas (↗, →) em botão que não leva para fora.
- **Mesma palavra do começo ao fim:** o nome no menu é o nome da página. "Baixar dados" no menu
  abre "Baixar dados brutos"; "Qualidade da coleta" abre "Qualidade da coleta".

## Página nova

1. Copie o `<aside class="sidebar">` de uma página existente e marque a página atual com
   `aria-current="page"`. Inclua a página nova no menu de todas as outras.
2. Carregue `css/qualidade.css` (base), a folha da página, `css/padrao.css` e
   `js/comum/menu.mjs`.
3. Inclua o caminho em `PAGINAS` no [servidor.py](../servidor.py).
