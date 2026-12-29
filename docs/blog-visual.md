# O visual do blog

Aprovado pelo Jürgen em 23/12/2026. Os desenhos estão em `design/telas/` (`blog-inicio`, `blog-inicio-celular`, `blog-cursor`, `blog-artigo`, `blog-celular`, `blog-detalhes`). A página inicial ganhou a segunda versão no mesmo dia: onde o `blog-celular` ou o `blog-detalhes` mostrar a primeira (cards sem moldura, lista sem painel), vale o `blog-inicio`, o `blog-inicio-celular` e o `blog-cursor`. Este arquivo diz o que o desenho não mostra. O que é o artigo, o contrato e o Markdown continua em `docs/blog.md`; os movimentos, em `docs/movimento.md`, "O blog".

## A regra editorial

As publicações não parecem páginas de produto. O blog oferece valor em primeiro lugar, e o Moodpost aparece só onde ajuda quem lê, na nota da margem. Fora dela, o convite para o Moodpost fica no rodapé.

## O nome

O blog se chama **Entre nós**. "Node", em português, é nó, e o nome é desenhado como dois nodes ligados por uma conexão. Ele é o `h1` da página inicial, com o texto "Entre nós" lido inteiro pelo leitor de tela e pela busca. O endereço continua `/blog`.

- Na página (texto do Jürgen, 23/12/2026), a frase de apoio é "O que postar, como e por quê." e, ao lado, em `--text-muted`, "A rotina de quem planeja, publica e quer ver o conteúdo gerar resultado."
- Descrição para o Google, o compartilhamento e o RSS, as duas frases juntas: "O que postar, como e por quê. A rotina de quem planeja, publica e quer ver o conteúdo gerar resultado."
- `<title>` da página inicial, também no compartilhamento: "Blog Entre nós: conteúdo e planejamento | Moodpost". O nome do RSS continua "Entre nós, o blog do Moodpost", e o `<title>` dos artigos e das categorias termina com o nome do blog: "Cinco formatos de post para testar em janeiro | Entre nós" (desde 25/12/2026; antes, "| Moodpost").
- **O título de um artigo em cada lugar (25/12/2026):** o `<title>` usa o `seoTitle` do artigo e, sem ele, o `title`, os dois com "| Entre nós". O card das redes (`og:title` e `twitter:title`) usa sempre o `title`, também com "| Entre nós", para quem clica reconhecer a página. O `h1`, as listas, o RSS e o `headline` do JSON-LD usam o `title` puro. O `og:site_name` continua "Moodpost".
- No cabeçalho das páginas do blog, "Blog Entre nós" fica no lugar do "Em breve" e leva a `/blog/`, com "Blog" em `--text-muted` e "Entre nós" em `--text`, numa pílula só. É para quem chega pelo Google direto num artigo saber onde está.
- No resto do site, o cabeçalho ganha o mesmo link depois do "Em breve", sem fundo, **só quando existir ao menos um artigo no ar**. Sem artigo, ele fica como hoje.

O nome, a frase, o autor e as cores ficam num arquivo só do site, e não espalhados pelas páginas.

## As categorias

O `moodpost.json` continua só com `id` e `name`. A cor, o desenho e a frase de cada uma são do site:

| id | Cor (token) | Desenho | Frase da página da categoria |
| --- | --- | --- | --- |
| `tendencias` | `--type-text` | Uma linha que se destaca das outras | O que está em alta, e como saber se serve para o seu perfil. |
| `ideias-de-post` | `--type-carousel` | Um ponto que abre vários caminhos | Pautas e perguntas para quando a ideia não vem. |
| `formatos` | `--type-image` | As proporções dos posts, uma sobre a outra | Carrossel, vídeo, texto, imagem: qual usar e como montar. |
| `gestao-de-perfis` | `--type-video` | O calendário, com os dias escolhidos ligados | Planejar, organizar e manter o ritmo. |
| `ferramentas` | `--type-audio` | Três saídas, e uma conexão feita | O que cada uma resolve, com os contras. |
| `novidades` | `--type-link` | A marca do Moodpost | O que mudou no Moodpost. |

