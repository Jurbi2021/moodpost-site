import { test } from 'node:test';
import assert from 'node:assert/strict';
import { puxao, puxaoAlca, grade, mola, RAIO, FORCA, CEDE, RAIO_GRADE } from './nome-mola.ts';

const perto = (a: number, b: number, folga: number) => assert.ok(Math.abs(a - b) < folga, `${a} não é ${b}`);

test('o puxão é o do quadro 10: as pontas do "s" vão para o cursor, e nada a partir do raio', () => {
  const [x, y] = puxao(1092.6, 361.9, 1072, 398);
  perto(1092.6 + x, 1086.2, 0.1);
  perto(361.9 + y, 373.1, 0.1);
  assert.deepEqual(puxao(RAIO, 0, 0, 0), [0, 0]);
});

test('a alça acompanha o ponto dela e soma o próprio puxão, como no quadro 10', () => {
  // as duas alças do "s" mais perto do cursor: no quadro, (1092,7; 388,9) e (1093,8; 392,8)
  const [x, y] = puxaoAlca(1107.8, 379.9, 1092.6, 361.9, 1072, 398);
  perto(1107.8 + x, 1093.8, 4);
  perto(379.9 + y, 392.8, 4);
});

test('nenhum ponto passa do cursor nem anda mais de 24', () => {
  for (let d = 0; d < 200; d += 1) {
    const [x] = puxao(d, 0, 0, 0);
    assert.ok(-x <= Math.min(d, FORCA), `${d}: ${x}`);
    const [ax] = puxaoAlca(d, 0, d + 10, 0, 0, 0);
    assert.ok(Math.abs(ax) <= FORCA, `${d}: ${ax}`);
  }
});

test('a grade cede no máximo 5, para longe do cursor, e nada fora do raio', () => {
  const g = grade(10, 0, 0, 0);
  assert.ok(g.dx > 0 && g.dx <= CEDE && g.dy === 0);
  assert.deepEqual(grade(RAIO_GRADE, 0, 0, 0), { peso: 0, dx: 0, dy: 0 });
});

test('solto, o ponto volta em cerca de 900 ms e não passa do ponto, mesmo lançado para casa', () => {
  for (const v0 of [0, -2000, 300]) {
    let x = 24;
    let v = v0;
    for (let t = 0; t < 0.9; t += 1 / 60) {
      [x, v] = mola(x, v, 0, 1 / 60);
      assert.ok(x >= 0, `passou do ponto: ${x}`);
    }
    assert.ok(x < 1, `em 900 ms ainda falta ${x}`);
  }
});
