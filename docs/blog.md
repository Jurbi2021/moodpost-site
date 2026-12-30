# O blog do site

O blog oficial mora neste site, em `/blog/`, e o Moodpost publica nele gravando o artigo e as imagens no repositório (decidido em 22/12/2026). Este documento é o contrato: o que o repositório espera de cada artigo e o que o Moodpost precisa respeitar ao gravar. As regras moram em `moodpost.json` (o contrato lido por máquina) e em `src/scripts/blog-regras.ts` (o esquema dos campos).

O desenho das páginas vem depois, do canvas de telas. Hoje o blog é só HTML semântico com os tokens do site, e o site não tem link para ele.

## Onde fica cada coisa

```
src/content/blog/
  <endereco>/            o nome da pasta é o endereço: /blog/<endereco>/
    index.md             o artigo (sempre .md, nunca .mdx)
    capa.png             as imagens ficam na mesma pasta
    2-ab12cd34.webp
moodpost.json            o contrato
```

- O **endereço** (nome da pasta) tem só minúsculas sem acento, números e hífen entre as partes, com até 100 caracteres, e não pode ser um dos endereços reservados do contrato.
- O arquivo é sempre `index.md`. Não existe rascunho: tudo o que está na pasta vai ao ar no próximo deploy.
- As imagens ficam ao lado do `index.md` e saem otimizadas em `/_astro/` (o GIF vira WebP e continua animado).

## O contrato: `moodpost.json`

```json
{
  "version": 1,
  "articlesDir": "src/content/blog",
  "redirectsFile": "src/data/blog-redirects.json",
  "blogUrl": "https://moodpost.com.br/blog/",
  "reserved": ["404", "rss.xml", "page", "pagina", "categoria", "tag", "feed", "index", "admin"],
  "categories": [
    { "id": "tendencias", "name": "Tendências" },
    { "id": "ideias-de-post", "name": "Ideias de post" },
    { "id": "formatos", "name": "Formatos" },
    { "id": "gestao-de-perfis", "name": "Gestão de perfis" },
    { "id": "ferramentas", "name": "Ferramentas" },
    { "id": "novidades", "name": "Novidades" }
  ],
  "optionalFields": ["seoTitle"]
}
```

- `version`: a versão do contrato. Hoje é `1`. Mudou o formato, sobe o número, e o Moodpost confere antes de gravar.
- `articlesDir`: a pasta dos artigos, a partir da raiz do repositório.
- `redirectsFile`: o arquivo JSON dos redirecionamentos de artigos tirados do ar (ver "Artigos tirados do ar", abaixo). O Moodpost grava nele.
- `blogUrl`: o endereço público do blog, com a barra final. O endereço de um artigo é `blogUrl` mais o nome da pasta, mais uma barra.
- `reserved`: endereços que nenhuma pasta pode ter.
- `categories`: a lista de categorias, cada uma com `id` (o que vai no artigo) e `name` (o que o leitor lê). São seis: `tendencias` (Tendências), `ideias-de-post` (Ideias de post), `formatos` (Formatos), `gestao-de-perfis` (Gestão de perfis), `ferramentas` (Ferramentas) e `novidades` (Novidades).
- `optionalFields` (25/12/2026): os campos opcionais do artigo que este site aceita além dos de sempre. O Moodpost só oferece e só grava um campo desta lista quando ele está aqui, porque um campo desconhecido derruba o build. A chave é opcional, e a `version` continua 1.

Quem muda o contrato muda o repositório: o Moodpost lê o `moodpost.json` do site antes de gravar um artigo.

## Artigos tirados do ar

Quando o Moodpost tira um artigo do ar (D157), o endereço antigo pode levar a outro artigo. O arquivo `redirectsFile` do contrato (`src/data/blog-redirects.json`) é um objeto JSON simples, do endereço antigo para o novo:

```json
{ "endereco-antigo": "endereco-do-outro-artigo" }
```

