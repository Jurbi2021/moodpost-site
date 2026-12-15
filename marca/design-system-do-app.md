Moodpost é um agendador de posts em canvas infinito: cada mês é um quadro, nodes de conteúdo (texto, imagem, vídeo, áudio, PDF, link, carrossel e geração por IA) se conectam a um node de post, e o post sai nos canais escolhidos. A interface existe para deixar o conteúdo aparecer. Ela recua, fica neutra e só usa cor quando a cor quer dizer alguma coisa.

Três palavras guiam todas as decisões: **expansividade**, **liberdade** e **facilidade**.

## Princípios

- **A mídia aparece, a interface recua.** Painéis, bordas e barras ficam em `bg`, `chrome`, `surface` e `border`. Imagens e vídeos são o que mais chama atenção no canvas.
- **Cor só com significado.** Cor existe para dois fins: o tipo do node (`type-*`) e o estado do post (`status-*`). O resto é neutro. `accent` marca seleção, foco e o estado agendado.
- **Densidade baixa.** Prefira espaço a mais do que a menos. Mostre o resumo e abra os detalhes quando o usuário pede (o post recolhido só mostra canais, data e estado).
- **Uma mensagem, uma vez.** A mesma mensagem nunca se repete por canal, por item ou por linha: aparece uma vez, com os afetados juntos, como nas pendências do post. Antes de fechar uma tela, confira o estado em que tudo dá errado ao mesmo tempo (D149).
- **Sempre o próximo passo.** Todo aviso, erro ou estado vazio diz o que fazer em seguida, com um botão quando houver uma ação.
- **Nada é decorado.** Sem gradientes, sem sombras em nodes, sem emoji, sem cards com faixa colorida na lateral.

## Conteúdo e tom

- Escreva em português do Brasil, informal e direto, falando com "você" de forma implícita. Exemplo: "Conecte um PDF ou uma imagem para publicar aqui."
- Nunca use travessão. Ligue as ideias com vírgula, ponto ou conectivos ("porque", "então", "mas").
- Botões começam com verbo e dizem exatamente o que acontece: "Adicionar node de PDF", "Corrigir e tentar de novo", "Ir para o node", "Tirar LinkedIn deste post".
- **A interface fala do que a pessoa vê e faz, nunca de como o Moodpost funciona por dentro** (05/12/2026, pedido do Jurgen). Nada de "modelo", "fila", "servidor", "cache" ou nomes de bibliotecas; o recurso é chamado pelo nome que aparece na tela ("o Apagar", "o Ajuste"). Também não se explica o que o sistema faz sozinho quando isso não muda a ação da pessoa ("O modelo preenche o lugar." sai; "Pinte o que você quer tirar da foto." fica). A exceção é o aviso que só aparece para quem instalou o Moodpost na própria máquina e precisa agir nela, como "Rode npm run agendador".
- Erros explicam o que houve e como resolver, sem pedir desculpas: "O LinkedIn não aceita carrossel com vídeo." Depois, a ação.
- Avisos de consequência falam do resultado: "Se seguir assim, só o Instagram será publicado."
- Nomes automáticos usam o tipo e um número: "Texto #1", "Imagem #2", "Post #3". Uma cópia ganha " cópia" no fim.
- Datas no formato curto em minúsculas: "15 out · 10:00". Meses por extenso em títulos: "Outubro 2026". Use o ponto médio ( · ) para separar metadados.
- Rótulos de seção em caixa alta só no estilo `overline` ("CANAIS", "DATA", "NESTE MÊS").
- Termos fixos: "node", "post", "canal", "insumo" (o que entra no post), "canvas", "calendário", "integrações".

## Cor

