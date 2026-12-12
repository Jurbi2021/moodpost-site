import { test } from 'node:test';
import assert from 'node:assert/strict';
import { empurrao, mola, RAIO, FORCA } from './nome-mola.ts';

test('o empurrão é o do quadro 10: forte no cursor, nulo a partir do raio, para longe dele', () => {
  assert.deepEqual(empurrao(RAIO, 0, 0, 0), [0, 0]);
  const [x, y] = empurrao(110, 0, 0, 0);
  assert.ok(Math.abs(x - 28) < 1.5 && y === 0, String(x)); // a 110 px o desenho desloca 28
  assert.ok(empurrao(-7, 0, 0, 0)[0] < -75 && empurrao(-7, 0, 0, 0)[0] > -FORCA);
});

test('solto, o ponto volta em cerca de 900 ms e não passa do ponto, mesmo lançado para casa', () => {
  for (const v0 of [0, -2000, 300]) {
    let x = 80;
    let v = v0;
    for (let t = 0; t < 0.9; t += 1 / 60) {
      [x, v] = mola(x, v, 0, 1 / 60);
      assert.ok(x >= 0, `passou do ponto: ${x}`);
    }
    assert.ok(x < 1.6, `em 900 ms ainda falta ${x}`);
  }
});
