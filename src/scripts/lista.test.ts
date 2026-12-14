// node --test src/scripts/lista.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fatia } from './lista.ts';

test('a leitura se divide em fatias iguais, uma por item', () => {
  const em = (f: number) => fatia(f, 0.1, 0.7, 3);
  assert.deepEqual([0.1, 0.29, 0.31, 0.49, 0.51, 0.69].map(em), [0, 0, 1, 1, 2, 2]);
});

test('antes da leitura vale o primeiro item, e depois dela, o último', () => {
  assert.equal(fatia(0, 0.1, 0.7, 3), 0);
  assert.equal(fatia(0.7, 0.1, 0.7, 3), 2);
  assert.equal(fatia(1, 0.1, 0.7, 3), 2);
});

test('uma pista sem leitura não quebra a conta', () => {
  assert.equal(fatia(0.5, 0.4, 0.4, 3), 0);
});
