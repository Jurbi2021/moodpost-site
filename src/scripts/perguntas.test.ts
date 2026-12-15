import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NA_TELA, PERGUNTAS, naLista, pergunta } from './perguntas.ts';

test('a lista começa com as três do desenho', () => {
  assert.deepEqual(naLista(NA_TELA).map((p) => p.id), ['tipo', 'trilha', 'reels']);
});

test('a pergunta trocada volta para a lista, que tem sempre três', () => {
  const depois = ['reels', 'video'];
  assert.deepEqual(naLista(depois).map((p) => p.id), ['tipo', 'trilha', 'carrossel']);
});

test('quem não tem posts para comparar diz o que falta e fica sem selo', () => {
  for (const p of PERGUNTAS) assert.equal(p.nivel === null, p.resposta.includes('Com 8 de cada'), p.id);
});

test('os textos não usam travessão', () => {
  for (const p of PERGUNTAS) assert.doesNotMatch(p.titulo + p.linha + p.resposta, /[—–]/);
  assert.equal(pergunta('video').nivel, null);
});
