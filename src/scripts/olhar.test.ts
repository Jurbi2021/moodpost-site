// node --test src/scripts/olhar.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { Olhar, direcaoDaRolagem, ROLAGEM_MS, SALTO_MIN_MS, SALTO_MAX_MS, INTERVALO_MS, ATRASO_MS } from './olhar.ts';

const QUADRO = 1000 / 60;
const LIMIAR = 0.2;
const MAX = 1.6;

/** roda o olhar por `ms`, com o desejo dado por `desejo(t)`, e devolve a posição em cada quadro */
function simular(ms: number, desejo: (t: number) => [number, number], olhar = new Olhar(), t0 = 0) {
  const quadros: { t: number; x: number; y: number }[] = [];
  for (let t = t0; t <= t0 + ms; t += QUADRO) {
    olhar.passo(t, ...desejo(t), LIMIAR, MAX);
    quadros.push({ t, x: olhar.x, y: olhar.y });
  }
  return { quadros, olhar };
}

/** rajadas de movimento: quadros seguidos em que o olho mudou */
function rajadas(q: { t: number; x: number }[]) {
  const r: { ini: number; fim: number; passos: number[] }[] = [];
  let cur: { ini: number; fim: number; passos: number[] } | null = null;
  for (let i = 1; i < q.length; i++) {
    const d = Math.abs(q[i].x - q[i - 1].x);
    if (d > 1e-9) {
      cur ??= { ini: q[i - 1].t, fim: q[i].t, passos: [] };
      cur.fim = q[i].t;
      cur.passos.push(d);
    } else if (cur) {
      r.push(cur);
      cur = null;
    }
  }
  if (cur) r.push(cur);
  return r;
}

test('o olho espera o atraso e chega ao ponto novo num pulo de 100 a 150 ms', () => {
  const { quadros } = simular(1500, (t) => (t < 200 ? [0, 0] : [0.8, 0]));
  const r = rajadas(quadros);
  assert.equal(r.length, 1, 'um só pulo');
  const dur = r[0].fim - r[0].ini;
  assert.ok(dur >= SALTO_MIN_MS - QUADRO && dur <= SALTO_MAX_MS + QUADRO, `duração ${dur}`);
  // chega ~300 ms depois de o cursor mexer (em t = 200 ms), com a folga de um quadro
  const chegada = r[0].fim - 200;
  assert.ok(Math.abs(chegada - ATRASO_MS) <= 2 * QUADRO, `chegou em ${chegada} ms`);
});

test('sem cauda: depois do pulo o olho fica parado no ponto exato', () => {
  const { quadros, olhar } = simular(2000, (t) => (t < 100 ? [0, 0] : [0.8, -0.4]));
  const fim = quadros.filter((q) => q.t > 700);
  assert.ok(fim.every((q) => q.x === 0.8 && q.y === -0.4));
  assert.equal(olhar.pulando, false);
});

test('com o cursor andando, o olho dá um pulo novo a cada ~300 ms e nunca desliza', () => {
  // o cursor anda sem parar durante 3 s (a rampa vai de -1,6 a 1,6)
  const { quadros } = simular(3200, (t) => [Math.min(1.6, -1.6 + t / 1000), 0]);
  const r = rajadas(quadros);
  assert.ok(r.length >= 8, `pulos: ${r.length}`);
  for (const p of r) assert.ok(p.fim - p.ini <= SALTO_MAX_MS + 2 * QUADRO, `rajada de ${p.fim - p.ini} ms`);
  for (let i = 1; i < r.length; i++) {
    const intervalo = r[i].ini - r[i - 1].ini;
    assert.ok(Math.abs(intervalo - INTERVALO_MS) <= 2 * QUADRO + 1, `intervalo ${intervalo}`);
  }
  // entre um pulo e outro, o olho fica parado
  let paradoMax = 0;
  for (let i = 1; i < r.length; i++) paradoMax = Math.max(paradoMax, r[i].ini - r[i - 1].fim);
  assert.ok(paradoMax >= INTERVALO_MS - SALTO_MAX_MS - 2 * QUADRO);
});

test('uma mudança menor que o limiar não vira pulo', () => {
  const { quadros } = simular(1500, (t) => (t < 100 ? [0, 0] : [LIMIAR * 0.5, 0]));
  assert.equal(rajadas(quadros).length, 0);
});

test('a duração do pulo cresce com a distância, de 100 a 150 ms', () => {
  const curto = rajadas(simular(1500, (t) => (t < 100 ? [0, 0] : [0.25, 0])).quadros)[0];
  const longo = rajadas(simular(1500, (t) => (t < 100 ? [0, 0] : [1.6, 0])).quadros)[0];
  assert.ok(longo.fim - longo.ini >= curto.fim - curto.ini);
});

test('o pulo mais comprido não passa de 150 ms nem o curto de 100 ms menos um quadro', () => {
  for (const alvo of [0.25, 0.8, 1.6]) {
    const r = rajadas(simular(1500, (t) => (t < 100 ? [0, 0] : [alvo, 0])).quadros)[0];
    const d = r.fim - r.ini;
    assert.ok(d <= SALTO_MAX_MS + QUADRO && d >= SALTO_MIN_MS - 2 * QUADRO, `${alvo}: ${d}`);
  }
});

test('rolagem: para baixo olha para baixo, para cima olha para cima', () => {
  assert.equal(direcaoDaRolagem(40, 16), 1);
  assert.equal(direcaoDaRolagem(-40, 16), -1);
});
test('rolagem: parada há um instante, os olhos voltam ao centro', () => {
  assert.equal(direcaoDaRolagem(40, ROLAGEM_MS + 1), 0);
  assert.equal(direcaoDaRolagem(0, 10), 0);
  assert.equal(direcaoDaRolagem(0.4, 10), 0);
});