- O arquivo **começa vazio** (`{}`) e existe sempre: o Worker o importa, e sem ele o deploy falha. O Moodpost grava nele.
- O site responde **301** no `/blog/<antigo>/` (e também sem a barra final), para `/blog/<novo>/`, mantendo a query (`?utm_source=...`). Só GET e HEAD.
- Quem responde é o **Worker** (`src/worker.ts`), e não o `_redirects` da Cloudflare. A documentação diz que o `_redirects` não vale para o que o código do Worker atende. No `wrangler dev` o `_redirects` chegou a funcionar com o Worker na frente, mas só o teste local valia, e um redirecionamento de artigo tirado do ar que falhasse em silêncio seria 404 para quem seguir um link antigo. Por isso o 301 é feito no código, onde o teste vale em qualquer lugar.
- O `npm run conferir:blog` dá **erro** se: o destino não existe (não há pasta com `index.md`), se o endereço antigo ainda tem artigo, se há corrente (o destino também é um endereço antigo, inclusive laço), se um endereço é inválido ou reservado, se um redirecionamento leva a ele mesmo ou se o arquivo não existe, não é JSON ou não é um objeto de textos.
- Quem grava o redirecionamento remove a pasta do artigo antigo no mesmo commit.

## Os campos do artigo (front matter)

O `index.md` começa com um bloco YAML entre duas linhas `---`. Qualquer campo fora desta lista derruba o build.

| Campo | Obrigatório | O que é |
| --- | --- | --- |
| `title` | sim | O título (recomendado: até 200 caracteres) |
| `description` | não | A descrição para buscadores e compartilhamento (recomendado: até 300 caracteres). Sem ela, vale o começo do texto |
| `seoTitle` | não | O título só para a busca, no `<title>` da página (recomendado: até 50 caracteres, porque o site põe "\| Entre nós" depois). Sem ele, vale o `title` |
| `date` | sim | A data de publicação |
| `updated` | não | A data da última atualização. Não pode ser anterior a `date`. Aparece junto da data de publicação |
| `category` | sim | Um `id` da lista de categorias do contrato |
| `cover` | não | A capa, uma imagem da própria pasta (`./capa.png`) |
| `coverAlt` | não | O texto alternativo da capa (recomendado: até 300 caracteres). **Só vale junto de `cover`** (sozinho é erro). Capa sem `coverAlt` passa, com aviso |
| `moodpostId` | não | O id do artigo no Moodpost, para o artigo escrito à mão ficar de fora. Não pode se repetir entre artigos |

**As datas.** `2026-12-22` vale como o dia, no fuso de São Paulo. Com hora, o fuso é obrigatório: `2026-12-22T14:30:00-03:00` (ou `Z`). Hora sem fuso é ambígua e derruba o build.

Exemplo:

```markdown
---
title: "O que mudou no Moodpost em dezembro"
description: As novidades do mês, em poucas linhas.
date: 2026-12-22
category: novidades
cover: ./capa.png
coverAlt: O canvas do Moodpost com três posts conectados.
moodpostId: 8f1c2a4e
---
Texto do artigo em Markdown.
```

## O Markdown seguro

O Astro 7 repassa HTML cru e links `javascript:` do Markdown sem tratamento. Por isso o site filtra o texto (`src/scripts/markdown-seguro.ts`):

- **HTML cru** (`<script>`, `<img onerror>`, `<iframe>`, comentários) é removido. O texto que o Moodpost grava precisa sair escapado, para o `<` do leitor continuar `<`.
- **Links** só valem com `http`, `https`, âncora (`#`) e caminho do site (começa com uma barra, não com duas). O resto perde o link e fica o texto. Links externos ganham `rel="noopener noreferrer"`.
- **Imagens** só valem se forem da pasta do artigo, relativas (`./2-ab12cd34.webp`, que é como o Moodpost grava). Imagem remota, com barra inicial ou com `..` é removida da página. Imagem por referência (`![x][ref]`) também.
- **Sem pontuação automática.** Dois hifens continuam dois hifens, e as aspas continuam como foram escritas.
- Imagem sem texto alternativo passa, e o HTML sai com `alt` vazio.

## Erro e aviso

`npm run conferir:blog` confere todos os artigos contra o esquema e o contrato. Ele roda sozinho antes do `npm run build` (e do `npm run deploy`).

Só é **erro** (o build não roda) o que quebraria a página ou deixaria o artigo ambíguo, porque um build quebrado impede todos os artigos seguintes de irem ao ar:

- campo desconhecido, ausente ou inválido, `coverAlt` sem `cover`, `updated` antes de `date`;
- categoria que não está no contrato;
- endereço inválido ou reservado, pasta sem `index.md`;
- `cover` que não existe na pasta, ou imagem citada no texto que não existe;
- `moodpostId` repetido.

É **aviso** (o build passa) todo o resto:

- imagem sem texto alternativo, capa sem `coverAlt`;
- HTML cru, link não aceito, imagem remota ou por referência (tudo isso é removido da página);
- `title` acima de 200 caracteres, `seoTitle` acima de 50, `description` ou `coverAlt` acima de 300: o texto vai ao ar inteiro, e só buscadores e redes podem cortá-lo (um limite de tamanho no esquema derrubaria o build do site inteiro por causa de um resumo longo);
- imagem acima de 5 MB, arquivo estranho na pasta do artigo;
- mais de duas notas "No Moodpost" no mesmo artigo (`docs/blog-visual.md`, "A nota").

## Endereço que não existe

Um endereço de `/blog/` que não existe responde **404 de verdade**, com a página `src/pages/blog/404.astro`: a frase "Esse endereço não existe, ou o artigo mudou de lugar." um botão "Ver todos os artigos" e os três artigos mais recentes, com o Moody. Sem artigos, o botão leva à página inicial. A página é `noindex`.

- A Cloudflare responde 404 com o `404.html` mais próximo do endereço pedido, subindo as pastas. Por isso, depois do build, uma integração do Astro (`src/scripts/integracao-blog.ts`) move `blog/404/index.html` para `blog/404.html` e apaga a pasta `blog/404/`.
- Os endereços fora de `/blog/` continuam com a 404 do resto do site (`src/pages/404.astro`), que não mudou. O endereço `404` é reservado, para nenhum artigo ocupar o lugar da página.

## SEO

- Cada artigo tem título, descrição, canonical, Open Graph e Twitter. A imagem de compartilhamento vem da capa (1200 por 630, em JPG). Sem capa, vale o desenho da categoria, em `/og/blog-<categoria>-<versao>.jpg`, gerado em todo build com as cores dos tokens (`src/scripts/blog-compartilhar.ts`); uma categoria nova no contrato ganha a dela sozinha.
- O JSON-LD é um `BlogPosting` com `datePublished` e `dateModified` (a data de atualização, ou a de publicação). O `author` é uma `Person`, com o nome e o perfil de quem escreve (`src/scripts/blog-marca.ts`), e o `publisher` é o Moodpost. Desde 25/12/2026, a página inicial do site declara, num JSON-LD só, o `WebSite` (`@id` `https://moodpost.com.br/#website`, com o nome "Moodpost", que é o que o Google mostra como nome do site) e a `Organization` (`@id` `https://moodpost.com.br/#organization`, com o nome, o endereço, o logo e os perfis de `blog-marca.ts` em `sameAs`), e o `publisher` do artigo leva o mesmo `@id` da `Organization`, com o nome e o logo.
- Cada categoria com artigo tem a página `/blog/categoria/<id>/`, com canonical. Sem artigo, a página não existe.
- O `sitemap.xml` lista a `/blog/`, cada artigo e cada categoria com artigo, com `lastmod`. Com zero artigos, a `/blog/` fica fora do sitemap e com `noindex`.
- O feed é `/blog/rss.xml`.
- Todos os endereços têm barra final (`trailingSlash: 'always'`).

## Para agentes de IA e buscadores (29/12/2026)

Tudo sai do build, e nada muda no visual, no contrato nem na pasta dos artigos.

- **O artigo em Markdown**, em `/blog/<endereco>/index.md`: título, resumo, data de publicação e de atualização (no fuso de São Paulo), o endereço da página e o texto. O `moodpostId` não sai. O HTML do artigo aponta para ele com `<link rel="alternate" type="text/markdown">`.
- **O que não sai na página não sai no `.md`.** A regra é a do `markdown-seguro.ts`, usada pelo `blog-md.ts` para anotar o que removeria; não há uma segunda lista. A definição de referência que não vira link também não sai.
- **Endereços completos.** Os links que começam com `/` ganham o domínio. As imagens levam o arquivo que a página usa: o endpoint deixa uma marca, e a integração `markdownDoBlog` troca pelo nome do arquivo no fim do build. O Vite junta arquivos de conteúdo igual num só, com o nome de um deles; por isso a imagem é achada também pelo conteúdo (sha256). Se ela não for achada, ou se houver dúvida entre duas (`a.png` e `a.jpg` diferentes no mesmo texto), o `.md` sai só com a descrição e o log do build avisa qual foi. **O build nunca para por causa do `.md` nem do `llms.txt`.** No `astro dev`, o caminho fica como foi escrito.
- O Worker serve o `.md` que existe (200, GET e HEAD) como `text/markdown; charset=utf-8`, com `Link: <página>; rel="canonical"`, para não competir com a página na busca. Artigo tirado do ar não tem mais `.md` (404), e o 301 da página continua.
- **`/llms.txt`** (llmstxt.org): o nome, a descrição da página inicial e a lista dos artigos com o link para o `.md`. Sem artigo, sem a seção. O Worker acrescenta o `charset=utf-8` (200, GET e HEAD).
- O `robots.txt` declara `Content-Signal: search=yes, ai-input=yes, ai-train=yes` no grupo de todos. O RSS declara o hub `https://pubsubhubbub.appspot.com/`; o envio do aviso é outro passo, no app. Para um artigo atualizado aparecer no feed, o `<lastBuildDate>` é a data mais nova entre publicações e atualizações, e o item com `updated` leva `<atom:updated>`; o `pubDate`, o `guid` e a ordem não mudam.
- O `.md` e o `llms.txt` ficam fora do sitemap, e no `workers.dev` saem com `noindex`.

