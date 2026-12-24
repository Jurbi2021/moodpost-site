# As regras de movimento do site

Aprovadas pelo Jurgen em 11/12/2026. Vale só para o site: as oito animações do app continuam valendo só no app. Escrita a partir dos quadros aprovados ("Site: o trailer, rodada 2", no canvas de telas do planejamento) e das referências de movimento que o Jurgen já usa nos vídeos do Moodpost (o catálogo e as curvas de `moodpost-promo/library/`, o `CATALOG.md` e o `curves.js`, e as regras de estilo da skill `saas-animation`).

## O princípio

O movimento conta o fluxo do Moodpost: a conexão sendo puxada, a câmera mergulhando, a peça chegando ao post. Tudo o que se mexe tem um motivo que dá para dizer em uma frase. O produto é o protagonista do movimento; o Moody age dentro dele e nunca enfeita. Se um movimento não ajuda a entender ou a querer, ele sai.

Três testes antes de qualquer animação entrar:

1. **Tem motivo?** O que ela mostra que, parada, a tela não mostraria.
2. **É do Moodpost?** Conexões, nodes, portas, a grade de pontos e o Moody. Efeito genérico de site (partícula, brilho, texto pulando) não é.
3. **Some com o movimento reduzido?** Se a página perde informação sem ela, o movimento está carregando o que o texto deveria dizer.

## As curvas

As mesmas curvas dos vídeos do Moodpost, para o site e os vídeos parecerem a mesma marca. Os valores são do `moodpost-promo/library/curves.js` (11/12/2026) e entram no código como `cubic-bezier`.

| Nome | `cubic-bezier` | No site |
| --- | --- | --- |
| Pico suave | `0.695, 0, 0.29, 1` | A câmera viajando de uma parada para a outra |
| Pico | `0.825, 0, 0.15, 1` | O mergulho no node, quando ele cresce até virar a seção |
| Freio longo | `0.35, 0, 0, 1` | Tudo o que entra e assenta: cards, listas, títulos, o post ganhando corpo |
| Geo All Day | `0.37, 0, 0.33, 0.98` | O Moody mudando de pose e se deslocando |
| Suave | `0.4, 0, 0.2, 1` | Hover e estados pequenos |
| Estalo | `0.16, 1, 0.3, 1` | Uma troca de estado que precisa ser notada: o canal que fica verde, o contador que passa do limite, o veredito que aparece nos números ("Diferença consistente", "Ainda não dá para afirmar") |
| Freia e deriva | várias chaves | A chegada numa seção: chega rápido e deriva devagar até parar |
| Linear | `0.333, 0.333, 0.667, 0.667` | Só a deriva lenta do fundo |

O "Passa e volta" (o que passa do ponto e volta) fica de fora em tudo, menos na comemoração do Moody no "Publicado", e mesmo ali bem pequeno: `cubic-bezier(0.34, 1.3, 0.64, 1)`, que passa cerca de 3% do trajeto e volta (passo 4, 11/12/2026). Junto com a troca de pose, ele dá um pulinho de 16 px com a mesma curva e desce de volta, uma vez só (aprovado pelo Jurgen no passo 6, 12/12/2026).

## Os movimentos permitidos

Esta é a lista inteira. Um movimento novo entra aqui antes de entrar no código.

### 1. A câmera do passeio

- A rolagem move a câmera, e a câmera acompanha a rolagem: rolou para trás, a câmera volta. **A velocidade da rolagem nunca é alterada** e nada trava a página (sem "scrolljacking"); cada seção fica presa na tela enquanto o conteúdo dela acontece e solta quando acaba.
- A direção do movimento nunca dá meia-volta no meio de uma passagem: nada de aproximar e afastar do mesmo node na mesma rolagem.
- Entre uma parada e outra, a viagem é curta (cerca de uma altura de tela de rolagem); o tempo fica dentro das seções.
- A rolagem é suavizada levemente (a câmera alcança a rolagem em cerca de meio segundo), para não tremer no trackpad nem no mouse de rodinha.

### 2. O mergulho e a cor que passa

- O node da parada cresce até ocupar a tela (Pico). Antes de o conteúdo da seção aparecer, o node se enche da cor de fundo da seção seguinte, e só então o conteúdo assenta, saindo de 93% para 100% do tamanho (Freio longo). É a passagem do Vellum feita com o node do Moodpost.
- O node cresce direto, sem encolher antes (a antecipação de 8% saiu em 14/12/2026, porque parecia um tranco; o começo lento do Pico já prepara o mergulho).

### 3. As conexões

- Uma conexão nasce desenhada da porta de saída para a frente, pelo comprimento da linha (Freio longo), nunca aparecendo de uma vez.
- As conexões de verdade usam a cor do tipo do node; a linha do passeio, que o Moody puxa, usa sempre o `accent`.
- Linhas não piscam, não brilham e não correm pontinhos por dentro.

### 4. O conteúdo das seções

