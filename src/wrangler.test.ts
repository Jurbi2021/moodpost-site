// O `run_worker_first` do wrangler.jsonc é uma lista: o Worker roda nas páginas (para o noindex do endereço de teste)
// e não roda nos arquivos que nunca precisam dele. A regra com "!" ganha.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const texto = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
const json = JSON.parse(texto.replace(/^\s*\/\/.*$/gm, ''));
const lista: string[] = json.assets.run_worker_first;

const casa = (padrao: string, caminho: string) =>
  new RegExp(`^${padrao.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(caminho);
const rodaOWorker = (caminho: string) => {
  const positivas = lista.filter((p) => !p.startsWith('!'));
  const negativas = lista.filter((p) => p.startsWith('!')).map((p) => p.slice(1));
  return !negativas.some((p) => casa(p, caminho)) && positivas.some((p) => casa(p, caminho));
};

test('o run_worker_first é uma lista (e não "true")', () => {
  assert.ok(Array.isArray(lista));
});

test('o Worker roda nas páginas, no robots.txt, no sitemap e no RSS', () => {
  for (const p of ['/', '/privacidade/', '/blog/', '/blog/um-artigo/', '/blog/rss.xml', '/blog/um-artigo/index.md', '/llms.txt', '/robots.txt', '/sitemap.xml', '/404.html', '/nao-existe/']) {
    assert.equal(rodaOWorker(p), true, p);
  }
});

test('o Worker não roda no JS, no CSS, nas imagens otimizadas e nas fontes', () => {
  for (const p of [
    '/_astro/capa.Cgk78VY-_ZtX7GB.webp',
    '/_astro/animacao.BmKPVR6d_ZXig25.webp',
    '/_astro/Base.BtllG87j.css',
    '/_astro/gsap.DkKZwB7F.js',
    '/fonts/archivo-latin-wdth100-125-wght300-500.woff2',
    '/og.png',
    '/favicon.svg',
    '/apple-touch-icon.png',
  ]) {
    assert.equal(rodaOWorker(p), false, p);
  }
});
