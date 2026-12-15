# O levantamento técnico do site

Passo 3 do `CLAUDE.md`, feito em 11/12/2026. É uma proposta para o Jurgen escolher: nada aqui foi instalado, contratado ou criado. Licenças, tamanhos e versões foram conferidos na fonte em 11/12/2026 (npm, as páginas oficiais e o repositório de cada projeto). O que não deu para conferir está marcado como **não verificado**. Os tamanhos são em KB com gzip, medidos nos arquivos minificados da versão citada.

Lido antes: `docs/ideias.md`, `docs/movimento.md`, `design/telas/` (os dez quadros), `marca/` e as skills de GSAP do `moodpost-promo` (como referência; nenhum código foi copiado de lá).

## O resumo

| Pergunta | Recomendação | Alternativa que perde |
| --- | --- | --- |
| Base | Astro 7, saída estática, sem React nem outro framework de interface; a animação é TypeScript puro em `<script>` | Vite puro (mais simples, mas sem blog, páginas e Markdown prontos) |
| Câmera | GSAP + ScrollTrigger, com `position: sticky` no lugar do pin e `scrub: 0.5` como a suavização | Motion (MIT, menor, mas sem o controle de uma linha do tempo longa) |
| Suavização da rolagem | Nenhuma biblioteca. O `scrub` numérico já faz a câmera alcançar a rolagem em meio segundo | Lenis (troca a rolagem nativa, o que as regras proíbem) |
| O mundo | DOM e SVG, só com `transform` e `opacity` | Canvas e WebGL (perdem o texto como HTML e custam mais) |
| O Moody | Interpolação própria dos braços (cerca de 30 linhas), sem biblioteca | Rive, Lottie, MorphSVG (pesados ou desnecessários) |
| O nome do fim | Canvas 2D com mola própria (uns 60 nós), com o nome também em HTML | SVG (aceitável no computador, arriscado no celular) |
| Fontes | Archivo hospedada no próprio site | Google Fonts (cada visitante fala com o Google) |
| Publicação | Cloudflare Workers com arquivos estáticos (o que a Cloudflare indica hoje para projeto novo) ou Pages, a escolher | Qualquer outra hospedagem (o domínio e o DNS já estão na Cloudflare) |

Peso de JavaScript da recomendação: cerca de 46 KB gzip (GSAP 28,4 + ScrollTrigger 18,0), mais o código próprio (Moody, mola, brinquedos), que deve ficar abaixo de 15 KB. O HTML e o CSS de cada seção chegam prontos, sem depender de nada disso.

## 1. A base

O que o site precisa: HTML de verdade em cada seção, JavaScript só onde há movimento, uma página extra (o catálogo, mais tarde) e talvez um blog com Markdown.

| | Astro 7 (estático) | Vite puro (HTML, CSS e TS) |
| --- | --- | --- |
| Prós | Componentes que viram HTML sem JavaScript no navegador. Cada seção é um componente. Markdown e coleções para o blog e o catálogo. `<script>` de cada componente é empacotado e carregado depois do HTML. | Nada além do necessário: um `index.html` e módulos. Menos ferramenta para manter. |
| Contras | Mais uma camada (Node, o ciclo de versões do Astro). Para uma página só, o ganho é menor. | Sem rotas, sem Markdown, sem componentes: o HTML das dez seções vira um arquivo grande ou exige um gerador próprio. O blog e o catálogo viram trabalho extra depois. |
| Licença | MIT (npm) | MIT (npm) |

**Recomendação: Astro, sem framework de interface.** As "ilhas" do brainstorm aqui são só módulos TypeScript em `<script>`, sem React. O custo de JavaScript fora da viagem é zero. Não usar o `<ClientRouter>` (transições entre páginas): cada página carrega inteira, o que evita estado de rolagem e animação sobrando entre páginas. Se o Jurgen preferir o mínimo, o Vite puro funciona para o trailer; a troca para Astro depois é de uma tarde.

Descartados em uma linha: Eleventy (MIT, bom, mas sem a mesma facilidade de componentes e `<script>` empacotado); Next.js e Nuxt (carregam um runtime de framework inteiro; o Vellum usa Next e o n8n usa Nuxt, segundo o HTML de cada um hoje, e é o que o Moodpost não quer fora das animações).

## 2. A câmera presa à rolagem

Regra de `docs/movimento.md` que decide tudo: a velocidade da rolagem nunca muda e nada trava a página. Isso elimina qualquer coisa que substitua a rolagem nativa.

