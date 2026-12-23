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
  assert.equal(redir.status, 307);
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
