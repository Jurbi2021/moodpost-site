import test from 'node:test';
import assert from 'node:assert/strict';
import { escolherModo, larguraDoDesenho } from './modo.ts';

test('desktop é largo, com ou sem altura', () => {
  assert.equal(escolherModo(1440, 900, false), 'largo');
  assert.equal(escolherModo(1200, 500, false), 'largo');
});
test('abaixo de 1200 com altura é celular, de 320 a 1199', () => {
  for (const w of [320, 390, 430, 768, 1199]) assert.equal(escolherModo(w, 844, false), 'celular');
});
test('celular deitado cai no aberto', () => {
  assert.equal(escolherModo(844, 390, false), 'aberto');
  assert.equal(escolherModo(900, 599, false), 'aberto');
  assert.equal(escolherModo(900, 600, false), 'celular');
});
test('em pé nunca cai no aberto, mesmo com pouca altura (as barras do navegador)', () => {
  assert.equal(escolherModo(375, 548, false), 'celular');
  assert.equal(escolherModo(320, 480, false), 'celular');
});
test('movimento reduzido é sempre aberto', () => {
  for (const w of [390, 768, 1440]) assert.equal(escolherModo(w, 900, true), 'aberto');
});
test('a composição segue a largura', () => {
  assert.equal(larguraDoDesenho(1199), 390);
  assert.equal(larguraDoDesenho(1200), 1440);
});