| | GSAP + ScrollTrigger | Motion (`scroll()`) | CSS nativo (`animation-timeline`) |
| --- | --- | --- | --- |
| O que faz bem | Linha do tempo longa e cenas encadeadas, `scrub` com atraso, pontos de início e fim por seção, `matchMedia` para movimento reduzido e celular, `CustomEase` para as curvas | `scroll()` e `animate()` leves; usa a rolagem nativa do navegador quando existe | Roda fora da thread principal, zero JavaScript |
| Peso | 28,4 (núcleo) + 18,0 (ScrollTrigger) = 46,4 KB | `animate` mini 3,3 KB, versão híbrida 23 KB, `scroll()` mais 2,5 KB, segundo a documentação (não medi) | 0 |
| Navegadores | Todos, inclusive iOS antigo | Todos (usa JavaScript onde falta o nativo) | Safari e iOS só a partir da versão 26 (caniuse, conferido pela busca de hoje; iOS 18.7 e anteriores não têm). Firefox: não por padrão (web-features, não verificado na fonte) |
| Licença | "Standard No Charge" da Webflow (texto lido hoje em gsap.com/standard-license): grátis, incluindo os plugins, para uso comercial desde que o usuário final não pague para usar o produto; proíbe usar em ferramenta que construa animação visual sem código concorrente da Webflow; a Webflow pode revogar e mudar os termos, mas quem fixa a versão continua com os termos de antes. **Não é código aberto.** | MIT | Padrão da web |
| Contra | Licença própria; o maior peso dos três | Menos controle para uma viagem de dez cenas com tempos amarrados; sem pin pronto | Precisa de uma segunda implementação em JavaScript para Firefox e iOS antigos, e não anima o `d` do Moody nem a mola do fim: dois sistemas em vez de um |

**Recomendação: GSAP + ScrollTrigger.** É o que o Jurgen já usa nas skills do `moodpost-promo`, é o que dá uma linha do tempo única para a viagem, e a licença hoje permite o uso do Moodpost (trailer sem cobrança de ninguém). O peso é o maior custo e cabe no orçamento (HTML fica legível antes de ele carregar).

Duas escolhas de método:

- **Sticky no lugar do pin.** Cada seção é um bloco alto com um filho `position: sticky; top: 0; height: 100svh`; o ScrollTrigger só lê o progresso (`scrub: 0.5`), sem criar o espaçador e o `position: fixed` do pin. É o ponto onde o Safari do iPhone costuma tremer. As skills do promo também avisam (`pinType`) que o pin treme em alguns casos. Os fóruns do GSAP têm vários relatos de tremor com pin no iOS, e nenhum conserto garantido (os relatos são de gente com a barra de endereço que encolhe: `ignoreMobileResize` ajuda um pouco). Meu plano: sticky, `ScrollTrigger.config({ ignoreMobileResize: true })` e `svh` (não `dvh`, cujo bug de rolagem segue aberto no WebKit, bug 266835). **Tem que ser testado num iPhone de verdade antes de seguir no passo da câmera.**
- **Suavização.** `scrub: 0.5` faz a câmera alcançar a rolagem em cerca de meio segundo, que é exatamente o pedido de `movimento.md`.

Descartados: **Lenis** (MIT, 6,2 KB; troca a rolagem por uma própria no computador, o que contraria a regra "a velocidade nunca é alterada"; no toque é desligado por padrão, então só serviria no mouse); **ScrollSmoother** e **`normalizeScroll`** do GSAP (também substituem a rolagem nativa, e o `normalizeScroll` tem relatos de rolagem ruim no iOS).

## 3. Como desenhar o mundo do passeio

| | DOM + SVG | Canvas 2D | WebGL |
| --- | --- | --- | --- |
| Texto | HTML de verdade, selecionável, buscável | Só desenhado: o texto teria que existir em HTML à parte | Idem |
| Desempenho | Bom com poucos elementos e só `transform`/`opacity` | Ótimo para muitos pontos | Ótimo, mas mais código e mais bateria |
| Acessibilidade e teclado | Nativa | Manual | Manual |
| Movimento reduzido | O HTML final já é a página | Precisa de um quadro final desenhado à parte | Idem |

**Recomendação: DOM e SVG para a viagem.** Cada node é um elemento HTML; as conexões são SVG; o Moody é SVG; só se anima `transform` e `opacity`.

Dois riscos reais, a medir cedo:

- **O zoom do mergulho.** Escalar um elemento grande com `transform` pode borrar o texto no Safari. O desenho já ajuda: só a moldura do node cresce (um retângulo de cor), e o conteúdo real da seção assenta depois, de 93% a 100%, como diz `movimento.md`. O texto nunca é ampliado de muito pequeno para grande.
- **O desfoque dos nodes do fundo.** `filter: blur` fixo, sem animar o desfoque, é copiado como imagem pela placa de vídeo, então o custo está na memória e no primeiro desenho, e não em cada quadro. Mesmo assim pesa no celular: a regra de `movimento.md` (sem desfoque no aparelho que sofrer, só menos opacidade) fica como plano B. Quantos nodes aguentam é medida de um aparelho de verdade, não suposição.

Descartados: WebGL e Three.js (MIT; o 3D total já foi recusado no brainstorm por pesar no celular; a inclinação leve em 3D cabe em `transform: perspective()`).

## 4. O Moody

O que `marca/Moody.md` define: poses com "o mesmo número de pontos em cada curva, para a troca animar de uma para outra", e o `d` dos braços muda por código a cada quadro porque o Safari lê a propriedade `d` do CSS sem aplicá-la.

**Recomendação: interpolação própria.** Cada braço é `M x y C x y x y x y`, com a mesma estrutura nas quatro poses. A troca é interpolar 8 números por braço entre duas poses (cerca de 30 linhas), dirigida por um progresso do GSAP (`gsap.to` sobre um objeto de 0 a 1, com a curva Geo All Day) e escrita com `setAttribute('d', ...)`. Sem biblioteca, sem peso, sem problema no Safari.

| Opção | Por que sim ou não |
| --- | --- |
| MorphSVG (GSAP, grátis hoje, 9,5 KB) | Resolve o caso em que os pontos são diferentes, que não é o nosso. Só entraria se uma pose nova quebrasse a regra dos pontos iguais. |
| Rive (MIT, 166 KB só o JavaScript, fora o arquivo de desenho) | Precisa do editor deles e de um arquivo `.riv`; desenha em canvas, não em SVG; muito para um rosto de quatro poses. |
| Lottie (MIT) | Anima por arquivo exportado, não por interpolação ao vivo; não segue o cursor nem reage ao que acontece. |
| Flubber (MIT, 18 KB) | O mesmo problema do MorphSVG, para algo que não precisamos. |

- **Olhos que seguem o cursor:** um único laço de `requestAnimationFrame` compartilhado com a grade de pontos e os nodes do fundo, com a posição do cursor suavizada (atraso de cerca de 300 ms, deslocamento pequeno). No celular, os olhos acompanham a direção da rolagem.
- **Piscar:** fica como no app, conferido em `marca/Moody.md`: os olhos encolhem na altura até 12% e voltam em 140 ms, a cada 4 a 7 segundos, num intervalo que varia; só a partir de 28 px de altura, nunca de olhos fechados e nunca com a aba escondida. Um ponto para o Jurgen: no app, com movimento reduzido o Moody **não pisca**; o `docs/movimento.md` do site diz "pisca, no máximo". Proponho seguir o do app (não piscar) por ser o mais seguro, a menos que ele prefira o contrário.
- A versão em código do Moody C2 existe no `moodpost-promo` (`src/moody/MoodyC2.tsx`, em React). Pretendo portar o desenho para um componente Astro, e **só leio o arquivo de lá se o Jurgen deixar**; o desenho de referência dos quadros já está em `design/telas/trailer.dc.html`.

## 5. O nome do fim feito de fluxos

O que tem de acontecer: os nodes perto do cursor se afastam, as conexões esticam como elástico sem soltar, e tudo volta em cerca de 900 ms, "como uma mola que freia sem passar do ponto". São uns 8 caracteres com poucos nodes cada: na ordem de 60 nodes e 70 conexões.

| | SVG (atributos atualizados por quadro) | Canvas 2D |
| --- | --- | --- |
| Desempenho | Bom no computador; no celular intermediário, 130 elementos mudando por quadro são arriscados | Folgado: uns 130 desenhos simples por quadro |
| Texto e acessibilidade | Cada node pode ser focado | Precisa de um HTML paralelo com o nome, e o desenho é decorativo (`aria-hidden`) |
| Movimento reduzido | O estado montado já é o SVG | Desenha um único quadro e para |
| Regra "só `transform` e `opacity`" | **Esticar uma conexão muda o `d` do caminho, que é geometria, não `transform`.** Fica contra a letra da regra. | Não se aplica: nada é elemento da página; é um desenho |

