# Moodpost: o site

Este repositório é o site do Moodpost, em `moodpost.com.br`. O Moodpost é um agendador de posts para redes sociais cuja interface é um canvas infinito, no estilo Figma: cada mês tem um canvas, o usuário solta textos, imagens, vídeos e outros insumos como nodes, conecta esses nodes a um node de post e escolhe os canais e a data. O app está no ar em `https://app.moodpost.com.br` e vive em outro repositório (`Jurbi2021/moodpost`, privado). Este repositório não tem código do app nem segredo nenhum.

## O que o site é (decidido em 11/12/2026)

- **Um trailer.** O site serve para mostrar o produto e deixar vontade, e só. Quem vê não se cadastra, não paga e não entra em lista de espera: o Moodpost ainda é de uso pessoal do Jurgen, que segue usando e testando. O cadastro, o preço, a licença e as verificações das redes vêm depois. O trailer termina com "em breve" e um lugar para acompanhar (as contas do próprio Moodpost no Instagram, no Threads e no LinkedIn, com posts que saem pelo app).
- **O Moodpost é o protagonista, e o Moody é o guia.** O Moody é o assistente do app (`marca/Moody.md`): ele conduz a viagem, mostra o Moodpost e reage ao que acontece. É o melhor amigo do protagonista, e não a estrela. Nenhum mascote novo.
- **A direção é a viagem em primeira pessoa** de `docs/ideias.md`: a rolagem puxa uma conexão, a câmera mergulha nos nodes e chega ao post.
- **As referências:** `vellum.ai` (o mergulho com zoom, a cor que passa para a seção seguinte, a personalidade, o texto curto por baixo) e `n8n.io` (o produto como herói, o canvas de verdade, o tom direto). São direção, e não modelo para copiar. Logos de empresas, depoimentos e números inventados ficam de fora.
- **Prova sem enfeite.** Todo número de exemplo leva a marca "Exemplo". O que o site mostra do app existe no app.

## A marca e a ponte com o app

A marca, as cores, a tipografia e o Moody vêm do app, copiados em `marca/`, com o commit de origem anotado em `marca/README.md`. O app é a fonte: nada daqui muda a marca. Quando o app mudar algo que o site mostra (um node, o painel do post, o Moody), a cópia é atualizada e anotada. O Jurgen e o Claude do planejamento fazem essa ponte; se algo daqui depender de uma regra do app que não está em `marca/`, pergunte antes de supor.

As regras de movimento do app (as oito animações) **não valem aqui**. O site tem mais movimento e mais personalidade, com regras próprias, em `docs/movimento.md` (aprovadas em 11/12/2026): as curvas, a lista fechada de movimentos, o que fica de fora, o movimento reduzido, o celular e o desempenho.

## O que não muda nunca

- Textos em português do Brasil, curtos e diretos. **Nunca use travessão**; ligue as ideias com vírgula, ponto ou conectivos.
- Movimento reduzido respeitado: com `prefers-reduced-motion`, a viagem vira as seções abertas, uma embaixo da outra.
- Uso completo pelo teclado e foco visível.
- O texto de cada seção é HTML de verdade, para leitura e busca; a viagem é uma camada por cima.
- Nada de rastreamento de terceiros sem decisão do Jurgen. A única decisão até aqui: o Google Analytics 4, só depois do Aceitar no aviso de cookies (15/12/2026, `docs/movimento.md`).

## Branches e deploy (regra de 22/12/2026)

- **A `main` vai ao ar sozinha a cada mudança** (Workers Builds, da Cloudflare, ligado em 23/12/2026, com a `main` como branch de produção). Por isso nada vai para a `main` sem ele mandar.
- **Trabalhe na branch `desenvolvimento`** e empurre só ela. A junção na `main` espera a revisão e o "ok" do Jurgen. Nunca faça push na `main`, nunca apague branch.
- **Os artigos do blog entram pela `main`.** O Moodpost grava cada artigo direto nela, para ir ao ar, e grava também `src/data/blog-redirects.json` (os redirecionamentos de artigos tirados do ar). Por isso a `main` anda na frente da `desenvolvimento` em `src/content/blog/` e em `src/data/blog-redirects.json`: antes de começar um passo, traga a `main` para a `desenvolvimento` (`git merge origin/main`).
- A `producao-1` é antiga e pode ser esquecida (a `main` tem tudo o que ela tem).
- O `npm run deploy` à mão continua existindo e passa pelo `conferir:blog`, como o build.

## Estado e ordem de trabalho

A ordem combinada:

1. Os desenhos do passeio, feitos no canvas de telas do planejamento e aprovados pelo Jurgen. A direção da abertura e das primeiras paradas foi aprovada em 11/12/2026 ("A direção aprovada", em `docs/ideias.md`); o roteiro completo, com o post, os números e o fim, foi aprovado no mesmo dia. A cópia do desenho aprovado está em `design/telas/trailer.dc.html` (leia o `design/telas/README.md`).
2. As regras de movimento do site (`docs/movimento.md`), aprovadas pelo Jurgen em 11/12/2026. Elas valem como regra: nenhum movimento entra no código fora da lista delas.
3. O levantamento técnico, em `docs/levantamento.md`, com as escolhas do Jurgen em 11/12/2026: Astro estático sem framework de interface, GSAP e ScrollTrigger com a versão fixada, o nome do fim em Canvas 2D, a Archivo hospedada no próprio site, a publicação no Cloudflare Workers com arquivos estáticos, só o tema escuro e nenhuma medição de visitas por enquanto (revisto em 15/12/2026: o Google Analytics 4 com o aviso de cookies).
4. Os passos de construção, na ordem do fim de `docs/levantamento.md`, um por vez.

5. **O blog oficial (22/12/2026):** o blog fica neste site, em `/blog`, e o Moodpost publica nele gravando o artigo e as imagens no repositório (`docs/blog.md`, `moodpost.json`). O passo da base (coleção, contrato, páginas, Markdown seguro, SEO e `npm run conferir:blog`) ficou pronto e foi ao ar em 23/12/2026, sem artigos. O visual, com o nome "Entre nós", foi aprovado no mesmo dia: as regras estão em `docs/blog-visual.md`, os movimentos em `docs/movimento.md` ("O blog") e os desenhos em `design/telas/blog-*.dc.html`. O visual está pronto, e o **primeiro artigo saiu pelo Moodpost em 25/12/2026** (`/blog/organizar-posts-antes-de-agendar/`, commit `7100be9` na `main`). Os ajustes que apareceram com ele (a nota "No Moodpost" com vírgula, o fim "| Entre nós" e o `seoTitle` nos títulos, o autor nos metadados, o tom `--text-reading` do texto, o JSON-LD da página inicial e o 301 do endereço sem barra) estão no ar desde 25/12/2026 (revisados e aprovados pelo Jurgen no `6808ea1`, que foi à `main` no mesmo dia). O estilo da tabela no artigo (a largura do texto, a caixa que desliza com a faixa na borda, `src/scripts/blog-tabela.ts`) está no ar desde 29/12/2026 (`5fe66be`), pronto para quando o Moodpost mandar tabelas.

Em cada passo: `git pull`, plano primeiro, espere o "ok" do Jurgen, implemente, teste e faça um commit ao fim.

## Como trabalhar com o Jurgen

- Explique as escolhas técnicas em linguagem simples, com os prós e contras de verdade, e deixe ele escolher.
- Prefira a solução mais simples que atende. Nada de biblioteca ou processo sem necessidade clara.
- Faça só o que o passo pede. Ideias fora do escopo vão para `docs/ideias.md`.
- Nenhuma chave, senha ou credencial no repositório.