- Monte as telas com `bg` no fundo, `chrome` nas barras e no cabeçalho, `surface` nos nodes e `surface-2` em campos e itens ativos. Separe com `border`; use `border-strong` só em chips, botões secundários e no node de post.
- Texto principal em `text`, apoio em `text-muted`. Não existe tom de texto mais apagado que `text-muted`: rótulos, contadores e metadados se diferenciam por tamanho, peso e caixa alta, nunca por um cinza mais fraco.
- **Contraste é regra, não ajuste.** Todo texto tem pelo menos 4,5:1 sobre o fundo onde aparece, nos dois temas (3:1 em textos de 24px ou mais). Bordas de elementos clicáveis, anéis de foco e ícones com significado têm pelo menos 3:1. Uma cor nova só entra no sistema depois dessa checagem. Elementos desabilitados são a única exceção, e mesmo eles dizem o motivo em texto.
- A ação principal usa `primary` com `on-primary`. Use uma por tela.
- Cada tipo de node tem uma cor fixa, igual no ícone, na porta, na conexão e no minimapa: `type-text`, `type-image`, `type-video`, `type-audio`, `type-pdf`, `type-link`, `type-carousel`. O fundo do ícone usa a versão `-soft`. O node de post não tem cor de tipo: o ícone é `primary` com `on-primary`.
- Nodes de IA usam a cor do que geram, com o ícone de brilho no lugar do ícone do tipo.
- Os estados do post são `status-scheduled`, `status-published`, `status-pending`, `status-failed` e `status-draft`, cada um com sua versão `-soft` para fundos. A cor do estado aparece na pílula, na borda do node e no card do calendário, e sempre vem com a palavra, porque verde e vermelho não se distinguem só pela cor.
- **O feito e o ritmo nas barras do objetivo** (D128, 19/11/2026). O feito é sólido em `text`. O ritmo, a conta de onde o mês fecha se seguir como vai, é listrado em `text-muted` (traço de 2px a cada 5px, a 45°), sobre o trilho `surface-2`. A textura, e não só o tom, separa o previsto do feito, porque a diferença entre os dois cinzas é pequena. As listras têm significado e não são decoração; a frase do ritmo, logo abaixo, dá o nome. As metas mostram só o feito, sem ritmo.
- **Os papéis da Nota** (D135, 21/11/2026). A Nota pode ter cor de papel (`note-paper-yellow`, `-pink`, `-green`, `-blue`, `-lilac`), um fundo pastel opaco com o texto em `note-ink`, escuro nos dois temas. É a exceção à regra da cor com significado, porque a nota é conteúdo da pessoa, como uma imagem: quem dá o significado é ela. A paleta não tem vermelho nem verde fortes, para não lembrar os estados do post, e as cores de papel só aparecem na Nota.
- Texto explicativo dentro de uma pendência ou falha usa `status-pending-text` ou `status-failed-text`.
- Avisos imediatos usam `toast` com `on-toast`, invertidos em relação ao tema, e o botão de próximo passo em `toast-action`.
- O tema escuro é o principal. O claro é escolhido pelo usuário e, na primeira abertura, segue o sistema.

## Tipografia

- Use só a Archivo, carregada do Google Fonts com os eixos de largura e peso (`wdth` 62 a 125, `wght` 100 a 900). Na hora de codar, hospede a fonte no próprio projeto com `next/font`, recortada para caracteres latinos.
- **Duas larguras, uma família.** Títulos de 24px ou mais (`title-display`, `title-page`, `wordmark`, `tagline`) usam `font-stretch: var(--stretch-display)`. Todo o resto usa `--stretch-ui`. A versão expandida nunca entra em nodes, e em telas com menos de 640px de largura os títulos voltam para a largura normal. O `metric`, dos números de destaque do analytics, também tem 24px, mas fica na largura normal, porque número não é título.
- Pesos leves: 400 para texto, 450 para rótulos e itens ativos, 500 para títulos. Não use 600 ou mais. A hierarquia vem de tamanho e largura, não de peso.
- Títulos ganham tamanho, não peso: "Outubro 2026" é `title-page`, em 450.
- Datas, horários, contadores e atalhos usam `numeric`, sempre com `font-variant-numeric: tabular-nums`. Não existe fonte mono.
- Conteúdo dentro de nodes usa `body-sm`; a interface em geral usa `body`.
- O texto rico no Expandir do Texto (D167) tem uma escala própria de leitura, porque é o texto da pessoa, e não a interface: `doc-title` (24px), `doc-subtitle` (20px) e `doc-body` (17px), em `--stretch-ui`, inclusive o título de 24px, porque é conteúdo, e não título da interface. Os títulos usam 500, como os outros, e a diferença vem do tamanho. O negrito que a pessoa aplica usa 600, a única exceção à regra dos pesos, porque é formatação escolhida por ela e precisa ser vista. No node, o texto continua em `body-sm`, com o título e o subtítulo só em peso maior (ContentNode.md). Revisão de 05/12/2026, depois do uso do passo 6, com os tamanhos maiores em 06/12/2026, porque na janela quase em tela cheia o texto ficava pequeno.

## Espaço, cantos e superfícies

- Espaçamentos vêm da escala `space-1` a `space-10`. O padrão dentro de nodes é `space-3` nas laterais e `space-2-5` entre linhas.
- Cantos crescem com o tamanho do objeto: `radius-xs` em atalhos, `radius-sm` em campos, `radius-md` em botões e itens de lista, `radius-lg` em nodes de conteúdo, `radius-xl` no node de post, `radius-2xl` em barras flutuantes e modais, `radius-pill` em chips e pílulas.
- Sombra só no que flutua sobre o canvas (`shadow-float`) e em modais (`shadow-modal`). Nodes ficam planos, separados por `border`.
- O canvas tem uma grade de pontos em `canvas-dot`, a cada `canvas-grid`.
- Barras de ferramentas são pílulas flutuantes em `chrome`, a `space-4` da borda, e não painéis fixos. O trilho de nodes fica à esquerda, centralizado na altura (lista 1.3, item 45), ou embaixo, centralizado na largura, nas Configurações (D154); a busca no topo central e o minimapa no canto inferior esquerdo.