**Recomendação: Canvas 2D só para o nome do fim**, com o nome "Moodpost" também escrito em HTML (para leitura e busca), e a mola feita à mão: cada nó tem posição, velocidade e um alvo (a casa dele); o cursor empurra num raio; uma mola de amortecimento crítico (ou levemente subamortecida, para não passar do ponto) puxa de volta; as conexões são linhas entre os nós, desenhadas a cada quadro. Cerca de 40 linhas.

- O laço só roda enquanto o cursor está perto ou há nó em movimento (quando tudo assenta, para), e pausa fora da tela com `IntersectionObserver`: é a regra de `movimento.md` de pausar o que está fora da tela.
- No toque, `touch-action: pan-y` para o dedo continuar rolando a página; o desmanchar vem do toque e dos primeiros movimentos. O navegador pode retomar o gesto como rolagem, então no celular o desmanchar será mais um toque do que um arrasto: é o que o desenho do celular, que ainda não existe, tem de prever.
- Descartados: matter.js (MIT, 25,9 KB; motor de corpos rígidos para um problema de mola) e o Inertia do GSAP (não precisamos).
- **Decisão que ficou para o Jurgen:** aceitar a exceção do Canvas à regra "só `transform` e `opacity`" (o Canvas só vale para o fim), ou ficar com SVG e `transform` e aceitar linhas que não esticam, só se movem.

## 6. Movimento reduzido e celular

O que facilita: a página **sempre existe sem JavaScript** e no estado final dos quadros aprovados. A viagem é uma camada por cima.

- **Movimento reduzido:** `gsap.matchMedia()` com `(prefers-reduced-motion: no-preference)` cria a câmera e os brinquedos; fora dele, nada é criado e o HTML aparece aberto, uma seção embaixo da outra, com o fade de até 150 ms do CSS. Com CSS nativo ou com Motion o resultado seria igual; com Canvas ou WebGL seria preciso desenhar o quadro final à parte.
- **Mouse e toque:** o que é do mouse (grade que acende, deslocamento dos nodes do fundo, contorno do post) fica em `(hover: hover) and (pointer: fine)`; no celular, as regras de `movimento.md` (olhos pela rolagem, contorno pela linha que chega perto, sem grade, menos nodes).
- **O que complica no celular:** a barra de endereço do Safari do iPhone (já citada no item 2) e o desfoque (item 3). Os quadros do celular ainda não foram desenhados e dependem disso: o passo do celular só começa depois deles.
- **Teclado:** o espaço e as setas rolam a página como sempre, e a câmera acompanha; nada de pular de seção pelo teclado (ajuste do Jurgen em 11/12/2026). O Tab percorre o mapa do passeio. O foco visível e o uso pelo teclado valem nas duas camadas.

## 7. As fontes

A marca usa só a Archivo, com `wdth` de 62 a 125 e `wght` de 100 a 900 (o `design-system-do-app.md` manda hospedar no próprio projeto no app). No desenho do trailer, contei o uso: pesos 500 (54 vezes), 450 (31), 400 (9) e 300 (4); `font-stretch: 125%` nos títulos (15 vezes) e `112%` (4); o resto em largura normal.

| | Hospedada no próprio site | Google Fonts |
| --- | --- | --- |
| Rastreamento | Nenhum: só o seu domínio | O navegador de cada visitante conecta ao Google para baixar o CSS e a fonte, o que contraria "nada de rastreamento de terceiros sem decisão" |
| Peso | `@fontsource-variable/archivo` 5.3.1 (OFL-1.1, conferido hoje): o arquivo latino com `wdth` e `wght` tem 90 KB (woff2). Dá para reduzir limitando os eixos a `wdth` 100 a 125 e `wght` 300 a 500, que é o que os quadros usam (não medi o ganho; faço no primeiro passo) | O mesmo arquivo, mais uma conexão a outro domínio |
| Desempenho | Mesmo domínio, `preload`, `font-display` com fonte reserva de tamanho ajustado, para o texto não pular | Duas conexões extras antes do texto |
| Licença | OFL-1.1: pode hospedar e distribuir, com o arquivo da licença junto | Idem |

**Recomendação: hospedar.** Se o Astro tiver o recurso de fontes embutido (a documentação dele lista um guia "Fonts"), vale conferir no primeiro passo; senão, o pacote do Fontsource ou o arquivo copiado em `public/fonts/`. Os títulos expandidos (125%) voltam à largura normal abaixo de 640 px, como diz o design system do app.

## 8. A publicação

