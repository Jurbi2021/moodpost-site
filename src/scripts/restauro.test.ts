import { test } from 'node:test';
import assert from 'node:assert/strict';
import { secaoParaRestaurar } from './restauro.ts';

const ids = ['abertura', 'de-fora', 'criar', 'midia', 'texto', 'post', 'publicado', 'numeros', 'fim'];

test('recarregar e voltar no histórico usam a seção guardada', () => {
  assert.equal(secaoParaRestaurar('reload', 'texto', '', ids), 'texto');
  assert.equal(secaoParaRestaurar('back_forward', 'fim', '#post', ids), 'fim');
});

test('a guardada vale mais que o hash ao recarregar (o hash pode ser de um clique do mapa, antigo)', () => {
  assert.equal(secaoParaRestaurar('reload', 'numeros', '#post', ids), 'numeros');
});

test('visita nova começa no topo, ou no hash se for uma seção', () => {
  assert.equal(secaoParaRestaurar('navigate', 'texto', '', ids), null);
  assert.equal(secaoParaRestaurar('navigate', 'texto', '#post', ids), 'post');
  assert.equal(secaoParaRestaurar('navigate', null, '#qualquer', ids), null);
  assert.equal(secaoParaRestaurar(undefined, null, '#criar', ids), 'criar');
});

test('a abertura e ids desconhecidos vão para o topo', () => {
  assert.equal(secaoParaRestaurar('reload', 'abertura', '', ids), null);
  assert.equal(secaoParaRestaurar('reload', 'inventada', '', ids), null);
  assert.equal(secaoParaRestaurar('reload', null, '', ids), null);
});
