// node --test src/scripts/moody-poses.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POSES, TAMANHO, vetor, misturar, caminho, espelhar } from './moody-poses.ts';
import { geoAllDay, passaEVolta, freioLongo } from './curvas.ts';

const nomes = Object.keys(POSES) as (keyof typeof POSES)[];

test('toda pose tem quatro braços com o mesmo número de pontos', () => {
  for (const n of nomes) {
    const p = POSES[n];
    assert.equal(p.bracos.length, 4, n);
    for (const b of p.bracos) assert.equal(b.length, 8, n);
    assert.equal(vetor(p).length, TAMANHO, n);
    assert.ok(vetor(p).every(Number.isFinite), n);
  }
});

test('a interpolação em 0 e em 1 devolve as poses exatas', () => {
  for (const a of nomes)
    for (const b of nomes) {
      const va = vetor(POSES[a]);
      const vb = vetor(POSES[b]);
      assert.deepEqual(misturar(va, vb, 0), va);
      assert.deepEqual(misturar(va, vb, 1), vb);
    }
});

test('os braços de todas as poses nascem nos ombros (33,5 24 e 62,5 24)', () => {
  for (const n of nomes) {
    const [le, lb, re, rb] = POSES[n].bracos;
    assert.deepEqual([le[0], le[1], lb[0], lb[1]], [33.5, 24, 33.5, 24], n);
    assert.deepEqual([re[0], re[1], rb[0], rb[1]], [62.5, 24, 62.5, 24], n);
  }
});

test('o caminho de um braço tem o formato M C', () => {
  assert.equal(caminho(vetor(POSES.puxando), 0), 'M33.5 24 C26 24 16 25 2 25');
});

test('só o "Passa e volta" passa do alvo, e por uns 3%', () => {
  let pico = 0;
  for (let i = 0; i <= 1000; i++) pico = Math.max(pico, passaEVolta(i / 1000));
  assert.ok(pico > 1.025 && pico < 1.035, `pico ${pico}`);
  for (const c of [geoAllDay, freioLongo]) for (let i = 0; i <= 1000; i++) assert.ok(c(i / 1000) <= 1.0000001);
});

test('espelhar duas vezes devolve a pose, e os braços espelhados nascem nos ombros certos', () => {
  for (const n of nomes) {
    const p = POSES[n];
    const duas = espelhar(espelhar(p));
    assert.deepEqual(vetor(duas).map((x) => +x.toFixed(9)), vetor(p).map((x) => +x.toFixed(9)), n);
  }
  const [le, , re] = espelhar(POSES.contente).bracos;
  assert.deepEqual([le[0], le[1], re[0], re[1]], [33.5, 24, 62.5, 24]);
});

test('o recorte e o apontando já vêm espelhados (a mão alcança o lado esquerdo)', () => {
  for (const n of ['recorte', 'apontando'] as const) {
    assert.equal(POSES[n].espelho, 1, n);
    assert.equal(POSES[n].maos[0], 1, n); // a mão passa para o braço de cima da esquerda
    assert.equal(POSES[n].bracos[0][6], 2, n); // a ponta do braço está em x = 96 - 94
  }
});

test('present segura o cartão com a mão direita e plugUpRight leva a ponta da conexão na diagonal', () => {
  assert.deepEqual(POSES.present.maos, [0, 0, 1, 0]);
  assert.equal(POSES.present.bracos[2][6], 96); // a mão em x = 96, na borda do cartão
  assert.deepEqual(POSES.plugUpRight.maos, [0, 0, 1, 0]);
  assert.deepEqual([POSES.plugUpRight.bracos[2][6], POSES.plugUpRight.bracos[2][7]], [92, -12]);
});
