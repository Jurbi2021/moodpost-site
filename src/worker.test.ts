import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { criarWorker, ehEnderecoDeTeste } from './worker.ts';

const env = {
  ASSETS: {
    async fetch(r: Request) {
      const p = new URL(r.url).pathname;
      if (p === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain' } });
      if (p === '/privacidade') return new Response(null, { status: 307, headers: { location: '/privacidade/' } });
      return new Response('<html></html>', { headers: { 'content-type': 'text/html', etag: 'x' } });
    },
  },
};
const pedir = (url: string, init?: RequestInit) => worker.fetch(new Request(url, init), env);

test('o que é endereço de teste', () => {
  assert.equal(ehEnderecoDeTeste('moodpost-site.moodpost-site.workers.dev'), true);
  assert.equal(ehEnderecoDeTeste('abc123-moodpost-site.moodpost-site.workers.dev'), true);
  assert.equal(ehEnderecoDeTeste('MOODPOST-SITE.WORKERS.DEV'), true);
  assert.equal(ehEnderecoDeTeste('moodpost.com.br'), false);
  assert.equal(ehEnderecoDeTeste('www.moodpost.com.br'), false);
  assert.equal(ehEnderecoDeTeste('app.moodpost.com.br'), false);
  assert.equal(ehEnderecoDeTeste('workers.dev.moodpost.com.br'), false);
  assert.equal(ehEnderecoDeTeste('falsoworkers.dev'), false);
});

test('no workers.dev toda resposta leva noindex, e o status e o corpo passam', async () => {
  const r = await pedir('https://moodpost-site.moodpost-site.workers.dev/');
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(r.headers.get('content-type'), 'text/html');
  assert.equal(await r.text(), '<html></html>');
  const redir = await pedir('https://moodpost-site.moodpost-site.workers.dev/privacidade', { redirect: 'manual' });
  assert.equal(redir.status, 301);
  assert.equal(redir.headers.get('location'), '/privacidade/');
  assert.equal(redir.headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('no workers.dev o robots.txt fecha tudo', async () => {
  const r = await pedir('https://moodpost-site.moodpost-site.workers.dev/robots.txt');
  assert.match(await r.text(), /Disallow: \//);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('no domínio nada é acrescentado e o robots.txt é o do site', async () => {
  const r = await pedir('https://moodpost.com.br/');
  assert.equal(r.headers.get('x-robots-tag'), null);
  const robots = await pedir('https://moodpost.com.br/robots.txt');
  assert.match(await robots.text(), /Allow: \//);
  assert.equal(robots.headers.get('x-robots-tag'), null);
  assert.equal((await pedir('https://www.moodpost.com.br/')).headers.get('x-robots-tag'), null);
});

// ---- os redirecionamentos do blog (301 pelo Worker) ----
const comRedirecionamentos = criarWorker({ antigo: 'novo', constructor: 'novo' });
const pedirComMapa = (url: string, init?: RequestInit) => comRedirecionamentos.fetch(new Request(url, init), env);

test('o endereço antigo responde 301 para o artigo novo, com ou sem a barra final, mantendo a query', async () => {
  for (const [de, para] of [
    ['https://moodpost.com.br/blog/antigo/', '/blog/novo/'],
    ['https://moodpost.com.br/blog/antigo', '/blog/novo/'],
    ['https://moodpost.com.br/blog/antigo/?utm_source=x', '/blog/novo/?utm_source=x'],
  ]) {
    const r = await pedirComMapa(de, { redirect: 'manual' });
    assert.equal(r.status, 301, de);
    assert.equal(r.headers.get('location'), para, de);
    assert.equal(r.headers.get('x-robots-tag'), null, 'no domínio nada é acrescentado');
  }
  const head = await pedirComMapa('https://moodpost.com.br/blog/antigo/', { method: 'HEAD', redirect: 'manual' });
  assert.equal(head.status, 301);
});

test('o redirecionamento no workers.dev também leva o noindex', async () => {
  const r = await pedirComMapa('https://moodpost-site.moodpost-site.workers.dev/blog/antigo/', { redirect: 'manual' });
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('só o que está no arquivo redireciona: o resto passa, e nomes do protótipo do objeto não enganam', async () => {
  for (const url of [
    'https://moodpost.com.br/blog/',
    'https://moodpost.com.br/blog/outro/',
    'https://moodpost.com.br/blog/novo/',
    'https://moodpost.com.br/blog/__proto__/',
    'https://moodpost.com.br/blog/toString/',
    'https://moodpost.com.br/antigo/',
    'https://moodpost.com.br/blog/antigo/sub/',
  ]) {
    const r = await pedirComMapa(url);
    assert.equal(r.status, 200, url);
  }
  // "constructor" está no arquivo de propósito: é um endereço comum de texto, e redireciona como qualquer outro.
  assert.equal((await pedirComMapa('https://moodpost.com.br/blog/constructor/', { redirect: 'manual' })).status, 301);
});

test('só GET e HEAD redirecionam', async () => {
  const r = await pedirComMapa('https://moodpost.com.br/blog/antigo/', { method: 'POST', redirect: 'manual' });
  assert.notEqual(r.status, 301);
});

test('o Worker de verdade, com o arquivo vazio, não redireciona nada', async () => {
  const r = await pedir('https://moodpost.com.br/blog/antigo/');
  assert.equal(r.status, 200);
});

// ---- o endereço sem barra final: o 307 dos arquivos estáticos vira 301 ----
// O ASSETS de verdade (html_handling "auto-trailing-slash") responde 307 para o endereço com barra e tira o
// `index.html` do fim. Aqui ele é imitado; `/sem-query/` perde a query de propósito, para o Worker repô-la.
const PAGINAS = ['/', '/blog/', '/blog/organizar/', '/blog/categoria/formatos/', '/privacidade/'];
const envEstatico = {
  ASSETS: {
    async fetch(r: Request) {
      const u = new URL(r.url);
      let p = u.pathname;
      if (p.endsWith('/index.html')) return new Response(null, { status: 307, headers: { location: p.slice(0, -'index.html'.length) + u.search } });
      if (PAGINAS.includes(`${p}/`)) return new Response(null, { status: 307, headers: { location: `${p}/${u.search}` } });
      if (p === '/sem-query') return new Response(null, { status: 307, headers: { location: '/sem-query/' } });
      if (p === '/fora') return new Response(null, { status: 307, headers: { location: 'https://outro.com.br/x/' } });
      if (PAGINAS.includes(p)) return new Response('<html></html>', { headers: { 'content-type': 'text/html' } });
      return new Response('não achou', { status: 404 });
    },
  },
};
const pedirEstatico = (url: string, init?: RequestInit) => criarWorker({ antigo: 'novo' }).fetch(new Request(url, { redirect: 'manual', ...init }), envEstatico);

test('sem a barra final, a página responde 301 para o endereço com barra, mantendo a query', async () => {
  for (const [de, para] of [
    ['https://moodpost.com.br/blog', '/blog/'],
    ['https://moodpost.com.br/blog/organizar', '/blog/organizar/'],
    ['https://moodpost.com.br/blog/categoria/formatos', '/blog/categoria/formatos/'],
    ['https://moodpost.com.br/privacidade', '/privacidade/'],
    ['https://moodpost.com.br/privacidade?utm_source=x&a=1', '/privacidade/?utm_source=x&a=1'],
    ['https://moodpost.com.br/blog/organizar?utm_source=x', '/blog/organizar/?utm_source=x'],
    // o ASSETS que perde a query: o Worker a repõe
    ['https://moodpost.com.br/sem-query?z=9', '/sem-query/?z=9'],
  ]) {
    const r = await pedirEstatico(de);
    assert.equal(r.status, 301, de);
    assert.equal(r.headers.get('location'), para, de);
    assert.equal(r.headers.get('x-robots-tag'), null);
    const head = await pedirEstatico(de, { method: 'HEAD' });
    assert.equal(head.status, 301, `HEAD ${de}`);
    assert.equal(head.headers.get('location'), para, `HEAD ${de}`);
  }
});

test('o index.html no fim do endereço também responde 301, com a query', async () => {
  const r = await pedirEstatico('https://moodpost.com.br/blog/index.html?a=1');
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('location'), '/blog/?a=1');
  assert.equal((await pedirEstatico('https://moodpost.com.br/blog/organizar/index.html')).headers.get('location'), '/blog/organizar/');
});

test('com a barra a página responde 200, e o endereço que não existe continua 404', async () => {
  for (const url of ['https://moodpost.com.br/blog/', 'https://moodpost.com.br/blog/organizar/?a=1', 'https://moodpost.com.br/']) {
    assert.equal((await pedirEstatico(url)).status, 200, url);
  }
  for (const url of ['https://moodpost.com.br/blog/nao-existe', 'https://moodpost.com.br/blog/nao-existe/', 'https://moodpost.com.br/nada']) {
    assert.equal((await pedirEstatico(url)).status, 404, url);
  }
});

test('o artigo tirado do ar vai direto ao novo com um 301 só, com ou sem barra', async () => {
  for (const de of ['https://moodpost.com.br/blog/antigo', 'https://moodpost.com.br/blog/antigo/', 'https://moodpost.com.br/blog/antigo?a=1']) {
    const r = await pedirEstatico(de);
    assert.equal(r.status, 301, de);
    assert.match(r.headers.get('location')!, /^\/blog\/novo\/(\?a=1)?$/, de);
  }
});

test('só vira 301 o 307 para o próprio site, e só em GET e HEAD', async () => {
  assert.equal((await pedirEstatico('https://moodpost.com.br/fora')).status, 307);
  assert.equal((await pedirEstatico('https://moodpost.com.br/blog', { method: 'POST' })).status, 307);
});

test('no workers.dev o 301 do endereço sem barra também leva o noindex', async () => {
  const r = await pedirEstatico('https://moodpost-site.moodpost-site.workers.dev/blog/organizar?a=1');
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('location'), '/blog/organizar/?a=1');
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  const ok = await pedirEstatico('https://moodpost-site.moodpost-site.workers.dev/blog/organizar/');
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('x-robots-tag'), 'noindex, nofollow');
});

// ---- o artigo em Markdown ----
const envMd = {
  ASSETS: {
    async fetch(r: Request) {
      const p = new URL(r.url).pathname;
      if (p === '/blog/um/index.md' || p === '/llms.txt') return new Response('# x', { headers: { 'content-type': 'application/octet-stream' } });
      return new Response('não achou', { status: 404, headers: { 'content-type': 'text/html' } });
    },
  },
};
const pedirMd = (url: string, init?: RequestInit) => criarWorker({ antigo: 'um' }).fetch(new Request(url, { redirect: 'manual', ...init }), envMd);

test('o .md que existe sai como text/markdown, com o canonical da página, em GET e HEAD', async () => {
  for (const method of ['GET', 'HEAD']) {
    const r = await pedirMd('https://moodpost.com.br/blog/um/index.md', { method });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('content-type'), 'text/markdown; charset=utf-8', method);
    assert.equal(r.headers.get('link'), '<https://moodpost.com.br/blog/um/>; rel="canonical"', method);
    assert.equal(r.headers.get('x-robots-tag'), null);
  }
});

test('o .md que não existe (e o tirado do ar) continua 404 sem os cabeçalhos, e o 301 da página não muda', async () => {
  for (const url of ['https://moodpost.com.br/blog/antigo/index.md', 'https://moodpost.com.br/blog/nada/index.md']) {
    const r = await pedirMd(url);
    assert.equal(r.status, 404, url);
    assert.equal(r.headers.get('content-type'), 'text/html');
    assert.equal(r.headers.get('link'), null);
  }
  const redir = await pedirMd('https://moodpost.com.br/blog/antigo/');
  assert.equal(redir.status, 301);
  assert.equal(redir.headers.get('location'), '/blog/um/');
  assert.equal((await pedirMd('https://moodpost.com.br/blog/um/index.md', { method: 'POST' })).headers.get('link'), null);
});

test('no workers.dev o .md e o llms.txt saem com noindex, e o canonical aponta para o domínio', async () => {
  const md = await pedirMd('https://x-moodpost-site.moodpost-site.workers.dev/blog/um/index.md');
  assert.equal(md.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(md.headers.get('link'), '<https://moodpost.com.br/blog/um/>; rel="canonical"');
  assert.equal((await pedirMd('https://x-moodpost-site.moodpost-site.workers.dev/llms.txt')).headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('o llms.txt que existe ganha o charset, em GET e HEAD; o resto passa como está', async () => {
  for (const method of ['GET', 'HEAD']) {
    const r = await pedirMd('https://moodpost.com.br/llms.txt', { method });
    assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8', method);
  }
  assert.equal((await pedirMd('https://moodpost.com.br/llms.txt', { method: 'POST' })).headers.get('content-type'), 'application/octet-stream');
  const env404 = { ASSETS: { fetch: async () => new Response('não', { status: 404, headers: { 'content-type': 'text/html' } }) } };
  const r = await criarWorker({}).fetch(new Request('https://moodpost.com.br/llms.txt'), env404);
  assert.equal(r.headers.get('content-type'), 'text/html');
});