- O texto sobre a cor é sempre `--bg`. A cor nunca aparece sem o nome da categoria.
- Uma categoria nova no contrato, sem desenho no site, usa o `--accent` e o desenho de `ideias-de-post`, para o build não parar.
- Cada categoria com artigo ganha a página `/blog/categoria/<id>/` (o endereço já está reservado), com `canonical` e no sitemap. Sem artigo, a página não existe.
- A fileira de categorias só aparece quando duas delas têm artigo, e mostra só as que têm.

**O desenho da etiqueta (`blog-cursor`).** Com o cursor ou o foco, o assunto sai de trás da etiqueta. É outro desenho, menor que o da capa, decorativo (`aria-hidden`) e sem receber clique:

| Categoria | O que aparece |
| --- | --- |
| Todos | Seis pontos, um de cada cor |
| `tendencias` | Uma linha que sobe e dispara acima das outras |
| `ideias-de-post` | Uma lâmpada, com raios que terminam em portas |
| `formatos` | A imagem, o vídeo vertical e o texto, em leque |
| `gestao-de-perfis` | Um calendário, com os dias se preenchendo |
| `ferramentas` | Um plugue que encaixa na tomada, com faísca |
| `novidades` | O Moody espiando, com as mãos na borda da etiqueta |

- A etiqueta tem 48px de altura e fundo opaco, para o desenho sair de trás dela. O desenho sobe até 88px (as estrelas de Novidades; os outros, até 79px), e a fileira tem 92px livres acima no computador.
- Na página de uma categoria, a etiqueta dela fica com o desenho sempre para fora, também no celular, onde não há cursor. A fileira que rola de lado precisa de espaço em cima, para não cortar o desenho.
- Categoria nova, sem desenho no site: a etiqueta só acende a borda, em `--accent`.

**A fileira no celular (23/12/2026, `blog-cursor`, "A fileira no celular").** É a fileira rolável da barra de ferramentas do app (`Toolbar.md`), sem as setas, porque no toque o dedo arrasta:

- As etiquetas vão até as bordas da tela, e uma máscara (`mask-image`) de 56px esmaece cada ponta em que a fileira continua. Na ponta em que ela acaba, não há esmaecido, e a etiqueta aparece inteira.
- O esmaecido cresce nos primeiros 36px de rolagem e some nos últimos 36px, guiado pela própria rolagem (`animation-timeline: scroll()`). Segue o dedo, sem duração própria, e continua com movimento reduzido. Onde o navegador não tem isso, um script faz a mesma conta.
- Se as etiquetas couberem na largura, a fileira não rola e nada esmaece.
- O foco do teclado para a etiqueta inteira à vista, fora do esmaecido (`scroll-padding-inline` de 56px).
- Só vale onde o dedo rola (`pointer: coarse`). Em janela estreita com mouse, as etiquetas quebram em linhas, porque a roda do mouse não rola para os lados.

**O script da fileira** (`Categorias.astro`, logo depois dela, antes da primeira pintura). Faz só o que o CSS não faz:

- Na página de uma categoria, rola a fileira até a etiqueta dela ficar no meio.
- Quando as etiquetas quebram e a aberta cai numa segunda linha, abre espaço acima dela, para o desenho não passar por cima da linha de cima.
- Onde o navegador não tem `animation-timeline`, calcula o esmaecido.

Sem JavaScript, a fileira continua rolando, sem o esmaecido nesses navegadores e começando em "Todos".

## As capas

- Com `cover`, a imagem ocupa o lugar do desenho na lista e na faixa do artigo.
- Sem `cover`, o desenho da categoria, em SVG no HTML, decorativo (`aria-hidden`). Cada desenho tem duas versões, menos o de Novidades, e elas se alternam pela ordem de publicação dentro da categoria.
- A imagem de compartilhamento de um artigo sem `cover` é o mesmo desenho, em JPG de 1200 × 630, gerado no build. Ela substitui o `og.png` só nos artigos.
- As imagens saem das categorias do `moodpost.json` (categoria nova, sem desenho, ganha a dela), com as cores lidas dos tokens, porque o sharp não lê variável de CSS. Um teste confere a cor de um ponto do JPG.

## O fundo