**Pages ou Workers.** A Cloudflare indica hoje, nas próprias páginas, Workers com arquivos estáticos para projeto novo (guia "Migrate from Pages to Workers", atualizado em 30/11/2026); o Pages segue funcionando e eu **não achei data de fim**. Requisições de arquivos estáticos são grátis nos dois. O que muda na prática é `wrangler.jsonc` com `assets.directory` em vez do deploy do Pages, e a regra de 404 e de SPA passa a ser explícita. Os arquivos `_headers` e `_redirects` e a compatibilidade completa de cabeçalhos: **não verificado**, a conferir no passo 1. Recomendo Workers para projeto novo; o CLAUDE.md fala de Pages, então é decisão do Jurgen.

**Estado (15/12/2026): o site está no ar em `moodpost.com.br`.** Antes, a raiz e o `www` encaminhavam para o app por uma Redirect Rule. Hoje o domínio está ligado ao Worker `moodpost-site` como Custom Domain, e o `www` redireciona com 301 para `moodpost.com.br`. O `workers.dev` segue existindo só como endereço de teste, com `noindex` pelo Worker. A lista do dia de pôr no ar, com o que foi feito:

1. ~~Antes, publicar em um endereço de teste~~ Feito: `moodpost-site.moodpost-site.workers.dev`, conferido lá antes de o domínio ser ligado.
2. ~~Conectar `moodpost.com.br` e `www` ao projeto~~ Feito em 15/12/2026, pelo painel: `moodpost.com.br` como Custom Domain do Worker, e o `www` redireciona com 301 para o domínio. (O plano era associar antes de mexer no DNS, porque o CNAME criado à mão antes disso deixa o domínio sem resolver; a raiz fica na mesma conta, com o CNAME achatado pela Cloudflare.)
3. ~~**Desativar (não apagar) a Redirect Rule da raiz.**~~ A raiz agora responde pelo Worker. O plano era guardar a regra desativada, e não apagada, como volta em um clique (Redirect Rules rodam na borda antes do destino), e manter o `www` redirecionando para a raiz, o que está feito (301).
4. Conferir que `app.moodpost.com.br` não foi tocado, e que nenhuma regra nova pega esse host. *A confirmar pelo Jurgen.*
5. ~~**Cache de redirecionamento:**~~ Sem efeito: a regra antiga respondia 302 (conferido em 11/12/2026), então o navegador não guardou o redirecionamento da raiz. O `www` responde 301 de propósito, para o domínio.
6. Conferir os registros de e-mail (MX, SPF, DKIM) na zona: o site não deve tocar neles (o Custom Domain mexe só nos registros do site). *A confirmar pelo Jurgen.*
7. ~~**Tirar o `noindex`**~~ Feito em 15/12/2026, pela opção do Worker: o `noindex` deixou de ser uma `<meta>` fixa (fica só na 404). `src/worker.ts`, na frente dos arquivos, põe `X-Robots-Tag: noindex, nofollow` em toda resposta do `*.workers.dev` (e das prévias) e serve ali um `robots.txt` com `Disallow: /`; no domínio os arquivos passam como estão. O `wrangler.jsonc` ganhou `main`, `assets.binding` e `assets.run_worker_first`, e continua sem `routes`: o domínio é conectado no painel. Contra aceito: os arquivos estáticos passam a contar como requisições do Worker (plano grátis: 100 mil por dia).
8. ~~**Tirar os parâmetros de teste da câmera**~~ Feito em 15/12/2026: `?camera=1`, `&fps=1`, `diagnostico.ts`, a classe `camera-forcada` (no `<head>`, em `camera.ts`, em `modo.ts` e as 95 ocorrências no `cenas.css`) saíram. Conferido por comparação do estilo calculado de todos os elementos antes e depois (390 e 1440 px, com câmera e com movimento reduzido): nenhuma propriedade mudou.
9. **O Google Analytics:** o ID `G-SHHWN0EXY4` está no site (`.env.production`), e nada do Google carrega antes do Aceitar (conferido em 15/12/2026 no Chrome e no Firefox, desktop e celular). Falta o que é do painel: conferir na propriedade a retenção de 14 meses, o Google signals e o compartilhamento de dados desligados (a política promete isso), ativar o filtro de tráfego de desenvolvedor (o `debug_mode` já marca os acessos fora do domínio), e conectar a propriedade nas Integrações do app.
10. ~~**A página de privacidade do site**~~ No ar em `moodpost.com.br/privacidade`, com o texto aprovado (`docs/privacidade.md`, 15/12/2026), lido no build. A do app continua em `app.moodpost.com.br/privacidade`, sem mudança.
11. ~~`sitemap.xml` e `robots.txt`~~ Feitos e no ar (15/12/2026): `public/robots.txt`, e `src/pages/sitemap.xml.ts` com a página inicial e `/privacidade/`, no domínio `moodpost.com.br`; no workers.dev o `robots.txt` é o do Worker, com `Disallow: /`. O título, a descrição, o canonical e as tags de compartilhamento estão no `Base.astro`, com `public/og.png` (1200 × 630) e `public/apple-touch-icon.png` (180 × 180). O "Em breve" já está no lugar do "Quero usar" (cabeçalho e fecho). Falta, fora do código: pedir a indexação da página inicial no Google Search Console e enviar o sitemap.