- Cards, listas e títulos entram com Freio longo, de 500 a 700 ms, subindo de 12 a 16 px e saindo da transparência, em sequência de 60 a 90 ms entre um e outro.
- Os títulos entram linha a linha, nunca letra a letra. Nada de texto que quica, gira, pisca ou cresce do nada.
- Nos nodes de IA, o "Gerar" acende (Estalo) e vira "Parar", e o espaço do resultado mostra "Gerando · 0:02", com o contador avançando de segundo em segundo, sem ícone girando, sem brilho e sem barra, como no app (`AINode.md`, 14/12/2026). Depois o texto é escrito, e a imagem aparece de uma vez (Estalo).
- Os brinquedos (o texto sendo escrito, os contadores, o recorte) andam no ritmo de quem lê: o texto digita a cerca de 30 caracteres por segundo, e o contador acompanha o texto. Um texto longo pode começar com a primeira parte já escrita, para a digitação não passar de uns 10 segundos (no Texto, a primeira frase já aparece escrita, o item 1 da lista digita até os 190 caracteres e o item 2 vai até o fim; 14/12/2026).

### 5. O Moody

- O Moody age e não fala: puxa, aponta, carrega, comemora. Nenhum balão.
- Trocar de pose é o desenho dos braços indo de uma curva para a outra, com o mesmo número de pontos, como no app (`marca/Moody.md`), em 400 a 600 ms (Geo All Day). Ele se desloca pelo mesmo caminho da conexão que está puxando e, enquanto segura a ponta dela, anda com a curva da linha (Freio longo), para a mão não descolar; o Geo All Day fica para as trocas de pose.
- A expressão muda só por um motivo da cena (achou algo, terminou, comemorou). Parado, ele pisca de vez em quando, como no app.
- Os olhos seguem o cursor, com atraso de cerca de 300 ms e deslocamento pequeno (os olhos não saem da cabeça). Eles não deslizam atrás do cursor: esperam o atraso e chegam ao ponto novo num pulo curto, de 100 a 150 ms (Suave), como um olho de verdade, para não se ver o olho andando de pixel em pixel (passo 5, 11/12/2026). Na abertura, o olhar é todo do cursor; nas outras seções, o olhar da pose (para o que ele está fazendo) vem primeiro, e o cursor soma só metade da força.
- Em cada seção ele faz uma coisa do produto que dá para dizer numa frase: puxa a conexão (abertura), apresenta o pedido da IA com o Aceitar (o que vem de fora), puxa o recorte (Mídia), aponta os limites que estouram (Texto), liga o Texto ao Post (Post) e comemora os canais publicados (Publicado). Se não houver o que fazer, ele não está na tela.
- Quando ele se desloca dentro de uma seção (como na abertura, puxando a conexão), ele anda, e não flutua: os braços de baixo alternam como pernas, com um sobe e desce pequeno do corpo, e cada passo é amarrado à distância percorrida, para os pés não escorregarem. O braço que segura algo fica firme. Parado, ele não anda (pedido do Jurgen em 13/12/2026). O canvas é visto de cima, como um mapa, sem chão: os passos valem em qualquer direção, na abertura, na Mídia (subindo com o canto do recorte) e no Post (levando a ponta do Texto até a porta). Ficam de fora a troca de pose parado (Texto) e o pulinho do Publicado (decidido pelo Jurgen em 13/12/2026).
- A conexão que ele segura é parte da ação dele: ela sai junto com ele nas passagens, na mesma opacidade, e fica sempre presa à porta do node de onde sai, inclusive quando a pessoa volta à seção. A regra geral: linha na mão do Moody é dele; linha encaixada numa porta é do canvas, e sai com o resto do quadro (decidido pelo Jurgen em 13/12/2026).
- Na abertura, ele entrega a ponta da conexão para a pessoa ligar ao Post (pedido do Jurgen em 13/12/2026): a ponta na mão dele pulsa devagar, como um convite (um anel que cresce e some por opacity, a cada 1,6 s, saindo rápido e desacelerando, `cubic-bezier(0.25, 0.6, 0.4, 1)`; a curva Suave de antes parecia puxada, ajuste do Jurgen em 14/12/2026), enquanto ninguém a pegou. Ao pegar, o Moody solta a ponta e passa a olhar para ela. A linha segue o cursor ou o dedo, esticando; perto da porta do Post (cerca de 40 px), ela encaixa. Encaixada, o Post ganha corpo, o Moody dá dois passos para baixo, saindo de cima da linha, e fica contente ali, sem a comemoração, que é só do Publicado (13/12/2026). Solta fora da porta, a ponta volta para a mão dele, como uma mola, sem passar do ponto. Pelo teclado, a ponta é um botão ("Ligar a imagem ao post"), e Enter encaixa. Encaixar é opcional: rolar segue a viagem do mesmo jeito. Com movimento reduzido, a ponta não pulsa (fica só destacada), o encaixe acontece sem a linha esticar e o Moody já aparece lá embaixo, sem andar.
- Em "O que vem de fora", dois botões de verdade (pedido do Jurgen em 14/12/2026), ambos opcionais: o Enviar do plugin fica verde ("Enviado", Estalo), e então a linha pontilhada nasce do plugin pelo comprimento e a Imagem Linha Kids entra (Freio longo); o Aceitar do painel do Moody troca o bloco por "Aceito: 1 Post e 1 Texto no canvas.", com Desfazer, e o Moody solta o painel e faz o rosto Aceito do app (os braços para cima, por 2 segundos, Geo All Day, e volta), sem o pulinho, que é só do Publicado; o Recusar troca o bloco por "Recusado.". O Desfazer volta o bloco ao pedido. O Enviar chama o clique com o mesmo convite da ponta da abertura (o mesmo anel e a mesma curva); depois do Enviar, o convite passa para o Aceitar, um botão por vez. O convite para fora da tela, depois do clique e com movimento reduzido, em que o botão fica só destacado (pedido do Jurgen em 14/12/2026). A linha pontilhada do chat até o painel do Moody também nasce pelo comprimento, quando a seção entra.
- Nas passagens, ele não viaja: no começo da passagem, o Moody da seção sai por opacity (Suave, 150 a 200 ms), e o da seção seguinte entra junto com o conteúdo dela (Freio longo), já na pose da ação. Nenhum Moody na tela durante o mergulho ou a viagem (decidido pelo Jurgen no passo 6, 12/12/2026, no lugar do Moody guia).
- Em "Ou crie direto no canvas" (os nodes de IA) ele não está na tela: sai na passagem de "O que vem de fora" e volta na Mídia (aprovado pelo Jurgen em 14/12/2026).
- Ele aparece da abertura até o "Publicado" e sai de cena antes dos números, indo embora junto com a seção do Publicado, sem animação própria de saída. Não volta no fim. É a única exceção à saída das passagens: do Publicado para os números, ele não sai por opacity no começo, e sobe e some junto com o quadro do Publicado, na mesma opacidade (passo 7, 12/12/2026).