## O Worker e o endereço de teste

O `wrangler.jsonc` roda o Worker só nas páginas (é aí que ele faz os redirecionamentos), no `robots.txt`, no sitemap e no RSS (`run_worker_first` é uma lista, e a regra com `!` sempre ganha). O JS, o CSS, as imagens otimizadas em `/_astro/`, as fontes e as imagens da raiz são servidos direto, sem contar nos pedidos do Worker (o plano gratuito para em 100.000 por dia). O Worker só serve para pôr `noindex` no endereço de teste (`workers.dev`). Um teste (`src/wrangler.test.ts`) guarda essa lista.

**O endereço sem barra final (25/12/2026).** Os arquivos estáticos da Cloudflare (`html_handling`) respondem 307 para o endereço com barra (`/blog/artigo` para `/blog/artigo/`) e tiram o `index.html` do fim. Para a busca, tem de ser 301. Quando o `ASSETS` responde 307 para um endereço do próprio site, o Worker devolve 301 com o mesmo `location`, mantendo a query (se o `ASSETS` a perder, o Worker a repõe). Vale para o site inteiro, em GET e HEAD; um 307 para fora do site e os outros métodos passam como estão, e o 404 continua 404. Um salto só: um endereço antigo sem barra, de artigo tirado do ar, já vai direto ao artigo novo com o 301 de "Artigos tirados do ar". No `workers.dev`, o `X-Robots-Tag` continua na resposta. Os links internos do site levam a barra final (a Política de privacidade, `/privacidade/`) para não passar pelo redirecionamento.

## Conferir um deploy

O mesmo commit pode ter dois checks da Cloudflare, com o mesmo nome: o da prévia (do push na `desenvolvimento`) e o da `main`. Liste todos os checks do commit e olhe o da `main`, que é o que publica:

```
gh api "repos/Jurbi2021/moodpost-site/commits/<sha>/check-runs?filter=all"
```

- O da `main` é o que começou depois do push nela, e pode aparecer só depois de o da prévia já ter terminado.
- O check verde não quer dizer que o endereço novo já responde: pode levar um ou dois minutos.

## Os testes

- `npm test`: as regras, o filtro, o SEO, o sitemap, os redirecionamentos, a conferência (em pastas temporárias) e o Worker (rápido).
- `npm run teste:blog`: monta o site de verdade com cada cenário de `tests/blog/` e confere o HTML. Os cenários são `completo` (artigo com tudo, GIF, capa sem `coverAlt`, imagem sem texto alternativo e imagem relativa), `hostil` (texto malicioso), `resumo-longo`, `campo-errado`, `alt-sem-capa` e `vazio`. O `completo` tem quatro artigos, para a página de erro do blog mostrar só os três mais recentes.
- Os artigos de teste **nunca** ficam em `src/content/blog/`: essa pasta é só do que vai ao ar.

## Ver o blog com artigos

`npm run ver:blog` abre o site local com os oito artigos de exemplo de `tests/blog/vitrine` (os textos dos desenhos). `npm run ver:blog:um` mostra um artigo só, e `npm run ver:blog:vazio`, nenhum. Com `-- --host`, o endereço de rede aparece no terminal, para abrir no celular pelo mesmo Wi-Fi. Nada disso entra em `src/content/blog/` nem no build que vai ao ar.