## Estados e interação

- Seleção e foco usam um anel de `focus-ring` em `accent`, afastado 3px da borda. Todo elemento interativo mostra esse anel ao receber foco pelo teclado.
- Campo de texto em edição dentro de um node (D101): pelo clique, cantos em `radius-sm` e borda fina neutra (`border-strong`; na Nota, `text-muted`), sem o anel; pelo teclado, o anel em `accent`, afastado 3px, com cantos em `radius-sm`.
- A caixa de seleção do canvas só aparece enquanto o usuário arrasta. Ao soltar, os nodes selecionados ficam só com a borda de selecionado, sem retângulo em volta.
- Conexões: com o mouse em cima, a linha engrossa e mostra um botão de tesoura no meio, em cores neutras (`chrome`, `border-strong`, `text`); clicar corta, com "Desfazer". A tesoura só aparece no hover ou com a conexão selecionada. Clicar na conexão e apertar Delete também apaga.
- Node com falha: borda de 1,5px em `status-failed` e halo de 4px em `status-failed-soft`.
- Canal indisponível fica tracejado em `border-strong`, com texto `text-muted` e o motivo no próprio chip: "YouTube · precisa de vídeo".
- Atalhos de teclado aparecem junto das ações, no componente Kbd. A busca abre com Cmd+K (Ctrl+K no Windows).
- Avisos imediatos aparecem na base da tela, centralizados acima da barra inferior e acima da barra de ferramentas quando ela está embaixo (D154); no máximo dois ao mesmo tempo (revisão de 20/11/2026). Confirmações somem sozinhas; erros ficam até serem fechados.
- Decisões que exigem escolha (mover, duplicar, cancelar) abrem um modal no centro.
- **Aviso no centro** (D169, revisão de 04/12/2026): quando a pessoa tenta algo que não pode ser feito e precisa entender por quê (uma conexão recusada, por exemplo), o aviso abre no centro da tela, na janela pequena do app, por cima do véu: a frase com o motivo e o próximo passo, em `body`, e um botão só, "Entendi" (principal). O Esc também fecha, e o foco volta para onde estava. Não tem título nem ícone. É diferente do aviso imediato na base da tela, que só informa e não interrompe.

## Movimento

Movimento só existe quando ajuda a pessoa a entender o que aconteceu: de onde algo veio, para onde foi ou o que mudou. Esta é a base inicial; durações e curvas são ajustadas na fase 1, já no navegador.

**Animações previstas.** São as únicas que entram no produto. Qualquer outra precisa ser discutida antes de ser criada.

| O quê | Como | Duração |
| --- | --- | --- |
| Zoom e arraste do canvas | Segue o gesto sem atraso; zoom pelo teclado ou "Ir para o node" desliza até o destino | 320ms ao navegar até um node |
| Painel do post | Desliza 24px da direita, com opacidade, ao abrir e ao fechar; com o painel à esquerda (D154), desliza da esquerda. Trocar de post com o painel aberto só troca o conteúdo | 200ms para entrar, 160ms para sair |
| Barra de ferramentas no estilo Ocultar | O mesmo movimento do painel do post: desliza 24px da esquerda, com opacidade, ao aparecer e ao recolher (D154, revisão da D75 em 27/11/2026) | 200ms para entrar, 160ms para sair |
| Conexão encaixando na porta | A curva se prende à porta compatível mais próxima quando o cursor chega perto, e a porta cresce levemente | 120ms |
| Avisos imediatos | Sobem da base da tela ao entrar e descem ao sair; os de cima se reorganizam na pilha | 200ms para entrar, 160ms para sair |
| Hover e clique em botões, chips e itens de lista | Só troca de cor de fundo ou borda | 120ms |
| Passagem entre a home e o mês | Ao clicar no card do mês, o card cresce da miniatura até ocupar a tela e termina como o fundo do canvas (a grade de pontos). A animação é a própria espera: o mês carrega por baixo e os nodes aparecem nesse fundo, sem animação nova. Se o mês chega antes do fim, a troca acontece no fim da animação. A volta para a home não anima. Com movimento reduzido, a troca é direta (revisão da D75 em 16/11/2026) | 320ms, como o zoom ao navegar até um node |
| O Moody (D158, revisão da D75 em 01/12/2026) | Pisca e troca de expressão. Piscar: só a partir de 28px, no painel dele e no painel "Hoje", nunca no botão do cabeçalho, nunca de olhos fechados nem com a aba escondida, a cada 4 a 7 segundos. Trocar de expressão: os braços vão de uma pose à outra com a curva de entrada, os olhos e a boca num fade de 120ms, e a porta da ponta acende 80ms depois; só por um motivo, nunca em ciclo. Com movimento reduzido, não pisca e a troca é imediata | Piscar em 140ms; trocar em 240ms, fechando em 320ms |
| O Moody olha e responde (D173, revisão da D75 em 08/12/2026, oitava animação) | Só no painel "Hoje" da home. Com o cursor a até 160px do rosto, os olhos olham para ele, deslocados no máximo 1,2 unidade do `viewBox` na direção do cursor; longe, voltam ao centro. Com o cursor em cima, o sorriso abre (o sorriso grande do Aceito, sem mexer os braços). No clique, a expressão Aceito por 2 segundos e o balão da fala aparece, sem animação de entrada. Com movimento reduzido, os olhos não seguem o cursor; o resto fica igual. | Olhos e sorriso: 120ms; a volta ao centro: 200ms |