Resolvido: o domínio foi ligado como Custom Domain e a raiz passou a responder pelo Worker, sem precisar do ensaio num subdomínio de teste.

## 9. Projetos de referência

Só entra o que foi verificado. O que não foi está marcado.

| Projeto | O que dá para aprender | Código e licença |
| --- | --- | --- |
| vellum.ai (o site) | A passagem de cor entre seções e o mergulho. O HTML de hoje mostra Next.js; **a biblioteca de animação não foi verificada** | O site em si: não verificado se é aberto. A organização `vellum-ai` tem o repositório `vellum-assistant` em MIT (1.528 estrelas), mas **não confirmei que o site esteja nele** |
| n8n.io | O canvas de verdade, o produto como herói, o tom direto. O HTML mostra Nuxt; **a animação não foi verificada** | O n8n usa uma licença própria ("fair-code"), **não verificado** o que cobre o site |
| Codrops: "Layered Zoom Scroll Effect" (GSAP + ScrollSmoother + ScrollTrigger, 29/10/2025) | O zoom em camadas com uma única linha do tempo, o mais próximo do mergulho. Usa ScrollSmoother, que as nossas regras não permitem, então se aprende a ideia e se refaz com rolagem nativa | Licença do código: **não verificada** |
| Site do GTA VI feito com Motion (artigo no blog do Motion) | Prova de que o Motion aguenta uma página de grande audiência com rolagem; mostra o que o Motion faz bem | Código fechado |

Esta seção é a mais fraca do levantamento: não encontrei um projeto aberto com câmera presa à rolagem e personagem animado cuja licença eu pudesse confirmar. Se o Jurgen tiver um site em mente para estudar, o próximo passo útil é ele me apontar; o Network e o Sources do navegador dizem qual biblioteca cada um usa, sem copiar código.

## A recomendação

**Astro 7 estático, sem framework de interface, com GSAP e ScrollTrigger só para a viagem; o resto é código próprio.** O HTML de cada seção chega pronto e completo; a viagem é uma camada por cima; o movimento reduzido é a página sem a camada, e não um modo à parte. O Moody é SVG com interpolação própria; o nome do fim é Canvas 2D com mola própria; a fonte é hospedada; a hospedagem é na Cloudflare, onde o domínio já está. Nada disso precisa de conta nova nem de rastreamento.

O que ficou de fora de propósito: Lenis, ScrollSmoother, `normalizeScroll` (trocam a rolagem), WebGL e Three.js (peso e texto), Rive e Lottie (pesados para um rosto de quatro poses), matter.js (motor de corpos rígidos para um problema de mola), React (nenhuma peça precisa de estado de interface).

## A ordem dos passos de construção

Cada passo: `git pull`, plano, o "ok" do Jurgen, implementar, testar e um commit. Pequenos, um por vez.

1. **O esqueleto e o primeiro deploy.** Astro vazio, a Archivo hospedada, os tokens da marca em CSS, uma página "em breve" publicada num endereço de teste. Conferir aqui: o recurso de fontes do Astro, `_headers`/`_redirects`, Workers ou Pages. O domínio não é tocado.
2. **O HTML de todas as seções, sem movimento.** O roteiro completo em texto, no tema escolhido, teclado e foco, títulos e metadados. Essa já é a versão de movimento reduzido e a que os buscadores leem.
3. **A abertura (quadros 1 e 2).** O Moody C2 parado, o piscar, os olhos, a grade, o node entrando e a conexão esticada.
4. **O Moody completo.** As poses, a interpolação, a expressão por motivo da cena.
5. **A câmera, com um mergulho só (a Mídia).** O sticky, o `scrub: 0.5`, o mergulho e a cor que passa. **Medir num iPhone de verdade** antes de seguir.
6. **As demais paradas, uma por commit:** de fora, cada rede, o texto, o post, o publicado.
7. **Os números e a saída do Moody.**
8. **O nome do fim**, em Canvas 2D, com o toque.
9. **O celular**, depois que o Jurgen aprovar os quadros dele, e o mapa do passeio como barra.
10. **A auditoria:** 60 quadros no celular intermediário, Lighthouse, movimento reduzido, teclado, leitor de tela.
11. **O dia de pôr no ar:** os passos da seção 8.

