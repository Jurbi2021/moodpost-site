// node --test src/scripts/conexao.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { caminhoConexao } from './conexao.ts';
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