### 6. O mouse

O mouse sempre mexe em alguma coisa, sem nunca esconder conteúdo nem mudar o lugar de um botão.

- **A grade de pontos** acende num círculo de cerca de 170 px em volta do cursor e apaga devagar quando ele passa.
- **O contorno do post** ganha corpo e acende a porta quando o cursor chega perto (Suave), como uma conexão encontrando onde encaixar.
- **Os nodes do fundo** se deslocam de leve com o cursor (no máximo 12 px), em camadas, para dar profundidade.
- **O nome do fim** (revisto em 14/12/2026, a partir da referência do Jurgen): o nome "Moodpost", como a marca escreve, com cada letra uma conexão em curvas, na cor de um tipo de porta do app, e as portas nas pontas. Os pontos das letras perto do cursor (cerca de 155 px) são puxados até ele, no máximo uns 24 px, e as curvas esticam como elástico, sem soltar; quando o cursor sai, tudo volta ao lugar, como uma mola que freia sem passar do ponto. Só a letra mais perto do cursor mostra as alças (as tangentes e os losangos, com quadrados nos pontos do meio) e um selo com o nome do tipo, que aparecem e somem por opacity (Suave, 150 a 200 ms). Uma linha tracejada, na cor da letra, liga o cursor ao ponto mais perto, como uma conexão sendo puxada, e some quando ele encosta. Não há arrastar, clique, pulso nem barra de controles.
- **A grade no fim:** acende em volta do cursor como no resto do site e, só nesta seção, os pontos cedem de leve, no máximo uns 5 px, para longe do cursor, e os pontos perto da letra ativa acendem na cor dela. Fica só no fim porque é a única parte em que o próprio canvas é o brinquedo; se no navegador parecer de outro site, o deslocamento sai e o abraço da cor fica (decidido com o Jurgen em 14/12/2026).

### 7. O que se mexe sozinho

Quase nada. Com a página parada: o Moody pisca, e os nodes do fundo derivam muito devagar (poucos pixels em vários segundos, Linear). Nada mais anima sem a pessoa rolar, mover o mouse ou tocar.

A única exceção é a abertura: ao carregar a página, ela toca uma vez a entrada do quadro 1 (o node, a linha e o Moody), em até 1,5 s, e não repete. Com movimento reduzido, ela já aparece no estado final (decidido pelo Jurgen no passo 3, 11/12/2026).

## O que fica de fora

Partículas, confete, brilhos, reflexos de lente, sombras exageradas, desfoque animado, texto que quica ou estoura, rotação decorativa, fundo em movimento contínuo, vídeo de fundo, cursor personalizado, som. O desfoque dos nodes do fundo é fixo, para dar profundidade, e não anima.

## As durações

