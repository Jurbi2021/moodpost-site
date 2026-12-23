import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linhaDeLeitura, estadoDoIndice, quantoLido } from './blog-leitura.ts';

test('índice: nada aceso antes da primeira seção, e o trecho pinta conforme a leitura', () => {
  assert.deepEqual(estadoDoIndice([500, 900, 1300], 400), { atual: -1, cheios: [0, 0] });
  assert.deepEqual(estadoDoIndice([500, 900, 1300], 700), { atual: 0, cheios: [0.5, 0] });
  assert.deepEqual(estadoDoIndice([500, 900, 1300], 1500), { atual: 2, cheios: [1, 1] });
});

test('índice: no fim do texto a linha de leitura chega ao pé da tela, sem pulo no caminho', () => {
  assert.equal(linhaDeLeitura(0, 1000, 5000), 350);
  assert.equal(linhaDeLeitura(3000, 1000, 5000), 3350);
  assert.equal(linhaDeLeitura(3500, 1000, 5000), 3500 + 675);
  assert.equal(linhaDeLeitura(4000, 1000, 5000), 5000);
  assert.equal(linhaDeLeitura(4500, 1000, 5000), 5500);
});

test('linha do topo: de 0 a 1, chegando a 1 quando o fim do texto aparece', () => {
  assert.equal(quantoLido(0, 800, 4000), 0);
  assert.equal(quantoLido(1600, 800, 4000), 0.5);
  assert.equal(quantoLido(3900, 800, 4000), 1);
  assert.equal(quantoLido(10, 800, 500), 1);
});