Corrigido em 23/12/2026: a grade de pontos das telas sumia aos poucos no meio da página, e o fundo parecia escurecer.

- O fundo é uma cor só, `--bg`, da primeira à última linha. Sem degradê, sem sombra nas bordas e sem máscara.
- A página inicial, as de categoria e a 404 têm a grade de pontos em `--canvas-dot`, com a mesma força na página inteira, até o fim do rodapé, como a página de privacidade.
- O artigo não tem a grade em nenhuma parte, também da primeira à última linha.
- Na passagem da lista para o artigo, a grade some junto com o resto da lista, sem clarear nem escurecer o fundo.

## A página inicial

- O artigo mais novo é o destaque; do segundo ao quarto, a fileira; do quinto em diante, a lista "Mais artigos".
- As datas aparecem sempre com o ano. A única sem ano é a do "Atualizado em", quando é o mesmo ano da publicação.
- **O destaque** fica num painel (`--chrome`, borda `--border`), com "Mais recente", o título, o resumo, os dados e o botão "Ler artigo" sempre à vista. O painel inteiro é um link só; o botão é desenho dentro dele, e não um segundo link.
- **"Últimos artigos"** são três cards no formato de node: `--chrome`, borda `--border`, a capa dentro e uma seta num círculo `--surface-2`. O card inteiro é clicável.
- **"Mais artigos"** fica num painel em `--surface-2`, mais claro que os cards e sem os pontos atrás do texto. As linhas são separadas por `--border-strong` a 38% de opacidade, e o círculo da seta usa `--surface-pressed`. No celular, a seta e o resumo somem.
- **Com o cursor ou o foco do teclado:** a borda do card acende na cor da categoria (2px, num traço só: a soma de borda e sombra de 1px falha em tela grande sem Retina), as portas aparecem dos dois lados, a conexão corre até o card vizinho (o último liga com o anterior), a seta ganha a cor e o título, o sublinhado. A linha de "Mais artigos" ganha o fundo `--surface-pressed`, a borda, também de 2px, uma porta à esquerda e a seta na cor. O destaque só acende a borda e avança a seta, sem sublinhado.
- Em telas sem cursor, nada disso fica preso depois do toque (`@media (hover: hover)`), e a conexão entre cards não existe quando eles estão um embaixo do outro.
- As páginas de categoria usam as mesmas partes, só com os artigos dela. O "Continue lendo" usa os cards em node; a página de erro, as linhas num painel.
- Com menos artigos, as partes vazias não aparecem. Sem nenhum, o Moody e a frase de hoje, "Ainda não há artigos por aqui.", com `noindex`.

## O artigo

- **O autor:** "Por Jürgen, criador do Moodpost", igual em todos os artigos, com o nome ligado ao perfil dele, `https://www.linkedin.com/in/jurgen-bergallo/`. Não é campo do artigo, e o Moodpost não envia nada. No JSON-LD, o `author` passa a ser `Person`, com o mesmo nome e o mesmo `url`; o `publisher` continua sendo o Moodpost. Desde 25/12/2026, o artigo leva também `<meta name="author" content="Jürgen">`, que o LinkedIn lê; as outras páginas não levam.
- **O tempo de leitura:** calculado no build, a 200 palavras por minuto, arredondado, com o mínimo de 1 min. Não conta código, texto alternativo nem endereço de link.
- **O índice:** os `h2` do artigo, a partir de três. No celular, vira a linha de progresso no topo, sem os nomes, também só a partir de três.
- **A faixa em telas médias:** o desenho (ou a capa) fica ao lado do título a partir de 1100px; entre 640 e 1099px ele vai para baixo do título, com a altura limitada, para não tomar a tela.
- **O elemento do texto** mantém a classe `corpo`: o app monta o site num teste e lê o texto dali.
- **O texto:** 19px no computador e 18px no celular, com até 680px de largura, sem a grade de pontos atrás. Desde 25/12/2026, os parágrafos, as listas e as células de dados da tabela (`td`) ficam em `--text-reading` (`#CCCCD5`), um tom mais suave que o `--text`, porque o branco de antes cansava num texto longo: sobre o `--bg`, 12,3 para 1 (Lc 76 no APCA), contra 16,6 (Lc 95). Títulos, o `th` (o título da coluna), negrito, links e código continuam em `--text`. A citação e a nota "No Moodpost" continuam em `--text-muted`, com o negrito e o código dela também: o tom e o retorno ao `--text` valem só para o texto corrido (`.corpo > p`, as listas e o `td`). O token mora no bloco do fim do `src/styles/tokens.css`, só do site, que não vem do `marca/tokens.json`. As telas ainda mostram o tom antigo. Vale só no corpo do artigo.
- **A tabela (29/12/2026):** ocupa a largura inteira do texto. Cada coluna tem pelo menos 140px, contando o espaço interno; quando não cabem, a tabela desliza para o lado sozinha, sem mexer a página. Em 390px, duas colunas cabem e três já deslizam. A caixa que desliza (`div.tabela`, posta por `src/scripts/blog-tabela.ts`) recebe o foco do teclado, com o mesmo foco visível dos links. O `th` tem peso 500, em `--text`, com a linha de baixo do cabeçalho em `--border-strong`; as outras linhas, em `--border`. O alinhamento de cada coluna vem do Markdown. A primeira coluna começa rente ao texto e a última termina rente à borda, sem o espaço de fora. Do lado que ainda tem o que rolar, a caixa mostra uma faixa suave em `--surface-pressed` (24px), só com CSS: ela some quando a rolagem chega àquela ponta, e a tabela que cabe não mostra nenhuma.
- **Continue lendo:** três artigos, primeiro os da mesma categoria, depois os mais novos, sem repetir o atual.

