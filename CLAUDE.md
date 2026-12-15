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

## Estado e ordem de trabalho

**O site está no ar em `https://moodpost.com.br` desde 15/12/2026.** O domínio está ligado ao Worker `moodpost-site` como Custom Domain (feito pelo Jurgen no painel da Cloudflare), o `www` redireciona com 301 para `moodpost.com.br`, e o `moodpost-site.moodpost-site.workers.dev` segue existindo só como endereço de teste, com `noindex` posto pelo Worker (`src/worker.ts`). O Google Analytics 4 está no site (`.env.production`), só depois do Aceitar. A política de privacidade do site está em `/privacidade`, lida de `docs/privacidade.md`. **Como o Worker é o mesmo, `npm run deploy` publica direto no domínio:** só faça deploy com o "ok" do Jurgen. O que falta é de painel e de aparelho (lista em `docs/levantamento.md`, seção 8 e "Pendências depois do dia de pôr no ar"): o teste no Samsung e no iPhone, as conferências do GA4 e o Search Console. Domínio, DNS, rotas e regras da conta são do Jurgen: não mexa neles.

A ordem combinada (os passos de construção de 1 a 4 estão feitos; o trabalho agora é manter e melhorar o que está no ar):

1. Os desenhos do passeio, feitos no canvas de telas do planejamento e aprovados pelo Jurgen. A direção da abertura e das primeiras paradas foi aprovada em 11/12/2026 ("A direção aprovada", em `docs/ideias.md`); o roteiro completo, com o post, os números e o fim, foi aprovado no mesmo dia. A cópia do desenho aprovado está em `design/telas/trailer.dc.html` (leia o `design/telas/README.md`).
2. As regras de movimento do site (`docs/movimento.md`), aprovadas pelo Jurgen em 11/12/2026. Elas valem como regra: nenhum movimento entra no código fora da lista delas.
3. O levantamento técnico, em `docs/levantamento.md`, com as escolhas do Jurgen em 11/12/2026: Astro estático sem framework de interface, GSAP e ScrollTrigger com a versão fixada, o nome do fim em Canvas 2D, a Archivo hospedada no próprio site, a publicação no Cloudflare Workers com arquivos estáticos, só o tema escuro e nenhuma medição de visitas por enquanto (revisto em 15/12/2026: o Google Analytics 4 com o aviso de cookies; esse mesmo dia, o site foi ao ar).
4. Os passos de construção, na ordem do fim de `docs/levantamento.md`, um por vez.

Em cada passo: `git pull`, plano primeiro, espere o "ok" do Jurgen, implemente, teste e faça um commit ao fim.

## Como trabalhar com o Jurgen

- Explique as escolhas técnicas em linguagem simples, com os prós e contras de verdade, e deixe ele escolher.
- Prefira a solução mais simples que atende. Nada de biblioteca ou processo sem necessidade clara.
- Faça só o que o passo pede. Ideias fora do escopo vão para `docs/ideias.md`.
- Nenhuma chave, senha ou credencial no repositório.
