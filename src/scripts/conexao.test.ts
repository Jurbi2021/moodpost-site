// node --test src/scripts/conexao.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caminhoComDesvio, caminhoConexao, caminhoVertical } from './conexao.ts';
import { proximo } from './estado-ponta.ts';

test('no repouso, a curva é a do desenho', () => {
  assert.equal(caminhoConexao({ x: 247, y: 582 }, { x: 593.2045454545455, y: 623.8 }), 'M247 582 C387 582 443.2 623.8 593.2 623.8');
});

test('em tela larga, sai reta da porta pela sobra', () => {
  assert.equal(caminhoConexao({ x: 147, y: 582 }, { x: 593.2045454545455, y: 623.8 }, 100), 'M147 582 L247 582 C387 582 443.2 623.8 593.2 623.8');
});

test('sai sempre da porta e chega à ponta', () => {
  const d = caminhoConexao({ x: 247, y: 582 }, { x: 100, y: 200 }, 300);
  assert.ok(d.startsWith('M247 582 C'));
  assert.ok(d.endsWith(' 100 200'));
});

test('os estados da ponta', () => {
  assert.equal(proximo(proximo('esperando', 'pegar'), 'soltar-fora'), 'voltando');
  assert.equal(proximo('voltando', 'chegou'), 'esperando');
  assert.equal(proximo('voltando', 'pegar'), 'segurando');
  assert.equal(proximo('segurando', 'soltar-na-porta'), 'encaixada');
  assert.equal(proximo(proximo('esperando', 'ligar'), 'chegou'), 'encaixada');
  for (const e of ['pegar', 'soltar-fora', 'ligar', 'chegou'] as const) assert.equal(proximo('encaixada', e), 'encaixada');
});

test('as curvas novas saem de um ponto e chegam ao outro', () => {
  const vertical = caminhoVertical({ x: 1150, y: 336 }, { x: 1265, y: 450 });
  assert.ok(vertical.startsWith('M1150 336 C1150 '));
  assert.ok(vertical.endsWith(' 1265 450'));
  const desvio = caminhoComDesvio({ x: 487, y: 495 }, { x: 880, y: 640 }, { x: 973, y: 456 });
  assert.ok(desvio.startsWith('M487 495 C'));
  assert.ok(desvio.includes(' 880 640 C'), 'passa pelo ponto do desvio');
  assert.ok(desvio.endsWith(' 973 456'));
});

test('no celular, com alças curtas, bate com o desenho (tela 5)', () => {
  assert.equal(caminhoConexao({ x: 148, y: 532 }, { x: 170, y: 373 }, 0, 14), 'M148 532 C162 532 156 373 170 373');
});