## A nota "No Moodpost"

Um parágrafo que começa com "No Moodpost:" ou "No Moodpost," (em negrito ou não) vira a nota, ligada ao parágrafo de cima. É regra do site: o Moodpost envia um parágrafo comum. A vírgula entrou em 25/12/2026: é o jeito natural de escrever, e o primeiro artigo saiu sem a nota por causa dela.

- O começo "No Moodpost:" ou "No Moodpost," sai do texto e vira o título da nota, sempre "No Moodpost". A primeira letra do que sobra fica maiúscula, mesmo dentro de negrito, itálico ou link (só quando o texto começa por uma letra, e nunca dentro de código): "No Moodpost, o planejamento de ideias" vira "O planejamento de ideias". Links, negrito e itálico de dentro continuam.
- "No Moodpost" sem dois pontos nem vírgula logo depois ("No Moodpost você...") é um parágrafo comum.
- No HTML, a nota é um `aside` logo depois do parágrafo, na ordem de leitura. A margem é só posição.
- Quando a margem não cabe, ela desce para baixo do parágrafo, como no celular.
- A nota não pula: em tela larga, o CSS já a põe na margem desde o começo, e o script só empurra a segunda quando as duas se encostam, medindo de novo quando as fontes e as imagens carregam e quando a janela muda de tamanho. Sem JavaScript, ela fica embaixo do parágrafo, decidido antes da primeira pintura.
- Duas notas próximas não podem se sobrepor na margem.
- Só vale um parágrafo solto: dentro de lista ou citação, fica como está. Sem parágrafo antes, a nota aparece no lugar dela, sem a conexão.
- O `conferir:blog` avisa, sem erro, quando há mais de duas notas no artigo.
- No RSS e na descrição automática, ela não entra como começo do texto.

## A página de erro

O Moody, a frase de hoje e os **três** artigos mais recentes (o desenho do celular mostra dois). Sem nenhum artigo, o botão leva ao início.

## O rodapé

Instagram, Threads, LinkedIn (do Moodpost) e Privacidade, com a frase "O Moodpost chega em breve. Acompanhe por aqui." O RSS não tem link visível, mas o arquivo e o `<link rel="alternate">` continuam.

## O que fica para depois

- **A narração** (`design/telas/blog-narracao.dc.html`): só depois do primeiro artigo no ar, porque o canal Blog do app ainda não aceita áudio. Não construir agora.
- **A newsletter** e **a imagem com link:** em ideias.

Os textos dos desenhos são de exemplo. Eles nunca entram em `src/content/blog/`: para ver as páginas cheias, use um cenário de `tests/blog/`.