| Tipo | Duração |
| --- | --- |
| Hover e estados pequenos | 150 a 200 ms |
| Entradas de conteúdo | 500 a 700 ms |
| Pose do Moody | 400 a 600 ms |
| Troca de estado notável (Estalo) | 250 a 350 ms |
| Câmera | presa à rolagem, cerca de uma altura de tela por passagem |
| Volta do nome do fim | cerca de 900 ms |

## Movimento reduzido

Com `prefers-reduced-motion`, o site continua inteiro, só que parado:

- Sem câmera: as seções aparecem abertas, uma embaixo da outra, cada uma no estado final do quadro aprovado.
- O conteúdo aparece com um fade de até 150 ms, sem deslocamento.
- O Moody aparece na pose final de cada seção, sem trocar de pose, sem seguir o cursor e sem piscar, como no app (escolha do Jurgen no levantamento, 11/12/2026).
- A grade, o contorno do post e os nodes do fundo não reagem ao mouse; nada muda no hover dos nodes e cards (o hover da borda saiu em 14/12/2026, porque não existia nos outros nodes).
- O nome do fim fica montado e parado: sem puxar, sem alças, sem selo, sem a linha tracejada e sem a grade reagir.
- Os brinquedos mostram o estado final (o texto escrito e os contadores já passados do limite).

## No celular

O roteiro é o mesmo, com a câmera descendo na vertical. Os quadros estão em `design/telas/trailer-celular.dc.html` (treze telas em 390 × 844, desenhadas e aprovadas pelo Jurgen em 15/12/2026). As regras:

- Sem hover, o que era do mouse passa para a rolagem e o toque: os olhos do Moody acompanham a direção da rolagem, o contorno do post acende quando a linha chega perto dele na rolagem, e o nome do fim se molda com o dedo e volta quando ele sai, sem prender a rolagem da página (nada de `touch-action: none` na seção).
- A grade que acende e o deslocamento dos nodes do fundo ficam desligados.
- Menos nodes no fundo, e nenhum desfocado se o aparelho sofrer (desfoque pesa).
- O palco de cada seção cobre a tela inteira também quando as barras do navegador se escondem (revisto em 23/12/2026: com o palco em `100svh`, sobrava uma faixa preta embaixo em todas as seções). O palco tem `100lvh`, o conteúdo continua calculado e centrado em `100svh`, e a sobra de baixo é só fundo, grade e a cor do mergulho. Nada usa `dvh`, para o quadro não pular quando as barras entram e saem.
- O mapa do passeio vira uma barra fina embaixo, com os três passos (Mídia, Texto e Post). A barra só aparece na Mídia, no Texto e no Post (telas 6 a 8); no Publicado e nos Números ela não está (15/12/2026). Tocar nela abre o mapa como uma lista, por cima da seção, com o item atual marcado; tocar num item leva a ele, e Fechar volta. A lista abre e fecha por opacity (Suave).
- Cada seção tem o texto em cima e o canvas embaixo. As linhas continuam presas às portas, como no app, e os nodes que não cabem entram pela borda esquerda.
- Na abertura, a rolagem leva o Moody e a ponta até a porta do Post, e a conexão se encaixa ali sozinha (revisto em 23/12/2026, depois do uso no Samsung: antes ele parava perto da porta, o encaixe dependia de tocar no anel, e ele sumia sem ligar). O caminho é medido na porta do Post e preso à rolagem, para o encaixe acontecer também quando a pessoa rola rápido, por volta de 60% da permanência. Perto da porta, o contorno acende e o anel pulsa, e tocar no anel encaixa antes. Encaixada, o Post ganha corpo, o Moody solta a ponta e sai para cima e para a direita, contente, sem cobrir o nome do Post. Voltar a rolagem não desfaz o encaixe.
- Na Mídia e no Texto, a lista lateral vira uma lista embaixo do canvas, com o item ativo aberto e o corpo pela mesma exceção de altura do desktop. A rolagem avança item a item, e tocar num item leva a ele.
- "O que vem de fora" tem dois momentos, na ordem do convite do desktop: primeiro a arte e o plugin, com o Enviar pulsando; depois, ao rolar, a conversa com a sua IA e o painel do Moody, com o Aceitar pulsando. O texto da seção fica parado em cima, e só o canvas troca, pela passagem de opacity do desktop.
- No Post, as prévias das redes saem no celular: ficam a Imagem e o Texto ligados ao post, com espaço em volta (pedido do Jurgen, 15/12/2026).
- Nos números, os cards ficam em coluna, o Trocar fica sempre à vista, e a lista do Trocar abre por cima do card, desde o topo.
- No fim, o nome fica numa linha só, menor, com as alças e o selo proporcionais ao tamanho; a grade não reage.

### A largura e o modo (aprovado em 15/12/2026)

