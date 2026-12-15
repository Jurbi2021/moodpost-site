import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { ehEnderecoDeTeste } from './worker.ts';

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