## As decisões que ficam para o Jurgen

1. **A base:** Astro (recomendado) ou Vite puro.
2. **A hospedagem:** Workers com arquivos estáticos (o que a Cloudflare indica hoje) ou Pages (o que o `CLAUDE.md` cita).
3. **A licença do GSAP:** aceitar a "Standard No Charge" (grátis, não é código aberto, a Webflow pode revogar para versões novas; fixamos a versão) ou ir de Motion (MIT) e abrir mão do controle de uma linha do tempo longa. Se o repositório do site for público, as dependências do GSAP vêm do npm e não são redistribuídas.
4. **O nome do fim:** Canvas 2D (recomendado, com a exceção à regra do `transform` e `opacity`) ou SVG.
5. **O piscar com movimento reduzido:** seguir o app (não pisca) ou o `docs/movimento.md` (pisca, no máximo).
6. **O tema:**
   - **Só escuro**, como o desenho aprovado. Prós: é o que foi aprovado e testado; metade do trabalho de desenho e de teste; os nodes do fundo e o desfoque foram pensados no escuro. Contra: quem usa o sistema em modo claro vê um site escuro (o que muita página de produto faz e não costuma incomodar num trailer).
   - **Seguir o tema do sistema.** Prós: respeita a preferência da pessoa e o claro já existe no app. Contras: o `trailer.dc.html` tem as cores dos dois temas, mas o claro **não foi aprovado quadro a quadro** (os nodes coloridos sobre o fundo claro, as cores que passam de uma seção para a seguinte, o desfoque); é dobrar o desenho, a revisão e o teste, e o risco de uma cor de tipo ficar fraca.
   - Recomendo começar só escuro (com `color-scheme: dark` declarado) e desenhar o claro depois, se fizer falta.
7. **A medição de visitas:**
   - **Nenhuma.** Prós: nada a explicar, zero script, em linha com "nada de rastreamento de terceiros". Contra: o Jurgen não sabe se alguém viu o trailer.
   - **A medição da Cloudflare (Web Analytics).** Prós: grátis; sem mudar o DNS nem passar pelo proxy; a documentação da Cloudflare diz que não coleta nem usa dados pessoais e mede pela Performance API; a Cloudflare já é a hospedagem, então não entra um terceiro novo. Contras: é um script a mais (o do beacon) carregado de um domínio da Cloudflare; há uma opção para não medir visitantes da Europa (EEE, Reino Unido e Suíça), que mostra que a questão legal para esse público existe; o texto exato sobre cookies **não verifiquei** na documentação de hoje; dá poucos números (visitas, páginas, país, desempenho), e não o quanto da viagem a pessoa viu.
   - **Só os números do servidor da Cloudflare, sem script.** Prós: nenhum JavaScript no site; conta todas as visitas. Contra: conta também robôs; depende de o domínio passar pelo proxy da Cloudflare; menos detalhe.
   - Recomendo **nenhuma** até o trailer ter público; se ele quiser números, a Web Analytics com a exclusão da Europa avaliada com calma.
8. **O dia de apontar o domínio.** (O código da regra de hoje é 302, conferido em 11/12/2026.)
9. **O que fica fora do primeiro ciclo:** o catálogo de nodes, o blog e o mapa aberto depois da viagem (continuam em `docs/ideias.md`).

## As escolhas do Jurgen (11/12/2026)

O que foi decidido depois de ler este levantamento. Vale no lugar das recomendações acima onde houver diferença.

| Tema | Escolha |
| --- | --- |
| Base | Astro, estático, sem framework de interface |
| Hospedagem | Cloudflare Workers com arquivos estáticos (não o Pages) |
| Câmera | GSAP e ScrollTrigger, **com a versão fixada** (sem `^` nem `~` no `package.json`) |
| Nome do fim | Canvas 2D; a exceção à regra de `transform` e `opacity` está em `docs/movimento.md` |
| Piscar com movimento reduzido | O Moody não pisca, como no app |
| Tema | Só o escuro, com `color-scheme: dark`; o claro fica para depois, se fizer falta |
| Medição de visitas | Nenhuma por enquanto. Revisto em 15/12/2026: o Google Analytics 4, só depois do Aceitar no aviso de cookies, para o próprio Moodpost medir as visitas que os posts dele trazem (o app lê o GA4 pelos UTMs). O PostHog fica para quando o Moodpost abrir para outras pessoas (`docs/ideias.md`). |
| O dia do domínio | Fica para o fim |
| Fora do primeiro ciclo | O catálogo, o blog e o mapa aberto |