- São dois layouts, o do desktop e o do celular; não há layout de tablet (decisão do Jurgen). O celular vale em tudo abaixo de 1200 px, com o quadro de 390 × 844 limitado a 480 px de largura e centrado (a sobra dos lados é a grade de pontos parada). Acima de 1200 px vale o quadro do desktop.
- Celular deitado (mais largo que alto, com menos de 600 px de altura) e movimento reduzido ficam no modo aberto: as seções uma embaixo da outra, cada uma com o quadro do celular já no estado final. Em pé, nunca cai no modo aberto por falta de altura (as barras do navegador comem altura).
- A conta está em `src/scripts/modo.ts` (e repetida no script inline do `<head>`, `Base.astro`). Se a janela muda de modo, a página recarrega.
- Sem JavaScript, o quadro da abertura mostra a linha parada na mão do Moody (tela 1), sem o anel.
- "O que vem de fora" no celular: o texto fica parado em cima, e dois grupos (`data-m`) dividem o canvas. A rolagem, por uma janela da pista entre o assentar e a saída, tira o primeiro (a arte e o plugin) por opacity e põe o segundo (a conversa, o painel do Moody e o Moody), com a linha do chat nascendo pelo comprimento. O convite ao clique acompanha o momento: o Enviar no primeiro, o Aceitar no segundo. Sem a câmera (movimento reduzido, sem JavaScript, celular deitado) os dois momentos ficam empilhados, um embaixo do outro. O chat tem uma frase mais curta no celular (a do desenho).
- O Criar no celular: a ideia à esquerda e os dois nodes de IA empilhados à direita, a 76% do tamanho, com ligações de alças curtas (14 px).
- A Mídia e o Texto no celular (telas 6 e 7): a ilustração em cima (a foto de 168 × 299 com o 4:5 de 168 × 210, ou o cartão do Texto de 300 de largura) e a lista embaixo, com o item ativo aberto. O recorte fecha no centro até o 4:5, 44 px por cima e 45 por baixo (no desktop, 79 de cada lado), como um recorte simétrico; ver "A arte da Linha Kids". O texto do cartão fica em seis linhas, com reticências, para o cartão não crescer enquanto é digitado. O Texto #3 chega por cima do texto do cartão, sem cobrir as linhas dos contadores (escolha de composição, sem quadro no desenho). O node que espia na borda da Mídia fica sem desfoque.
- O Post no celular (tela 8): a Imagem e o Texto à esquerda, o node do Post à direita, as duas linhas chegando curtas à porta e sem as prévias das redes. O Moody leva a ponta do Texto pela linha até a porta, como no desktop; depois do encaixe e do Agendado ele solta a ponta e anda até o canto de baixo à direita, onde está no desenho (15/12/2026), com o mesmo andar (Geo All Day) do resto do site, e termina contente. Com movimento reduzido e sem JavaScript ele já está no canto.
- O Publicado no celular (tela 9): o post em cima, o Moody comemorando ao lado e o calendário com três dias (qua, qui e sex), com o post de quinta.
- Os Números no celular (tela 10): os quatro cards em coluna (o objetivo, as duas perguntas e o Explorar, sem a linha dos canais e a legenda). O Trocar fica sempre à vista, e a lista abre por cima do card, desde o topo.
- O Fim no celular (telas 11 e 12): o mesmo desenho do nome, a 29,74% do tamanho e numa linha só, com traço de 3 px e portas de 4,5 px. O dedo puxa os pontos perto dele, a letra mais perto mostra as alças e o selo com o nome do tipo, e a linha tracejada liga o dedo ao ponto mais perto; a grade não reage, e os ouvintes de toque são passivos, então a página continua rolando. O fecho fica embaixo, alinhado à esquerda.
- Os nodes de IA do Criar ficam a 76% do tamanho com a unidade local `--uc` (e não com `transform`), para o mergulho do Criar medir o tamanho verdadeiro.
- Os nodes e as linhas de cada seção do celular são medidos na tela como no desktop (`conexoes.ts`); cada composição tem o seu conjunto de linhas (`linhas-largo` e `linhas-cel`), e o que não vale é tirado no carregamento.

## A lista lateral (Mídia e Texto)

- Funciona como a do Vellum (pedido do Jurgen em 14/12/2026): três itens, e só o ativo fica aceso, com o corpo aberto; os outros ficam só com o título, apagados. A rolagem dentro da pista avança item a item, e cada item muda a ilustração para o estado dele (quadros 4a a 4c e 5a a 5c). Clicar num item leva a rolagem até ele. O fundo não muda: a cor continua sendo o sinal de troca de seção.
- A troca de item: o corpo que sai fecha e o que entra abre por opacity e altura com Freio longo, 400 a 500 ms; o título muda de cor com Suave. É a única animação de altura do site, porque o texto empurra os títulos de baixo (exceção registrada em 14/12/2026).
- Sem JavaScript e com movimento reduzido: os três corpos abertos, e a ilustração no último estado.

## O Post (quadro 6)

