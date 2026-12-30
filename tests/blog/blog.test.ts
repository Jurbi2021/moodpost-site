// Os testes do blog que montam o site de verdade: cada cenário de `tests/blog/<cenario>/` vira um build do Astro
// (BLOG_PASTA troca a pasta dos artigos) e o HTML gerado é conferido. Os artigos de teste NUNCA ficam em
// `src/content/blog/`. Rode com `npm run teste:blog`.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { conferirBlog } from '../../src/scripts/blog-conferir.ts';
import type { Contrato } from '../../src/scripts/blog-regras.ts';

const raiz = fileURLToPath(new URL('../..', import.meta.url));
const contrato = JSON.parse(readFileSync(join(raiz, 'moodpost.json'), 'utf8')) as Contrato;
const gaId = /PUBLIC_GA_ID=(\S+)/.exec(readFileSync(join(raiz, '.env.production'), 'utf8'))?.[1] ?? '';

const saidas = mkdtempSync(join(tmpdir(), 'moodpost-blog-'));

function montar(cenario: string): { ok: boolean; saida: string; log: string } {
  const saida = join(saidas, cenario);
  try {
    const log = execFileSync('npx', ['astro', 'build', '--outDir', saida], {
      cwd: raiz,
      env: { ...process.env, BLOG_PASTA: `tests/blog/${cenario}` },
      encoding: 'utf8',
      stdio: 'pipe',
    });
    return { ok: true, saida, log };
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string };
    return { ok: false, saida, log: `${err.stdout ?? ''}\n${err.stderr ?? ''}` };
  }
}
const ler = (saida: string, caminho: string) => readFileSync(join(saida, caminho), 'utf8');
/** O texto do artigo (sem o cabeçalho, o aviso de cookies e os scripts do site). */
const corpo = (html: string) => /<div class="corpo">([\s\S]*?)<\/div><\/article>/.exec(html)?.[1] ?? '';

test('o GA4 continua no build de produção', () => {
  assert.match(gaId, /^G-[A-Z0-9]+$/, '.env.production precisa ter o PUBLIC_GA_ID');
});