Ajustes:

1. **Teclado.** O espaço e as setas continuam rolando a página como sempre, e a câmera acompanha. Nada de pular de seção pelo teclado. O Tab percorre o mapa do passeio.
2. **O Moody C2.** Pode-se ler `src/moody/MoodyC2.tsx`, do `moodpost-promo`, para portar só o desenho (a geometria, os degradês e as poses), sem trazer o resto do código. A origem é anotada em `marca/README.md` quando o desenho for portado.
3. **A publicação do endereço de teste** sem nenhuma chave no repositório: o plano do passo 1 compara a conexão do repositório com a Cloudflare e o comando rodado no Mac do Jurgen. Nenhum serviço novo é criado sem ele fazer junto.

4. **O endereço de teste.** Fica `moodpost-site.moodpost-site.workers.dev` (o wrangler criou o subdomínio `moodpost-site` sozinho no primeiro deploy). Não vale mexer na conta para trocar o nome. Desde 15/12/2026 ele não é mais o principal: o site é `moodpost.com.br`, e o `workers.dev` ficou só para teste, sempre com `noindex` (`src/worker.ts`). Atenção: `npm run deploy` publica direto no domínio, porque o Worker é o mesmo.

## Para o passo do celular

- **Os títulos voltam à largura normal abaixo de 640 px.** Hoje eles seguem em `font-stretch: 125%` no telefone. O design system do app manda `--stretch-ui` (100%) nessas telas (`marca/design-system-do-app.md`, "Duas larguras, uma família"). Anotado em 11/12/2026, a pedido do Jurgen, depois de conferir o build do `289a959` em 1440 e 390 px. Feito na parte 1 do passo do celular (15/12/2026), com a regra do `docs/movimento.md`.

## Para o passo da câmera

- **A grade que acende em volta do cursor vale para todas as seções com o fundo de pontos**, e não só para a abertura: o item 6 do `docs/movimento.md` vale para o site inteiro. Ela entra junto com a câmera, já acompanhando o mergulho e com a cor dos pontos ajustada ao fundo de cada seção (hoje a janela da abertura usa `#55556a`, a cor clara do fundo escuro; a Mídia e o Texto têm fundos com tinta própria). Só com mouse, como na abertura. Anotado em 11/12/2026, a pedido do Jurgen.
- **Um Moody por seção: a câmera precisa passar de um para o outro sem parecer que ele some e reaparece.** Hoje cada seção tem a sua instância, na posição e no tamanho do quadro (de 299 a 148 px de largura), e o motor (`src/scripts/moody.ts`) já sabe trocar de pose (`irPara`). No passo da câmera, o Moody que sai se desloca pelo caminho da conexão até a posição do próximo, que entra já na pose de chegada, de modo que seja um personagem só na tela. Os quadros 4 e 5 desenham o Moody espelhado (`scaleX(-1)`), então o espelhamento também precisa passar de um para o outro. Anotado em 11/12/2026, a pedido do Jurgen. Não muda nada no passo 4.

## Como cada passo é testado (Jurgen, 11/12/2026)

Todo passo é testado no Chrome e no Firefox, além do que o passo pedir. O Firefox roda pelo Playwright, instalado fora do repositório (sem dependência no projeto). O Safari fica com o teste do Jurgen no aparelho dele. A medição do olhar do Moody (passo 5, antes da câmera) mostrou que o Firefox, como o Chrome, desenha o SVG em subpixel: não arredonda a posição para o pixel inteiro.

## Pendências depois do dia de pôr no ar

- **O celular (15/12/2026):** o passo do celular está feito em seis partes (modo, abertura e mapa; o que vem de fora e o Criar; Mídia e Texto; Post e Publicado; Números e Fim; desempenho e acabamento). Falta o teste no Samsung (Samsung Internet) e no iPhone, e a conferência do sem JavaScript no aparelho. O contador de quadros (`?fps=1`) e o `diagnostico.ts` já saíram. Se o dedo no nome do fim parecer fraco, a força sobe para uns 14 px só no celular (hoje o deslocamento máximo é de uns 7 px, por causa da escala de 29,74%).

- ~~**A rolagem restaurada num ponto diferente quando a página é recarregada no meio de uma pista**~~ Resolvida em 15/12/2026: recarregar ou voltar no histórico leva ao começo da seção em que a pessoa estava (`src/scripts/restauro.ts`, `docs/movimento.md`, "Recarregar e voltar").
