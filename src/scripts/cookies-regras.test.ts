import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cookiesExpirados,
  dominiosParaApagar,
  ehTrafegoDeTeste,
  idValido,
  lerEscolha,
  nomesDosCookies,
  paramsDoConfig,
} from './cookies-regras.ts';

test('só moodpost.com.br e www são tráfego de verdade', () => {
  assert.equal(ehTrafegoDeTeste('moodpost.com.br'), false);
  assert.equal(ehTrafegoDeTeste('www.moodpost.com.br'), false);
  assert.equal(ehTrafegoDeTeste('moodpost-site.fulano.workers.dev'), true);
  assert.equal(ehTrafegoDeTeste('localhost'), true);
  assert.equal(ehTrafegoDeTeste('127.0.0.1'), true);
  assert.equal(ehTrafegoDeTeste('moodpost.com.br.falso.com'), true);
});

test('o debug_mode só vai fora do host de verdade', () => {
  assert.deepEqual(paramsDoConfig('localhost'), { debug_mode: true });
  assert.deepEqual(paramsDoConfig('moodpost.com.br'), {});
});

test('o ID precisa ter o formato do GA4', () => {
  assert.equal(idValido('G-SHHWN0EXY4'), true);
  assert.equal(idValido(''), false);
  assert.equal(idValido(undefined), false);
  assert.equal(idValido('GTM-ABC123'), false);
  assert.equal(idValido('G-X'), false);
  assert.equal(idValido('G-ABCD"><script>'), false);
});

test('os cookies do GA4 e onde apagar', () => {
  assert.deepEqual(nomesDosCookies('G-SHHWN0EXY4'), ['_ga', '_ga_SHHWN0EXY4']);
  assert.deepEqual(dominiosParaApagar('www.moodpost.com.br'), [
    'www.moodpost.com.br',
    '.www.moodpost.com.br',
    'moodpost.com.br',
    '.moodpost.com.br',
    'com.br',
    '.com.br',
  ]);
  assert.deepEqual(dominiosParaApagar('localhost'), ['localhost', '.localhost']);
  const todos = cookiesExpirados('G-SHHWN0EXY4', 'moodpost.com.br');
  assert.ok(todos.every((c) => c.includes('Max-Age=0')));
  assert.ok(todos.some((c) => c.startsWith('_ga_SHHWN0EXY4=') && c.includes('Domain=.moodpost.com.br')));
});

test('a escolha guardada só vale se for conhecida', () => {
  assert.equal(lerEscolha('aceito'), 'aceito');
  assert.equal(lerEscolha('recusado'), 'recusado');
  assert.equal(lerEscolha('talvez'), null);
  assert.equal(lerEscolha(null), null);
});
