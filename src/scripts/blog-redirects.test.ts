import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARQUIVO_DE_REDIRECIONAMENTOS, destinoDoRedirecionamento, errosDosRedirecionamentos } from './blog-redirects.ts';

const contrato = { reserved: ['404', 'rss.xml', 'index'] };
const existentes = new Set(['novo', 'outro']);

test('o arquivo do Worker é o do contrato, e começa como um objeto JSON válido', () => {
  const real = JSON.parse(readFileSync(new URL('../../moodpost.json', import.meta.url), 'utf8'));
  assert.equal(ARQUIVO_DE_REDIRECIONAMENTOS, real.redirectsFile);
  const arquivo = JSON.parse(readFileSync(new URL(`../../${real.redirectsFile}`, import.meta.url), 'utf8'));
  assert.equal(typeof arquivo, 'object');
  assert.ok(!Array.isArray(arquivo));
});

test('o destino: só /blog/<endereco>/ do mapa, com a barra final', () => {
  const mapa = { antigo: 'novo' };
  assert.equal(destinoDoRedirecionamento('/blog/antigo/', mapa), '/blog/novo/');
  assert.equal(destinoDoRedirecionamento('/blog/antigo', mapa), '/blog/novo/');
  for (const p of ['/blog/', '/blog/novo/', '/blog/antigo/x/', '/antigo/', '/blog//', '/blog/__proto__/', '/blog/constructor/', '/blog/hasOwnProperty/']) {
    assert.equal(destinoDoRedirecionamento(p, mapa), null, p);
  }
  assert.equal(destinoDoRedirecionamento('/blog/antigo/', {}), null);
});

test('o arquivo certo não tem erro (e o vazio também não)', () => {
  assert.deepEqual(errosDosRedirecionamentos({}, existentes, contrato, 'r.json'), []);
  assert.deepEqual(errosDosRedirecionamentos({ antigo: 'novo', velho: 'novo', outro2: 'outro' }, existentes, contrato, 'r.json'), []);
});

test('erro: o destino não existe', () => {
  assert.match(errosDosRedirecionamentos({ antigo: 'sumiu' }, existentes, contrato, 'r.json').join(), /"sumiu", que não existe/);
});

test('erro: o endereço antigo ainda tem artigo', () => {
  assert.match(errosDosRedirecionamentos({ outro: 'novo' }, existentes, contrato, 'r.json').join(), /ainda tem artigo/);
});

test('erro: corrente (o destino também é redirecionado) e laço', () => {
  assert.match(errosDosRedirecionamentos({ a: 'b', b: 'novo' }, new Set(['novo']), contrato, 'r.json').join(), /corrente/);
  const laco = errosDosRedirecionamentos({ a: 'b', b: 'a' }, new Set(), contrato, 'r.json').join();
  assert.match(laco, /corrente/);
  assert.match(errosDosRedirecionamentos({ novo2: 'novo2' }, existentes, contrato, 'r.json').join(), /ele mesmo/);
});

test('erro: endereços inválidos, reservados, destino que não é texto e arquivo que não é objeto', () => {
  assert.match(errosDosRedirecionamentos({ 'Antigo Ruim': 'novo' }, existentes, contrato, 'r.json').join(), /inválido/);
  assert.match(errosDosRedirecionamentos({ antigo: 'Novo Ruim' }, existentes, contrato, 'r.json').join(), /inválido/);
  assert.match(errosDosRedirecionamentos({ '404': 'novo' }, existentes, contrato, 'r.json').join(), /reservado/);
  assert.match(errosDosRedirecionamentos({ antigo: 5 }, existentes, contrato, 'r.json').join(), /texto/);
  assert.match(errosDosRedirecionamentos([], existentes, contrato, 'r.json').join(), /objeto/);
  assert.match(errosDosRedirecionamentos('x', existentes, contrato, 'r.json').join(), /objeto/);
  assert.match(errosDosRedirecionamentos(null, existentes, contrato, 'r.json').join(), /objeto/);
});