- A sequência (14/12/2026): o node do Post entra primeiro, como Rascunho (pílula Rascunho, pontos neutros, sem a linha de legenda), com a entrada alinhada ao cabeçalho, como no app; a porta só existe junto com o node. Depois, a conexão da imagem se desenha da porta do Linha Kids até a entrada do Post, pelo comprimento, com Freio longo; o Moody entra e leva a ponta da conexão do Texto até a entrada (andando, a linha nascendo junto com a mão). No encaixe, a pílula vira Agendado (Estalo), os pontos ficam na cor do agendado e aparece "Agendado para 17 dez · 10:00"; então as prévias entram em escada. Revisto em 15/12/2026: no app só o Instagram e o Facebook têm prévia (`preview` no `channels.ts`), então fica uma prévia só, a do Instagram, maior, entrando pelo mesmo caminho; as do Threads e do LinkedIn saem.
- Todas as conexões saem e chegam no centro das portas, medidas na tela.

## A arte da Linha Kids (15/12/2026)

- Uma arte só percorre o passeio: `design/telas/arte/linha-kids-9x16.jpg` (9:16, feita pelo Jurgen com IA, marca inventada, sem pessoa real). Revisto em 15/12/2026, depois do teste do Jurgen: a arte aparece pela primeira vez como o resultado da Imagem IA do "Crie direto" (gerada com o Gemini, o mesmo provedor do app), e daí segue pela foto da Mídia, pela Imagem do Post e pela prévia do Instagram. Antes disso, na abertura (a Imagem #1) e no "O que vem de fora" (o frame do Figma e a Imagem que chega depois do Enviar), volta o desenho de antes. Na Imagem IA, a arte entra por cover em center 22%, para mostrar o título e os rostos.
- O título, o selo, o botão e a nota do frete ficam dentro da faixa central 4:5 (de 15% a 85% da altura): o recorte da Mídia fecha no centro e não perde nada, e é por isso que a rede fica pronta. Nos nodes, a arte aparece por `cover`, no centro.
- Arquivo leve: AVIF ou WebP no tamanho em que aparece (no máximo 2× a largura da tela), carregado quando a seção chega perto. O original fica só no repositório de desenho.
- Como está feito (15/12/2026): o componente `src/components/ArteLinhaKids.astro` usa `<Picture>` do `astro:assets`, que lê o JPG direto de `design/telas/arte/` no build e gera AVIF e WebP em 320 e 640 px de largura (AVIF de 17 e 45 KB, WebP de 33 e 88 KB; o original de 689 KB não vai para o `dist`). O navegador escolhe pelo `sizes` de cada peça. Todas são `loading="lazy"`: o navegador as busca quando a seção chega perto (a abertura e o "O que vem de fora" não usam a arte; a prévia do celular, oculta, nem é baixada). `object-position`: `center 22%` na Imagem IA do Crie direto (o título e os rostos), `center` nas peças altas (a foto da Mídia e a prévia) e `center 52%` na Imagem do Post. Na Imagem IA a arte nasce no "Gerando": ela aparece por opacity (Estalo) quando o resultado chega.
- O recorte da Mídia fecha pelo centro: a moldura escala de 9:16 a 4:5 pelo meio, uma sombra desce do topo e outra sobe da base (79 px cada no desktop, 44 e 45 no celular), e o Moody sobe com o canto de baixo (79 px; 45 no celular).

## O aviso de cookies (15/12/2026)

- O Google Analytics só carrega depois do Aceitar. Sem escolha, ou com o Recusar, nada do Google é baixado: nem script, nem cookie. A escolha fica guardada no navegador, e o aviso não volta.
- O aviso é uma faixa embaixo, no centro (720 px no desktop; no celular, a largura da tela menos 12 px de cada lado, em coluna), que não cobre a abertura. No celular, nas seções com a barra do mapa, ele fica logo acima dela. Aceitar e Recusar têm o mesmo peso. O texto (do Jurgen, 15/12/2026): "Usamos cookies do Google Analytics para saber quantas pessoas visitam o site e de onde vêm. Eles só carregam se você aceitar.", com o link "Política de privacidade".
- Entra por opacity (Suave) depois que a abertura assenta, e sai do mesmo jeito na escolha. Com movimento reduzido, aparece e some na hora. Sem JavaScript, o aviso não aparece, porque sem JavaScript o Google Analytics também não carrega.
- O fecho do fim ganha o link "Privacidade e cookies", que abre o aviso de novo. Recusar depois de aceitar para o Google Analytics e apaga os cookies dele.
- Quadros em `design/telas/cookies.dc.html`.
- **Como está feito (15/12/2026):** o ID da propriedade fica em `.env.production` (`PUBLIC_GA_ID`, commitado: o ID de um GA4 não é segredo e aparece no HTML). Sem ele o aviso, o link do fim e o script do Google não entram na página. A escolha fica no `localStorage` (`moodpost-cookies`). O Aceitar é o único ponto que baixa o `gtag.js` (`src/scripts/cookies.ts`); o Recusar liga `ga-disable-<ID>` e apaga `_ga` e `_ga_<ID>` em todos os domínios possíveis. O aviso espera a abertura assentar.
- **Tráfego de teste:** fora de `moodpost.com.br` e `www.moodpost.com.br` (workers.dev, localhost, preview) o `config` vai com `debug_mode: true`, e esses acessos caem no filtro de tráfego de desenvolvedor do GA4. O filtro é ativado pelo Jurgen na propriedade.
- **O evento `secao_vista`** (`secao_id`: abertura, de-fora, criar, midia, texto, post, publicado, numeros, fim) sai na primeira vez que cada seção assenta, só para quem aceitou. Quem aceita no meio da página recebe a seção que está na tela, e nenhuma das que viu antes de aceitar. Um salto do mapa só conta a seção de chegada. Sem câmera (movimento reduzido), conta ao cruzar a faixa do meio da tela.
- A página `/privacidade` lê o texto de `docs/privacidade.md` no build (a nota do rascunho, antes do primeiro `---`, não vai para a página).

## O blog (23/12/2026)

As páginas do blog não usam a câmera nem o GSAP do trailer. A lista delas é fechada, com as curvas deste arquivo:

1. **O nome se liga.** Na página inicial, a conexão entre os dois nodes de "Entre nós" se desenha uma vez ao abrir, em 900 ms no total, contando a espera (Freio longo).
2. **O mergulho na capa.** Da lista para o artigo, a capa cresce até virar a faixa (Pico, 500 ms), e o resto da lista some. No meio do caminho a capa vira a cor da categoria, como o node no trailer, e o desenho ou a imagem da faixa aparece depois: trocar uma imagem direto pela outra mostraria o desenho dobrado. Vale em todo card com capa (a lista, as categorias, o "Continue lendo" e a página de erro). Voltar abre direto. Onde o navegador não faz a passagem entre páginas, o artigo abre direto.
3. **O índice avança com a leitura.** A linha acompanha a rolagem, sem atraso, e cada seção acende quando chega. No celular, é a linha do topo, que só existe nos artigos com três seções ou mais, como o índice.
4. **O artigo responde ao cursor.** As peças da capa se afastam no máximo 12 px (Freio longo, 500 ms) e voltam. Nos cards e nas linhas, a borda acende e o título ganha o sublinhado (Suave, 180 ms), as portas crescem (Freio longo, 300 ms), a conexão corre até o card vizinho (Freio longo, 350 ms, 80 ms depois) e a seta avança 3 px.
5. **A nota chega ligada.** Quando entra na tela, a linha sai do parágrafo, e a nota aparece quando ela encaixa. Uma vez só, até 700 ms ao todo.
6. **A categoria mostra o assunto.** Com o cursor, o desenho sai de trás da etiqueta: cada peça sobe 26 px e cresce de 70% para 100%, saindo da transparência, em 500 ms (Freio longo), uma depois da outra, com 45 a 60 ms entre elas. As linhas se desenham pelo comprimento. O leque de Formatos abre a partir do centro, e o plugue e a tomada vêm um de cada lado e se encontram. O último pedaço começa até 460 ms depois do primeiro (a lâmpada de Ideias de post tinha um pedaço em 480 ms no desenho, e o build o limita a 460). Ao sair, tudo volta junto em 180 ms (Suave). Nada anima ao abrir a página.

O texto do artigo nunca anima. Com movimento reduzido, tudo aparece parado e no lugar: o nome ligado, as notas visíveis, a capa sem reagir, o desenho da categoria aparecendo e sumindo de uma vez e a passagem direta. O índice continua marcando a seção, sem transição.

Nada fica escondido se o script falhar: o nome ligado, a nota e o índice são visíveis por padrão, e a animação só esconde o começo quando vai mesmo rodar.

## Recarregar e voltar (15/12/2026)

- Com a câmera, o navegador não restaura a rolagem (`scrollRestoration` manual): ela chegaria antes de as pistas estarem medidas. Ao sair, a página guarda a seção em que a pessoa estava; ao recarregar ou voltar no histórico, a câmera leva ao começo dessa seção, já assentada e com o brinquedo pronto, como no girar do celular. Visita nova começa no topo, ou na seção do `#hash` da URL (um link compartilhado). A conta está em `src/scripts/restauro.ts`. Sem câmera (movimento reduzido), vale a restauração nativa.

## O mapa do passeio

- Clicar num item do mapa leva ao começo da seção, e não ao estado final: se o brinquedo dela ainda não tocou, ele toca, como para quem chega rolando. Se já tocou, a seção aparece pronta (14/12/2026).

## Os números (quadro 8)

- O Trocar da pergunta (14/12/2026), como no app: aparece com o mouse ou o foco num card de pergunta; clicar abre a lista "Trocar a pergunta" por opacity (Suave, 150 a 200 ms), e Usar troca a pergunta e a resposta do card, que entram com Estalo. A lista fecha com Esc ou clique fora, e o foco volta ao Trocar. Opcional: quem só rola não vê nada mudar. Com movimento reduzido, as trocas acontecem na hora.
- As barras do Explorar entram prontas, como os números; fazê-las crescer não está na lista.

## O teclado

- O espaço, as setas e as teclas de página rolam a página como em qualquer site, e a câmera acompanha a rolagem. Nenhuma tecla pula de seção.
- O Tab percorre o mapa do passeio e os elementos de cada seção, com o foco sempre visível.

## O desempenho

- Anima só `transform` e `opacity`. Nada de animar largura, altura, posição por `top`/`left` ou sombra.
- Outra exceção, nas conexões: elas nascem desenhadas pelo comprimento com `stroke-dashoffset`, que não é `transform`, mas custa pouco por ser uma linha só e é o único jeito de seguir uma curva que sobe e desce (decidido pelo Jurgen no passo 3, 11/12/2026).
- Uma exceção, só no nome do fim: ele é desenhado num Canvas 2D, para as conexões esticarem como elástico, com a grade da seção no mesmo desenho. As cores vêm dos tokens dos tipos de porta, e o selo usa a Archivo, como o resto do site. O nome também está escrito em HTML, para leitura e busca, e o desenho fica escondido do leitor de tela. O laço do desenho só roda enquanto há nó em movimento e para fora da tela (escolha do Jurgen no levantamento, 11/12/2026).
- `will-change` só no que está animando naquele momento.
- O que segue o cursor usa uma única animação reaproveitada, e não uma nova a cada movimento do mouse.
- O que está fora da tela fica pausado.
- A meta é 60 quadros por segundo num celular intermediário; o que não chegar lá é simplificado, e não mantido.
### O texto no celular (teste no Samsung, 15/12/2026)

- Nenhum texto do celular fica abaixo de 12 px (`src/scripts/texto-minimo.ts`; os tamanhos do desenho que eram menores, como 11,5 e 10,5, passam a 12, e abaixo de 390 px de largura o `--u` não rebaixa o texto). O texto do app fica inteiro: o cartão das redes da Mídia tem o título curto do desenho ("Imagem #1 nas redes"), o estado do Instagram ("Fora da proporção") vai para uma segunda linha em vez de ser cortado, e as linhas dos cartões crescem com o texto (alturas em `em`).
- O texto manda na altura do node (revisto em 23/12/2026): com o mínimo de 12 px, numa tela baixa o texto ocupa mais linhas do que no desenho, e o node cresce com ele. Nenhum texto passa por cima do rodapé, de uma divisória ou de outro texto, e o Moody não cobre texto quando a cena termina. A tela de referência para conferir é 360 × 645, o Samsung do Jürgen com as barras à vista, além de 360 × 735, sem elas, e de 390 × 844.
- As bolinhas de estado não encolhem (`flex: none`): com o texto apertado a do Instagram sumia, e ficavam só a verde do Threads e do LinkedIn.
- Conferido com o texto ampliado em 130% (os tamanhos de fonte multiplicados), em 360 e 390 px: nenhum texto cortado dentro dos cartões nas telas finais; o que ainda aperta com o texto bem grande em 360 px é a linha do Instagram na Mídia, em que o "Fora da proporção" quebra em duas linhas.

### No celular (medido em 15/12/2026, parte 6)

- **Sem desfoque:** no celular nenhum elemento tem `filter` (conferido pelo estilo calculado em todos os elementos da página). Os nodes do fundo da abertura são dois e a Mídia deixa o node que espia sem desfoque.
- **O que foi medido:** Chrome (Chromium, via Playwright) emulando 390 × 844 com toque, CPU 4× e 8× mais lenta (`Emulation.setCPUThrottlingRate`), rolando a página inteira a 900 px/s, com a versão de produção (`npm run build` e `astro preview`). Em todas as nove seções o intervalo entre quadros ficou em 16,7 ms (p50 e p95), sem nenhum quadro acima de 20 ms e sem tarefa longa (mais de 50 ms). O custo da thread principal (layout, pintura e JavaScript) fica em cerca de 2 ms por quadro com a CPU 4× mais lenta. O maior custo é a rasterização, que aparece no Criar (a digitação e o "Gerando"), na Mídia e no "O que vem de fora".
- **O que isto não prova:** a medição roda num Mac, com rasterização em software e sem GPU de celular, e a throttling só desacelera a thread principal. O número que vale é o do Samsung (Samsung Internet) do Jurgen. O contador de quadros (`?fps=1`) foi tirado antes de o site ir ao ar (15/12/2026).
- **Se o aparelho não chegar a 60 quadros**, o que se simplifica primeiro: o mergulho do node (vira uma passagem de cor por opacity), depois a digitação do Criar e do Texto.
- As ferramentas estão decididas em `docs/levantamento.md`: GSAP e ScrollTrigger, com a versão fixada, e a rolagem nativa sempre (nada de Lenis, ScrollSmoother ou `normalizeScroll`).