**Curvas.** Entradas usam `cubic-bezier(0.2, 0, 0, 1)`, que começa rápido e assenta devagar. Saídas usam `cubic-bezier(0.4, 0, 1, 1)`. Movimento que segue o gesto (arrastar node, arrastar canvas) não tem curva: acompanha o cursor.

**O que não fazer.**

- Nada de animação decorativa: sem brilhos, pulsos, flutuação, partículas, confete, gradientes animados ou ícones que se mexem sozinhos. A única exceção é o Moody piscando (D158), com os limites da tabela.
- Sem animação na entrada da página ou na troca entre canvas e calendário: a tela aparece pronta. A única exceção é a passagem entre a home e o mês, na tabela acima.
- Sem efeito de mola ou quique, e nada passa de 320ms.
- Sem animar tamanho de fonte, sombra ou desfoque.
- Falha e pendência não piscam. O estado aparece pela cor, pela borda e pelo texto, e fica parado.
- Carregamentos usam o espaço final do conteúdo em `surface-2`, sem shimmer.

**Movimento reduzido.** Quando o sistema pede menos movimento (`prefers-reduced-motion: reduce`), toda animação vira troca imediata ou um fade de 120ms, e a navegação até um node salta direto.

## Iconografia

- A biblioteca de ícones é a [Lucide](https://lucide.dev) (`lucide-react`, licença ISC): traço fino, pontas e junções arredondadas, `fill="none"` e `stroke="currentColor"`.
- Todo ícone passa pelo componente `Icon` (`src/components/Icon.tsx`). Nenhuma tela importa a Lucide direto; o lint barra a importação fora do `Icon`.
- O padrão é 16px com traço de 1,8. Outros tamanhos entram por prop.
- Ícones pequenos, de 11 a 13px, como os de tipo no cabeçalho do node, usam traço entre 2 e 2,4 para continuar legíveis. O `Icon` aplica 2,2 sozinho nesses tamanhos.
- Ícone de tipo: quadrado de 18 a 24px com `radius-xs`, fundo `type-*-soft` e ícone em `type-*`.
- O mapeamento entre os ícones desenhados nas telas de referência e os da Lucide está em `docs/decisoes-no-codigo.md`. Um ícone novo entra primeiro nesse mapeamento e no `Icon`. Baixar usa o `Download` (14/11/2026).
- Se a Lucide não tiver um equivalente bom, o desenho próprio é discutido antes de ser criado, seguindo o mesmo traço.
- A marca do Moodpost não vem da Lucide: é o SVG próprio de `design/assets`.
- Sem emoji na interface. As exceções são a carinha digitada ":(" no título do fechamento do mês (D141), em texto, e o emoji dentro do Selo (D143), que é conteúdo que a pessoa põe no canvas, e não parte da interface: os botões, o cursor e os menus da ferramenta continuam sem emoji.

## Marca

- A marca é um quadrado arredondado com uma paisagem simples e um ponto em `accent`. Use `design/assets/moodpost-mark-on-dark.svg` sobre fundos escuros e `moodpost-mark-on-light.svg` sobre fundos claros.
- Ao lado da marca, o nome "Moodpost" em `heading` no cabeçalho, ou em `wordmark` expandido em peças maiores.
- O slogan é "Planeje e agende seus posts num canvas.", em `tagline` (trocado pelo Jurgen em 15/12/2026; antes, "Do moodboard ao post.").
- O favicon é a marca num SVG só, que troca as cores entre as duas versões com `prefers-color-scheme` dentro do próprio arquivo.
