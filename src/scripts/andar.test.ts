// node --test src/scripts/andar.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { andar, passada } from './andar.ts';
import { POSES, vetor } from './moody-poses.ts';

const v = vetor(POSES.puxando);
const total = 100;
const L = passada(total);
const perto = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test('parado no começo e no fim, é a pose exata', () => {
  for (const d of [0, total]) {
    const r = andar(v, { d, total, dir: [1, 0] });
    assert.deepEqual(r.v, v);
    assert.equal(r.sobe, 0);
  }
  andar(v, { d: total - 1e-6, total, dir: [1, 0] }).v.forEach((x, i) => assert.ok(Math.abs(x - v[i]) < 1e-3, `${i}`));
});

test('o pé apoiado não escorrega', () => {
  // a perna 1 está apoiada de d = 0 até L/2; a perna 3, de L/2 até 3L/2
  for (const [perna, de, ate] of [[1, 0.01, L / 2 - 0.01], [3, L / 2 + 0.01, 1.5 * L - 0.01]]) {
    const noMundo = (d: number) => d + andar(v, { d, total, dir: [1, 0] }).v[perna * 8 + 6];
    perto(noMundo(de), noMundo(ate));
    perto(noMundo(de), noMundo((de + ate) / 2));
  }
});

test('a mão que segura fica firme', () => {
  for (let d = 1; d < total; d += 3) {
    const r = andar(v, { d, total, dir: [1, 0] });
    perto(r.v[6], v[6]);
    perto(r.v[7] - r.sobe, v[7]); // o corpo sobe, a mão compensa
  }
});