// ---------------------------------------------------------------------------------------------------------------
// completo: título, subtítulo, listas, link, imagem, GIF, capa sem texto alternativo, imagem sem texto alternativo
// e imagem relativa gravada como o Moodpost grava (./2-ab12cd34.webp). Tudo com o build passando.
// ---------------------------------------------------------------------------------------------------------------
{
  let r: ReturnType<typeof montar>;
  before(() => {
    r = montar('completo');
  });

  test('completo: o build passa e gera a lista, os artigos, o sitemap e o RSS', () => {
    assert.equal(r.ok, true, r.log);
    for (const f of ['blog/index.html', 'blog/artigo-completo/index.html', 'blog/capa-sem-alt/index.html', 'blog/imagem-sem-alt/index.html', 'blog/rss.xml', 'sitemap.xml']) {
      assert.ok(existsSync(join(r.saida, f)), f);
    }
    const lista = ler(r.saida, 'blog/index.html');
    // o mais novo é o destaque e os três seguintes, os cards; cada um é um link só
    const pecas = [...lista.matchAll(/<article class="(destaque|card)"[\s\S]*?<\/article>/g)];
    assert.deepEqual(pecas.map((m) => m[1]), ['destaque', 'card', 'card', 'card']);
    for (const [html] of pecas) assert.equal((html.match(/<a /g) ?? []).length, 1);
    assert.doesNotMatch(lista, /name="robots" content="noindex"/);
    assert.ok(lista.indexOf('Um artigo com tudo') < lista.indexOf('Uma capa sem') && lista.indexOf('Uma capa sem') < lista.indexOf('Uma imagem sem') && lista.indexOf('Uma imagem sem') < lista.indexOf('O quarto artigo'), 'do mais novo ao mais antigo');
  });

  test('completo: título, subtítulo, listas, link e citação viram HTML semântico', () => {
    const h = ler(r.saida, 'blog/artigo-completo/index.html');
    assert.match(h, /<h1>Um artigo com tudo: do plano ao post<\/h1>/);
    const c = corpo(h);
    assert.match(c, /<h2 id="[^"]+">Um subtítulo<\/h2>/);
    assert.match(c, /<h3 id="[^"]+">Um subtítulo menor<\/h3>/);
    assert.match(c, /<ul>[\s\S]*<li>primeiro item<\/li>[\s\S]*<\/ul>/);
    assert.match(c, /<ol>[\s\S]*<li>passo um<\/li>[\s\S]*<\/ol>/);
    assert.match(c, /<a href="https:\/\/moodpost\.com\.br\/privacidade\/" rel="noopener noreferrer">um link<\/a>/);
    assert.match(c, /<a href="\/privacidade\/">link do site<\/a>/);
    assert.match(c, /<a href="#um-subtitulo">âncora<\/a>/);
    assert.match(c, /<blockquote>/);
    assert.match(c, /<strong>negrito<\/strong>/);
    assert.match(h, /<main class="blog"><article>/);
  });

  test('completo: a pontuação sai como foi escrita (sem traço, aspas curvas nem reticências automáticas)', () => {
    const c = corpo(ler(r.saida, 'blog/artigo-completo/index.html'));
    assert.match(c, /Moodpost -- um agendador/);
    assert.match(c, /"aspas retas" e 'aspas simples'/);
    assert.match(c, /três pontos\.\.\./);
    assert.doesNotMatch(c, /[\u201c\u201d\u2018\u2019\u2013\u2014\u2026]/);
  });

  test('completo: as duas datas aparecem, e a atualização só quando existe', () => {
    const h = ler(r.saida, 'blog/artigo-completo/index.html');
    assert.match(h, /<time datetime="2026-12-20T15:00:00.000Z">20 de dezembro de 2026<\/time>/);
    // sem o ano: é o mesmo ano da publicação
    assert.match(h, /Atualizado em <time datetime="2026-12-21T13:30:00.000Z">21 de dezembro<\/time>/);
    assert.doesNotMatch(ler(r.saida, 'blog/capa-sem-alt/index.html'), /Atualizado em/);
  });

  test('completo: a imagem e o GIF saem otimizados pelo Astro, e o GIF continua animado', async () => {
    const c = corpo(ler(r.saida, 'blog/artigo-completo/index.html'));
    const srcs = [...c.matchAll(/<img[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(srcs.length, 2);
    for (const s of srcs) assert.match(s, /^\/_astro\/[^/]+\.webp$/, s);
    assert.match(c, /alt="Um retângulo marrom, a foto do artigo\."/);
    assert.match(c, /alt="Uma animação de teste com quadros que mudam\."/);
    const gif = srcs.find((s) => s.includes('animacao'))!;
    const meta = await sharp(join(r.saida, gif), { animated: true }).metadata();
    assert.equal(meta.format, 'webp');
    assert.ok((meta.pages ?? 1) > 1, `o GIF virou WebP com ${meta.pages} quadro(s)`);
  });

  test('completo: o SEO (canonical, og:image da capa, article, JSON-LD e RSS)', () => {
    const h = ler(r.saida, 'blog/artigo-completo/index.html');
    assert.match(h, /<link rel="canonical" href="https:\/\/moodpost\.com\.br\/blog\/artigo-completo\/">/);
    assert.match(h, /<meta property="og:type" content="article">/);
    assert.match(h, /<meta property="og:image" content="https:\/\/moodpost\.com\.br\/_astro\/capa\.[^"]+\.jpg">/);
    assert.match(h, /<meta property="og:image:width" content="1200">/);
    assert.match(h, /<meta property="og:image:height" content="630">/);
    assert.match(h, /<meta property="og:image:alt" content="Um retângulo azul, a capa do artigo de teste\.">/);
    assert.match(h, /<meta name="twitter:card" content="summary_large_image">/);
    assert.match(h, /<meta name="description" content="Um artigo de teste com título/);
    const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(h)![1]);
    assert.equal(ld['@type'], 'BlogPosting');
    assert.equal(ld.datePublished, '2026-12-20T15:00:00.000Z');
    assert.equal(ld.dateModified, '2026-12-21T13:30:00.000Z');
    const og = /og:image" content="https:\/\/moodpost\.com\.br(\/_astro\/[^"]+\.jpg)"/.exec(h)![1];
    assert.ok(existsSync(join(r.saida, og)), 'a imagem de compartilhamento existe');
    const rss = ler(r.saida, 'blog/rss.xml');
    assert.equal((rss.match(/<item>/g) ?? []).length, 4);
    assert.match(rss, /<link>https:\/\/moodpost\.com\.br\/blog\/artigo-completo\/<\/link>/);
    assert.match(ler(r.saida, 'blog/index.html'), /rel="alternate" type="application\/rss\+xml"/);
  });

  test('completo: o sitemap lista os artigos com lastmod, mantendo a / e a /privacidade/', () => {
    const s = ler(r.saida, 'sitemap.xml');
    assert.match(s, /<loc>https:\/\/moodpost\.com\.br\/<\/loc><\/url>/);
    assert.match(s, /<loc>https:\/\/moodpost\.com\.br\/privacidade\/<\/loc><\/url>/);
    assert.match(s, /<loc>https:\/\/moodpost\.com\.br\/blog\/<\/loc><lastmod>/);
    assert.match(s, /<loc>https:\/\/moodpost\.com\.br\/blog\/artigo-completo\/<\/loc><lastmod>2026-12-21T13:30:00.000Z<\/lastmod>/);
    // as três fixas, os artigos e as categorias que têm artigo
    const categorias = [...s.matchAll(/blog\/categoria\/([a-z-]+)\/<\/loc><lastmod>/g)].map((m) => m[1]);
    assert.ok(categorias.length >= 1);
    assert.equal((s.match(/<url>/g) ?? []).length, 7 + categorias.length);
    for (const id of categorias) assert.ok(existsSync(join(r.saida, `blog/categoria/${id}/index.html`)), id);
    assert.doesNotMatch(s, /404/);
  });

  test('completo: capa sem coverAlt passa, com a capa sem descrição', () => {
    const h = ler(r.saida, 'blog/capa-sem-alt/index.html');
    const capa = /<figure class="capa">([\s\S]*?)<\/figure>/.exec(h)![1];
    assert.match(capa, /<img [^>]*\balt(="")?[ >]/, 'alt vazio');
    assert.doesNotMatch(capa, /alt="[^"]+"/);
    assert.doesNotMatch(h, /og:image:alt" content="[^"]+"/);
  });

  test('completo: imagem relativa gravada como o Moodpost grava (./2-ab12cd34.webp) é otimizada', () => {
    const c = corpo(ler(r.saida, 'blog/capa-sem-alt/index.html'));
    const m = /<img[^>]*\bsrc="([^"]+)"/.exec(c);
    assert.ok(m, 'a imagem está na página');
    assert.match(m[1], /^\/_astro\/2-ab12cd34\.[^/]+\.webp$/);
    assert.ok(existsSync(join(r.saida, m[1])));
  });

  test('completo: imagem sem texto alternativo passa, e o HTML sai com alt vazio', () => {
    const c = corpo(ler(r.saida, 'blog/imagem-sem-alt/index.html'));
    const img = /<img[^>]*>/.exec(c)?.[0] ?? '';
    assert.ok(img, 'a imagem está na página');
    assert.match(img, /\balt(="")?[ >]/);
    assert.doesNotMatch(img, /alt="[^"]+"/);
    assert.match(img, /src="\/_astro\/1-aa11bb22\./);
  });

  test('completo: a página de erro do blog responde de blog/404.html, com a frase e os três artigos mais recentes', () => {
    assert.ok(existsSync(join(r.saida, 'blog/404.html')), 'blog/404.html existe (a Cloudflare o usa para os endereços de /blog/)');
    assert.ok(!existsSync(join(r.saida, 'blog/404')), 'não sobra /blog/404/ como página');
    const h = ler(r.saida, 'blog/404.html');
    assert.match(h, /<h1>Artigo não encontrado<\/h1>/);
    assert.match(h, /Esse endereço não existe, ou o artigo mudou de lugar\./);
    const links = [...h.matchAll(/<a class="linha" href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(links, ['/blog/artigo-completo/', '/blog/capa-sem-alt/', '/blog/imagem-sem-alt/'], 'só os três mais recentes');
    assert.ok(!h.includes('artigo-mais-antigo'), 'o quarto não aparece');
    assert.match(h, /<a class="botao" href="\/blog\/"[^>]*>Ver todos os artigos<\/a>/);
    assert.match(h, /<meta name="robots" content="noindex">/);
    assert.doesNotMatch(h, /rel="canonical"/);
  });

  test('completo: a 404 do resto do site não muda', () => {
    const h = ler(r.saida, '404.html');
    assert.match(h, /Página não encontrada/);
    assert.match(h, /Voltar ao início/);
    assert.doesNotMatch(h, /Artigo não encontrado/);
    assert.ok(!ler(r.saida, 'privacidade/index.html').includes('Artigo não encontrado'));
  });

  test('completo: a conferência acha 0 erros e os 2 avisos esperados', () => {
    const c = conferirBlog(raiz, contrato, 'tests/blog/completo');
    assert.deepEqual(c.erros, []);
    assert.equal(c.avisos.length, 2);
    assert.match(c.avisos.join('\n'), /coverAlt/);
    assert.match(c.avisos.join('\n'), /sem texto alternativo/);
  });

  test('completo: o GA4 continua na página inicial e na privacidade', () => {
    for (const f of ['index.html', 'privacidade/index.html']) assert.ok(ler(r.saida, f).includes(gaId), f);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// hostil: nada de HTML cru, script, link javascript:, imagem remota nem título que feche o <script>.
// ---------------------------------------------------------------------------------------------------------------
{
  let r: ReturnType<typeof montar>;
  before(() => {
    r = montar('hostil');
  });

  test('hostil: o build passa e nada perigoso chega ao texto da página', () => {
    assert.equal(r.ok, true, r.log);
    const h = ler(r.saida, 'blog/texto-hostil/index.html');
    const c = corpo(h);
    assert.ok(c.length > 100, 'o texto está na página');
    for (const ruim of ['<script', '<iframe', '<img src="https://evil', 'onerror', 'onclick', 'data:text', 'evil.example', '<!--', '//evil', '/etc/passwd', '../outro', '<div']) {
      assert.ok(!c.includes(ruim), `o texto não pode ter ${ruim}`);
    }
    assert.doesNotMatch(c, /(href|src)="\s*(javascript|data|vbscript):/i, 'nenhum href ou src com esquema perigoso');
    assert.doesNotMatch(c, /<img/, 'as imagens proibidas somem');
    assert.doesNotMatch(c, /<a [^>]*href="(?!https?:\/\/|\/(?!\/)|#)/, 'todo link é http, https, âncora ou caminho do site');
  });

  test('hostil: os links bons ficam, e os maus perdem o link mas mantêm o texto', () => {
    const c = corpo(ler(r.saida, 'blog/texto-hostil/index.html'));
    assert.match(c, /<a href="https:\/\/example\.com\/ok" rel="noopener noreferrer">link bom<\/a>/);
    assert.match(c, /<a href="\/blog\/">do site<\/a>/);
    assert.match(c, /<a href="#topo">âncora<\/a>/);
    for (const texto of ['link javascript', 'entidade', 'protocolo relativo', 'dados', 'mailto', 'por referência']) assert.ok(c.includes(texto), texto);
  });

  test('hostil: o título e a descrição não escapam do <title>, do <meta> nem do JSON-LD', () => {
    const h = ler(r.saida, 'blog/texto-hostil/index.html');
    // Fora dos valores de atributo (onde `<` é só texto), o título não pode abrir nem fechar tag nenhuma.
    const semAtributos = h.replace(/="[^"]*"/g, '=""');
    assert.ok(!semAtributos.includes('</script><script>alert(1)'), 'o título não fecha o <script>');
    assert.ok(!/<script[^>]*>\s*alert/.test(semAtributos), 'o título não vira script');
    assert.match(h, /<title>Hostil &lt;\/script&gt;/);
    const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(h)![1]);
    assert.equal(ld.headline, 'Hostil </script><script>alert(1)</script> "aspas" -- fim');
    const scripts = [...h.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
    assert.ok(scripts.every((s) => !s.includes('alert')), 'nenhum <script> a mais');
    assert.match(ler(r.saida, 'blog/rss.xml'), /Hostil &lt;\/script&gt;/);
  });

  test('hostil: a conferência avisa (HTML, links e imagens) e não dá erro', () => {
    const c = conferirBlog(raiz, contrato, 'tests/blog/hostil');
    assert.deepEqual(c.erros, []);
    const t = c.avisos.join('\n');
    assert.match(t, /HTML cru/);
    assert.match(t, /link não aceito/);
    assert.match(t, /imagem fora da pasta/);
    assert.match(t, /imagem por referência/);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// resumo longo: título, descrição e coverAlt acima do recomendado passam (só avisam), sem derrubar o build.
// ---------------------------------------------------------------------------------------------------------------
test('resumo longo: o build do site inteiro passa, o texto vai ao ar inteiro e a conferência só avisa', () => {
  const r = montar('resumo-longo');
  assert.equal(r.ok, true, r.log);
  const h = ler(r.saida, 'blog/resumo-longo/index.html');
  assert.match(h, /<title>(Um título bem longo ?)+ \| Entre nós<\/title>/);
  const descricao = /<meta name="description" content="([^"]*)"/.exec(h)![1];
  assert.ok(descricao.length > 300, `a descrição de ${descricao.length} caracteres vai inteira`);
  assert.ok(/<h1>(Um título bem longo ?)+<\/h1>/.test(h));
  assert.match(h, /<meta property="og:image:alt" content="Um texto alternativo da capa longo demais/);
  const c = conferirBlog(raiz, contrato, 'tests/blog/resumo-longo');
  assert.deepEqual(c.erros, []);
  assert.equal(c.avisos.length, 3);
  assert.match(c.avisos.join('\n'), /"title" tem 259 caracteres/);
  assert.match(c.avisos.join('\n'), /"description" tem 369 caracteres/);
  assert.match(c.avisos.join('\n'), /"coverAlt" tem 332 caracteres/);
});

// ---------------------------------------------------------------------------------------------------------------
// campo errado: derruba o build, de propósito.
// ---------------------------------------------------------------------------------------------------------------
test('campo errado derruba o build, e a mensagem diz qual', () => {
  const r = montar('campo-errado');
  assert.equal(r.ok, false);
  assert.match(r.log, /campo-errado/);
  assert.match(r.log, /category|campo-novo/);
  const c = conferirBlog(raiz, contrato, 'tests/blog/campo-errado');
  assert.ok(c.erros.length >= 2);
  assert.match(c.erros.join('\n'), /category/);
  assert.match(c.erros.join('\n'), /campo-novo/);
});

test('coverAlt sem cover é erro (e derruba o build)', () => {
  const r = montar('alt-sem-capa');
  assert.equal(r.ok, false);
  assert.match(r.log, /coverAlt/);
  assert.match(conferirBlog(raiz, contrato, 'tests/blog/alt-sem-capa').erros.join('\n'), /coverAlt/);
});

// ---------------------------------------------------------------------------------------------------------------
// vazio: o build passa, sem artigo.
// ---------------------------------------------------------------------------------------------------------------
{
  let r: ReturnType<typeof montar>;
  before(() => {
    r = montar('vazio');
  });

  test('blog vazio: o build passa, a /blog/ existe, fora dos buscadores e do sitemap', () => {
    assert.equal(r.ok, true, r.log);
    const h = ler(r.saida, 'blog/index.html');
    assert.match(h, /<meta name="robots" content="noindex">/);
    assert.doesNotMatch(h, /rel="canonical"/);
    assert.match(h, /Ainda não há artigos/);
    const titulo = 'Blog Entre nós: conteúdo e planejamento | Moodpost';
    const frase = 'O que postar, como e por quê.';
    const apoio = 'A rotina de quem planeja, publica e quer ver o conteúdo gerar resultado.';
    const descricao = `${frase} ${apoio}`;
    assert.ok(h.includes(`<title>${titulo}</title>`));
    assert.ok(h.includes(`<meta property="og:title" content="${titulo}">`));
    assert.ok(h.includes(`<meta name="description" content="${descricao}">`), 'a descrição da /blog/ não é a de produto');
    assert.ok(h.includes(`<meta property="og:description" content="${descricao}">`));
    // na página, a frase e o texto ao lado, sem repetir a frase
    const corpo = h.slice(h.indexOf('<body'));
    assert.equal(corpo.split(frase).length - 1, 1, 'a frase aparece uma vez só');
    assert.equal(corpo.split(apoio).length - 1, 1);
    const feed = ler(r.saida, 'blog/rss.xml');
    assert.ok(feed.includes(`<description>${descricao}</description>`), 'a do RSS também');
    assert.ok(feed.includes('<title>Entre nós, o blog do Moodpost</title>'), 'o RSS tem o nome dele');
    assert.equal((h.match(/<article>/g) ?? []).length, 0);
    const s = ler(r.saida, 'sitemap.xml');
    assert.doesNotMatch(s, /\/blog\//);
    assert.equal((s.match(/<url>/g) ?? []).length, 2);
    const rss = ler(r.saida, 'blog/rss.xml');
    assert.doesNotMatch(rss, /<item>/);
    assert.match(rss, /<\/rss>/);
    assert.deepEqual(readdirSync(join(r.saida, 'blog')).sort(), ['404.html', 'index.html', 'rss.xml']);
  });

  test('blog vazio: a página de erro do blog tem só a frase e o link para a página inicial', () => {
    const h = ler(r.saida, 'blog/404.html');
    assert.match(h, /<h1>Artigo não encontrado<\/h1>/);
    assert.match(h, /Esse endereço não existe, ou o artigo mudou de lugar\./);
    assert.match(h, /<a class="botao" href="\/"[^>]*>Voltar ao início<\/a>/);
    assert.doesNotMatch(h, /class="linha"|Ver todos os artigos|<ul/);
    assert.match(h, /<meta name="robots" content="noindex">/);
    assert.ok(!existsSync(join(r.saida, 'blog/404')));
  });

  test('blog vazio: a página inicial, a /privacidade/, o canonical e o GA4 continuam certos', () => {
    assert.match(ler(r.saida, 'index.html'), /<link rel="canonical" href="https:\/\/moodpost\.com\.br\/">/);
    assert.match(ler(r.saida, 'privacidade/index.html'), /<link rel="canonical" href="https:\/\/moodpost\.com\.br\/privacidade\/">/);
    assert.doesNotMatch(ler(r.saida, '404.html'), /rel="canonical"/);
    for (const f of ['index.html', 'privacidade/index.html']) assert.ok(ler(r.saida, f).includes(gaId), f);
  });

  test('blog vazio: a página inicial do site declara o WebSite e a Organization (JSON-LD), e só ela', () => {
    const h = ler(r.saida, 'index.html');
    const blocos = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.equal(blocos.length, 1);
    const j = JSON.parse(blocos[0][1]);
    const [site, org] = j['@graph'];
    assert.equal(site['@id'], 'https://moodpost.com.br/#website');
    assert.equal(site.name, 'Moodpost');
    assert.equal(org['@id'], 'https://moodpost.com.br/#organization');
    assert.equal(org.logo.url, 'https://moodpost.com.br/apple-touch-icon.png');
    assert.deepEqual(org.sameAs, [
      'https://www.instagram.com/moodpost.oficial/',
      'https://www.threads.com/@moodpost.oficial',
      'https://www.linkedin.com/company/moodpost/',
    ]);
    assert.doesNotMatch(ler(r.saida, 'privacidade/index.html'), /application\/ld\+json/);
    assert.doesNotMatch(h, /name="author"/);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// vitrine: os oito artigos de exemplo do `npm run ver:blog`. Aqui também se guarda a separação: o blog não carrega
// o CSS nem o script do trailer, e o trailer não carrega nada do blog.
// ---------------------------------------------------------------------------------------------------------------
{
  let r: ReturnType<typeof montar>;
  before(() => {
    r = montar('vitrine');
  });

  /** Tudo o que a página traz de CSS e de JavaScript: o que está dentro do HTML e o que ela liga (com os imports). */
  function carregado(saida: string, pagina: string): { css: string; js: string } {
    const h = ler(saida, pagina);
    let css = [...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    for (const m of h.matchAll(/<link rel="stylesheet" href="\/([^"]+)"/g)) css += ler(saida, m[1]);
    let js = [...h.matchAll(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
    const fila = [...h.matchAll(/<script[^>]*src="\/([^"]+)"/g)].map((m) => m[1]);
    const vistos = new Set<string>();
    while (fila.length) {
      const arquivo = fila.pop()!;
      if (vistos.has(arquivo)) continue;
      vistos.add(arquivo);
      const texto = ler(saida, arquivo);
      js += `\n/* ${arquivo} */\n${texto}`;
      for (const m of texto.matchAll(/(?:from|import\()\s*["']\.\/([^"']+\.js)["']/g)) fila.push(`_astro/${m[1]}`);
    }
    return { css, js };
  }

  test('vitrine: o build passa com os oito artigos', () => {
    assert.equal(r.ok, true, r.log);
    assert.equal(readdirSync(join(r.saida, 'blog'), { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(r.saida, 'blog', d.name, 'index.html'))).length, 8);
  });

  test('o blog não carrega o CSS nem o script do trailer', () => {
    for (const pagina of ['blog/index.html', 'blog/cinco-formatos-de-post-para-testar-em-janeiro/index.html', 'blog/404.html']) {
      const { css, js } = carregado(r.saida, pagina);
      assert.match(css, /\.rodape/, pagina);
      assert.doesNotMatch(css, /\.secao|\.cena\b|\.passeio|\.cor-mergulho|html\.camera|--t-chrome/, pagina);
      assert.doesNotMatch(js, /ScrollTrigger|gsap|js-abertura'\s*,|'camera'/, pagina);
    }
  });

  test('o trailer continua com o que é dele, e não carrega nada do blog', () => {
    const { css, js } = carregado(r.saida, 'index.html');
    assert.match(css, /html\.camera/);
    assert.match(js, /classList\.add\('js-abertura', 'camera'\)/);
    assert.match(js, /ScrollTrigger/);
    assert.doesNotMatch(css, /\.rodape|\.do-blog|\.blog\b/);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// a página do artigo: o que o app e o leitor precisam dela.
// ---------------------------------------------------------------------------------------------------------------
{
  let r: ReturnType<typeof montar>;
  let h = '';
  before(() => {
    r = montar('vitrine');
    h = ler(r.saida, 'blog/cinco-formatos-de-post-para-testar-em-janeiro/index.html');
  });

  test('artigo: o texto fica sozinho no elemento de classe "corpo"', () => {
    assert.match(h, /<main class="blog"><article>/);
    const c = corpo(h);
    assert.match(c, /Janeiro é um mês bom para experimentar\./);
    for (const fora of ['Continue lendo', 'criador do Moodpost', 'Neste artigo']) assert.ok(!c.includes(fora), fora);
  });

  test('artigo: o autor, o tempo de leitura e o "Atualizado em" sem o ano repetido', () => {
    assert.match(h, /Por <a href="https:\/\/www\.linkedin\.com\/in\/jurgen-bergallo\/"[^>]*>Jürgen<\/a>, criador do Moodpost/);
    const linha = /<span class="quando">([\s\S]*?)<\/p>/.exec(h)![1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    assert.equal(linha, '4 de janeiro de 2027 · Atualizado em 11 de janeiro · 2 min de leitura');
  });

  test('artigo: o parágrafo "No Moodpost:" vira um aside logo depois do parágrafo de cima', () => {
    const c = corpo(h);
    assert.equal((c.match(/<aside class="nota" aria-label="No Moodpost">/g) ?? []).length, 2);
    assert.match(c, /<div class="com-nota"><p>Publique cada formato[^<]*<\/p><aside class="nota"/);
    assert.ok(!c.includes('No Moodpost:'), 'o começo vira o título da nota');
    const texto = /<p class="nota-texto">([\s\S]*?)<\/p>/g;
    const [, segunda] = [...c.matchAll(texto)].map((m) => m[1]);
    assert.match(segunda, /^O <a href="\/blog\/">Desempenho<\/a> guarda .* <em>a um clique<\/em>\.$/);
  });

  test('artigo: o índice aparece com três seções ou mais, com os links para elas', () => {
    const indice = /<nav class="indice"[\s\S]*?<\/nav>/.exec(h)![0];
    const links = [...indice.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    assert.equal(links.length, 6);
    for (const id of links) assert.ok(corpo(h).includes(`id="${id}"`), id);
    assert.doesNotMatch(ler(r.saida, 'blog/carrossel-ou-video-curto/index.html'), /class="indice"/);
  });

  test('artigo: "Continue lendo" traz três, primeiro da mesma categoria, sem o próprio', () => {
    const s = /<section class="continue">[\s\S]*?<\/section>/.exec(h)![0];
    const links = [...s.matchAll(/href="\/blog\/([^/"]+)\/"/g)].map((m) => m[1]);
    assert.deepEqual(links, ['carrossel-ou-video-curto', 'o-que-postar-quando-nada-aconteceu-na-semana', 'um-mes-de-posts-planejado-em-uma-tarde']);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// o link do blog no cabeçalho do site principal: só quando há um artigo no ar.
// ---------------------------------------------------------------------------------------------------------------
const PAGINAS_DO_SITE = ['index.html', 'privacidade/index.html'];
const cabecalho = (html: string) => /<header class="cabecalho[\s\S]*?<\/header>/.exec(html)![0];

test('um artigo: o site principal mostra "Blog Entre nós" depois do "Em breve"', () => {
  const r = montar('um');
  assert.equal(r.ok, true, r.log);
  for (const p of PAGINAS_DO_SITE) {
    const c = cabecalho(ler(r.saida, p));
    assert.match(c, /Em breve<\/span>\s*<a class="ao-blog" href="\/blog\/"><span class="antes">Blog<\/span> Entre nós<\/a>/, p);
  }
});

test('zero artigos: o cabeçalho do site principal fica como antes, e o do blog tem o nome', () => {
  const r = montar('vazio');
  for (const p of PAGINAS_DO_SITE) {
    const c = cabecalho(ler(r.saida, p));
    assert.match(c, /Em breve/, p);
    assert.doesNotMatch(c, /\/blog\//, p);
  }
  const c = cabecalho(ler(r.saida, 'blog/index.html'));
  assert.match(c, /<a class="ao-blog atual" href="\/blog\/"><span class="antes">Blog<\/span> Entre nós<\/a>/);
  assert.doesNotMatch(c, /Em breve/);
});

// ---------------------------------------------------------------------------------------------------------------
// o cursor: cada etiqueta leva o seu desenho, sem script, e cada card tem as duas portas.
// ---------------------------------------------------------------------------------------------------------------
test('vitrine: cada etiqueta tem o desenho dela e cada card, as duas portas', () => {
  const r = montar('vitrine');
  assert.equal(r.ok, true, r.log);
  const lista = ler(r.saida, 'blog/index.html');
  const nav = /<nav class="categorias"[\s\S]*?<\/nav>/.exec(lista)![0];
  assert.equal((nav.match(/<a /g) ?? []).length, 7);
  assert.equal((nav.match(/class="assunto" aria-hidden="true"/g) ?? []).length, 7);
  assert.doesNotMatch(nav, /\{[a-z]|<script/);
  for (const [card] of lista.matchAll(/<article class="card"[\s\S]*?<\/article>/g)) {
    assert.match(card, /porta entrada/);
    assert.match(card, /porta saida/);
  }
  // a fileira: o script vem logo depois dela, na inicial e nas categorias; no toque, ela rola e esmaece
  for (const pagina of [lista, ler(r.saida, 'blog/categoria/formatos/index.html')]) {
    assert.match(pagina, /<\/nav>\s*<script>\s*\(\(\) => \{\s*const fileira/);
  }
  const css = readdirSync(join(r.saida, '_astro')).filter((n) => n.startsWith('blog-inicio') && n.endsWith('.css'));
  const estilo = css.map((n) => ler(r.saida, `_astro/${n}`)).join('');
  assert.match(estilo, /@media \(pointer:coarse\)\{\.categorias\{[^}]*animation-timeline:scroll\(self inline\)/);
});

// ---------------------------------------------------------------------------------------------------------------
// as categorias e a imagem de compartilhamento de quem não tem capa.
// ---------------------------------------------------------------------------------------------------------------
test('vitrine: cada categoria com artigo tem a sua página, só com os artigos dela', () => {
  const r = montar('vitrine');
  assert.equal(r.ok, true, r.log);
  assert.match(ler(r.saida, 'blog/categoria/formatos/index.html'), /<title>Formatos \| Entre nós<\/title>/);
  const h = ler(r.saida, 'blog/categoria/formatos/index.html');
  assert.match(h, /<link rel="canonical" href="https:\/\/moodpost\.com\.br\/blog\/categoria\/formatos\/">/);
  assert.match(h, /<h1[^>]*>Formatos<\/h1>\s*<p[^>]*>Carrossel, vídeo, texto, imagem: qual usar e como montar\.<\/p>/);
  assert.match(h, /<a href="\/blog\/categoria\/formatos\/" class="aberta" aria-current="page"/);
  const artigos = [...h.matchAll(/<a (?:class="linha" )?href="\/blog\/(?!categoria)([a-z0-9-]+)\/"/g)].map((m) => m[1]);
  assert.deepEqual(artigos, ['cinco-formatos-de-post-para-testar-em-janeiro', 'carrossel-ou-video-curto']);
  assert.ok(!existsSync(join(r.saida, 'blog/categoria/receitas')));
});

test('vitrine: sem capa, a imagem de compartilhamento é o desenho da categoria, com a cor dela', async () => {
  const r = montar('vitrine');
  const h = ler(r.saida, 'blog/cinco-formatos-de-post-para-testar-em-janeiro/index.html');
  const og = /og:image" content="https:\/\/moodpost\.com\.br\/(og\/blog-formatos-[01]\.jpg)"/.exec(h)![1];
  const { data, info } = await sharp(join(r.saida, og)).raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [1200, 630]);
  const cor = /--type-image: #([0-9A-Fa-f]{6});/.exec(readFileSync(join(raiz, 'src/styles/tokens.css'), 'utf8'))![1];
  const i = (8 * info.width + 8) * info.channels;
  [0, 1, 2].forEach((c) => assert.ok(Math.abs(data[i + c] - parseInt(cor.slice(c * 2, c * 2 + 2), 16)) <= 6, `canal ${c}`));
  assert.equal(readdirSync(join(r.saida, 'og')).length, 11);
});

test('um artigo: só a categoria dele tem página', () => {
  const r = montar('um');
  assert.equal(readdirSync(join(r.saida, 'blog/categoria')).length, 1);
});

// ---------------------------------------------------------------------------------------------------------------
// os movimentos: a passagem entre páginas só no blog, e nada escondido no HTML.
// ---------------------------------------------------------------------------------------------------------------
test('vitrine: o mergulho é só das páginas do blog, e o artigo diz a cor de que a capa se enche', () => {
  const r = montar('vitrine');
  const artigo = 'blog/cinco-formatos-de-post-para-testar-em-janeiro/index.html';
  for (const p of ['blog/index.html', 'blog/categoria/formatos/index.html', 'blog/404.html', artigo]) {
    assert.match(ler(r.saida, p), /@view-transition\s*\{\s*navigation: auto;/, p);
  }
  for (const p of ['index.html', 'privacidade/index.html', '404.html']) assert.doesNotMatch(ler(r.saida, p), /view-transition/, p);
  const h = ler(r.saida, artigo);
  assert.match(h, /:root \{ --mergulho: var\(--type-image\); \}/);
  // a linha do topo existe só no artigo com índice, e as notas saem inteiras no HTML
  assert.match(h, /<div class="progresso" aria-hidden="true"/);
  assert.doesNotMatch(h, /class="nota[^"]*espera/);
});

// ---------------------------------------------------------------------------------------------------------------
// títulos, seoTitle, autor, tom do texto e nota com vírgula (25/12/2026).
// ---------------------------------------------------------------------------------------------------------------
{
  let r: ReturnType<typeof montar>;
  before(() => {
    r = montar('titulos');
  });
  const meta = (h: string, atributo: string, nome: string) => new RegExp(`<meta ${atributo}="${nome}" content="([^"]*)"`).exec(h)?.[1];
  const ldDe = (h: string) => JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(h)![1]);

  test('títulos: o build passa, e a conferência só avisa das três notas (com vírgula e dois pontos), sem aviso de seoTitle', () => {
    assert.equal(r.ok, true, r.log);
    const c = conferirBlog(raiz, contrato, 'tests/blog/titulos');
    assert.deepEqual(c.erros, []);
    assert.equal(c.avisos.length, 1);
    assert.match(c.avisos[0], /3 notas "No Moodpost"/);
  });

  test('títulos: com seoTitle, o <title> usa ele e o card das redes usa o título, os dois com "| Entre nós"', () => {
    const h = ler(r.saida, 'blog/com-seo-title/index.html');
    assert.match(h, /<title>Planilha de posts: como organizar o mês \| Entre nós<\/title>/);
    const titulo = 'Por que a planilha trava quem cria sozinho e como organizar o mês | Entre nós';
    assert.equal(meta(h, 'property', 'og:title'), titulo);
    assert.equal(meta(h, 'name', 'twitter:title'), titulo);
    // o h1, o JSON-LD, o RSS e a lista usam o título puro
    assert.match(h, /<h1>Por que a planilha trava quem cria sozinho e como organizar o mês<\/h1>/);
    const ld = ldDe(h);
    assert.equal(ld.headline, 'Por que a planilha trava quem cria sozinho e como organizar o mês');
    assert.equal(ld.publisher['@id'], 'https://moodpost.com.br/#organization');
    assert.equal(ld.publisher.name, 'Moodpost');
    assert.ok(ld.publisher.logo.url.endsWith('/apple-touch-icon.png'));
    const rss = ler(r.saida, 'blog/rss.xml');
    assert.match(rss, /<title>Por que a planilha trava quem cria sozinho e como organizar o mês<\/title>/);
    assert.ok(!rss.includes('Planilha de posts:') && !rss.includes('| Entre nós'));
    const lista = ler(r.saida, 'blog/index.html');
    assert.ok(!lista.includes('Planilha de posts:'), 'a lista não usa o seoTitle');
    assert.ok(!lista.includes('| Entre nós'), 'a lista usa o título puro');
  });

  test('títulos: sem seoTitle, o <title> e o card usam o título, com "| Entre nós"', () => {
    const h = ler(r.saida, 'blog/sem-seo-title/index.html');
    const titulo = 'Cinco formatos de post para testar em janeiro | Entre nós';
    assert.ok(h.includes(`<title>${titulo}</title>`));
    assert.equal(meta(h, 'property', 'og:title'), titulo);
    assert.equal(meta(h, 'name', 'twitter:title'), titulo);
  });

  test('títulos: a categoria termina com "| Entre nós", e a página inicial do blog não muda', () => {
    const cat = ler(r.saida, 'blog/categoria/formatos/index.html');
    assert.match(cat, /<title>Formatos \| Entre nós<\/title>/);
    assert.equal(meta(cat, 'property', 'og:title'), 'Formatos | Entre nós');
    const inicio = ler(r.saida, 'blog/index.html');
    assert.match(inicio, /<title>Blog Entre nós: conteúdo e planejamento \| Moodpost<\/title>/);
    assert.equal(meta(inicio, 'property', 'og:title'), 'Blog Entre nós: conteúdo e planejamento | Moodpost');
  });

  test('autor: o <meta name="author"> só está nos artigos', () => {
    for (const a of ['com-seo-title', 'sem-seo-title']) assert.match(ler(r.saida, `blog/${a}/index.html`), /<meta name="author" content="Jürgen">/);
    for (const f of ['index.html', 'blog/index.html', 'blog/categoria/formatos/index.html', 'privacidade/index.html', 'blog/404.html']) {
      assert.doesNotMatch(ler(r.saida, f), /name="author"/, f);
    }
  });

  test('nota: a vírgula e os dois pontos viram nota, com a primeira letra maiúscula, e "No Moodpost você" fica comum', () => {
    const c = corpo(ler(r.saida, 'blog/com-seo-title/index.html'));
    const notas = [...c.matchAll(/<aside class="nota[^"]*" aria-label="No Moodpost">[\s\S]*?<p class="nota-texto">([\s\S]*?)<\/p><\/aside>/g)].map((m) => m[1]);
    assert.equal(notas.length, 3);
    assert.match(notas[0], /^É o planejamento de ideias que fica junto, com <strong>negrito<\/strong> dentro da nota e <code>código<\/code>\.$/);
    assert.match(notas[1], /^O <a href="\/blog\/">mês<\/a> inteiro cabe num canvas\.$/);
    assert.match(notas[2], /^Uma nota sem parágrafo antes fica sozinha\.$/);
    assert.ok(!/No Moodpost[,:]/.test(c), 'o começo vira o título da nota');
    assert.match(c, /<p>No Moodpost você agenda sem trocar de aba\.<\/p>/);
    assert.match(c, /<div class="com-nota"><p>Um parágrafo comum[^<]*<strong>negrito<\/strong>[\s\S]*?<\/p><aside class="nota"/);
    assert.match(c, /<aside class="nota solta"/);
  });

  test('tom do texto: o --text-reading vale no texto corrido, e não alcança a citação, a nota, o th nem o resto', () => {
    const tokens = readFileSync(join(raiz, 'src/styles/tokens.css'), 'utf8');
    assert.match(tokens.split('só do site, escrito à mão')[1] ?? '', /--text-reading: #CCCCD5;/, 'fica no bloco do fim, só do site');
    assert.ok(!readFileSync(join(raiz, 'marca/tokens.json'), 'utf8').includes('text-reading'));
    // o CSS que o build gerou
    const pasta = join(r.saida, '_astro');
    const css = readdirSync(pasta).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(pasta, f), 'utf8')).join('\n');
    const seletoresCom = (cor: string) =>
      [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => new RegExp(`(^|;)color:var\\(--${cor}\\)(;|$)`).test(m[2])).flatMap((m) => m[1].split(',').map((s) => s.trim()));
    const comTom = seletoresCom('text-reading');
    for (const dentro of ['.corpo>p', '.corpo>.com-nota>p', '.corpo>ul', '.corpo>ol', '.corpo td']) assert.ok(comTom.includes(dentro), dentro);
    assert.equal(comTom.length, 5, comTom.join(' | '));
    for (const s of seletoresCom('text')) {
      // quem devolve o --text ao negrito e ao código é só o texto corrido: a citação e a nota ficam de fora
      if (/strong|code/.test(s) && s.includes('.corpo')) assert.ok(comTom.some((t) => s.startsWith(t)), s);
    }
    assert.ok(seletoresCom('text-muted').includes('.corpo blockquote'), 'a citação continua em --text-muted');
    assert.ok(seletoresCom('text-muted').includes('.nota .nota-texto'), 'a nota continua em --text-muted');
    const c = corpo(ler(r.saida, 'blog/com-seo-title/index.html'));
    assert.match(c, /<blockquote>\s*<p>Uma citação com <strong>negrito<\/strong> dentro e <code>código<\/code> também\.<\/p>\s*<\/blockquote>/);
    assert.match(c, /<th>Coluna<\/th>/);
    assert.match(c, /<td>célula com <strong>negrito<\/strong><\/td>/);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// markdown: o artigo em .md para agentes, o llms.txt, o robots.txt e o hub do RSS (29/12/2026).
// ---------------------------------------------------------------------------------------------------------------
{
  let r: ReturnType<typeof montar>;
  before(() => {
    r = montar('markdown');
  });
  const md = () => ler(r.saida, 'blog/com-tudo/index.md');
  const pagina = () => ler(r.saida, 'blog/com-tudo/index.html');

  test('markdown: cada artigo tem o index.md com título, resumo, datas e endereço, sem o moodpostId', () => {
    assert.equal(r.ok, true, r.log);
    assert.ok(existsSync(join(r.saida, 'blog/outro/index.md')));
    const linhas = md().split('\n');
    assert.equal(linhas[0], '# Um artigo \\</script> em Markdown');
    assert.equal(linhas[2], '> Resumo com \\<b>html\\</b> no meio');
    assert.ok(linhas.includes('- Publicado em: 2026-12-20T12:00:00-03:00'));
    assert.ok(linhas.includes('- Atualizado em: 2026-12-22T09:00:00-03:00'));
    assert.ok(linhas.includes('- Endereço: https://moodpost.com.br/blog/com-tudo/'));
    assert.ok(!md().includes('segredo-123') && !md().includes('moodpostId'));
    assert.ok(!ler(r.saida, 'blog/outro/index.md').includes('Atualizado em'));
  });

  test('markdown: o HTML aponta para o .md', () => {
    assert.match(pagina(), /<link rel="alternate" type="text\/markdown" href="\/blog\/com-tudo\/index\.md">/);
  });

  test('markdown: o que a página remove o .md também remove, e o código fica como está', () => {
    const fora = ['data-x', 'comentário', 'onclick', 'bloco cru', 'evil.example'];
    const semCodigo = md().replace(/^```[\s\S]*?^```$/m, '');
    const c = corpo(pagina());
    for (const x of [...fora, 'javascript:']) {
      assert.ok(!c.replace(/<pre[\s\S]*?<\/pre>/, '').includes(x), `página: ${x}`);
      assert.ok(!semCodigo.includes(x), `.md: ${x}`);
    }
    // o texto de dentro do HTML em linha e do link recusado fica nos dois
    for (const x of ['html cru', 'recusado']) {
      assert.ok(c.includes(x), `página: ${x}`);
      assert.ok(semCodigo.includes(x), `.md: ${x}`);
    }
    assert.ok(md().includes('<b>código</b> ![não é imagem](./nada.png) [x](javascript:alert(3))'));
  });

  test('markdown: os links do site vão com o endereço completo, e os de fora ficam iguais', () => {
    assert.ok(md().includes('[**bom** link](https://moodpost.com.br/blog/outro/ "Outro")'));
    assert.ok(md().includes('[fora](https://example.com/x)'));
    assert.ok(md().includes('[ref]: https://moodpost.com.br/privacidade/'));
    assert.ok(md().includes('Uma [referência][ref] do site'));
  });

  test('markdown: as imagens levam o arquivo que a página usa, achado pelo nome, mesmo repetida', () => {
    const c = corpo(pagina());
    const noHtml = (nome: string) => 'https://moodpost.com.br' + new RegExp(`src="(/_astro/${nome}\\.[^"]+)"`).exec(c)![1];
    const usadas = [...md().replace(/^```[\s\S]*?^```$/m, '').matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)].map((m) => [m[1], m[2]]);
    assert.deepEqual(usadas, [
      ['primeira vez', noHtml('foto')],
      ['segunda vez', noHtml('foto')],
      ['a capa', noHtml('capa')],
    ]);
    for (const [, url] of usadas) assert.ok(existsSync(join(r.saida, new URL(url).pathname)), url);
    assert.ok(!md().includes('moodpost-img:'));
  });

  test('markdown: o llms.txt lista os artigos pelo .md, com o resumo que o site já diz', () => {
    const t = ler(r.saida, 'llms.txt');
    assert.match(t, /^# Moodpost\n\n> Um canvas por mês/);
    assert.match(t, /\n## Blog Entre nós\n\n- \[Um artigo \\<\/script> em Markdown\]\(https:\/\/moodpost\.com\.br\/blog\/com-tudo\/index\.md\): Resumo/);
    assert.ok(t.includes('(https://moodpost.com.br/blog/outro/index.md)'));
    const descricao = /<meta name="description" content="([^"]*)"/.exec(ler(r.saida, 'index.html'))![1];
    assert.ok(t.includes(`> ${descricao}\n`));
  });

  test('markdown: o robots.txt leva o Content-Signal no grupo de todos, e o RSS declara o hub', () => {
    assert.match(ler(r.saida, 'robots.txt'), /^User-agent: \*\nContent-Signal: search=yes, ai-input=yes, ai-train=yes\n/);
    const rss = ler(r.saida, 'blog/rss.xml');
    assert.match(rss, /<atom:link href="https:\/\/moodpost\.com\.br\/blog\/rss\.xml" rel="self" type="application\/rss\+xml" \/>\n    <atom:link rel="hub" href="https:\/\/pubsubhubbub\.appspot\.com\/" \/>/);
  });

  test('markdown: o sitemap não lista o .md nem o llms.txt', () => {
    const s = ler(r.saida, 'sitemap.xml');
    assert.ok(!s.includes('.md') && !s.includes('llms'));
  });
}

// As imagens que o Vite junta num arquivo só (mesmos bytes, nomes diferentes) e uma que não dá para achar.
{
  const pasta = 'tests/blog/.imagens-repetidas';
  let r: ReturnType<typeof montar>;
  before(async () => {
    const escrever = async (artigo: string, imagens: Record<string, string>, capa: string | null, texto: string) => {
      const dir = join(raiz, pasta, artigo);
      mkdirSync(dir, { recursive: true });
      for (const [nome, cor] of Object.entries(imagens)) {
        const imagem = sharp({ create: { width: 40, height: 30, channels: 3, background: cor } });
        await (nome.endsWith('.png') ? imagem.png() : imagem.jpeg()).toFile(join(dir, nome));
      }
      writeFileSync(join(dir, 'index.md'), `---\ntitle: "${artigo}"\ndate: 2026-12-20\ncategory: novidades\n${capa ? `cover: ./${capa}\ncoverAlt: c\n` : ''}---\n${texto}\n`);
    };
    rmSync(join(raiz, pasta), { recursive: true, force: true });
    await escrever('capa-no-texto', { 'capa.jpg': '#112233', '2-aa.jpg': '#112233' }, 'capa.jpg', '![no texto](./2-aa.jpg)');
    await escrever('duas-vezes', { '2-bb.jpg': '#223344', '3-cc.jpg': '#223344' }, null, '![um](./2-bb.jpg)\n\n![dois](./3-cc.jpg)');
    await escrever('antigo', { 'velha.jpg': '#334455' }, null, '![do antigo](./velha.jpg)');
    await escrever('novo', { 'nova.jpg': '#334455' }, 'nova.jpg', '![do novo](./nova.jpg)');
    await escrever('impossivel', { 'a.png': '#445566', 'a.jpg': '#556677' }, null, 'Antes.\n\n![a do png](./a.png)\n\n![a do jpg](./a.jpg)');
    r = montar('.imagens-repetidas');
  });
  after(() => rmSync(join(raiz, pasta), { recursive: true, force: true }));

  const conferir = (artigo: string, descricoes: string[]) => {
    const md = ler(r.saida, `blog/${artigo}/index.md`);
    const usadas = [...md.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)];
    assert.deepEqual(usadas.map((m) => m[1]), descricoes, md);
    const noHtml = corpo(ler(r.saida, `blog/${artigo}/index.html`));
    for (const [, , url] of usadas) {
      const caminho = new URL(url).pathname;
      assert.ok(noHtml.includes(`src="${caminho}"`) && existsSync(join(r.saida, caminho)), url);
    }
    assert.ok(!md.includes('moodpost-img:'));
  };

  test('imagens repetidas: capa e texto, duas vezes no texto e em dois artigos saem com o arquivo certo', () => {
    assert.equal(r.ok, true, r.log);
    conferir('capa-no-texto', ['no texto']);
    conferir('duas-vezes', ['um', 'dois']);
    conferir('antigo', ['do antigo']);
    conferir('novo', ['do novo']);
  });

  test('imagens repetidas: a que não dá para achar sai só com a descrição, o build passa e avisa', () => {
    const md = ler(r.saida, 'blog/impossivel/index.md');
    assert.match(md, /Antes\.\n\na do png\n\na do jpg\n$/);
    assert.ok(!md.includes('moodpost-img:'));
    assert.match(r.log, /AVISO \/blog\/impossivel\/index\.md saiu sem a imagem \.\/a\.png/);
    for (const f of ['blog/impossivel/index.html', 'blog/antigo/index.html', 'blog/index.html', 'llms.txt', 'sitemap.xml']) assert.ok(existsSync(join(r.saida, f)), f);
  });
}

test('markdown: sem artigo nenhum, o build passa, sem .md, e o llms.txt sai sem a seção do blog', () => {
  const r = montar('vazio');
  assert.equal(r.ok, true, r.log);
  const t = ler(r.saida, 'llms.txt');
  assert.match(t, /^# Moodpost\n\n> [^\n]+\n$/);
  assert.ok(!readdirSync(join(r.saida, 'blog'), { recursive: true }).some((f) => String(f).endsWith('.md')));
});
