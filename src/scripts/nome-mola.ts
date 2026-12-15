// A física do nome do fim (docs/movimento.md, item 6): o puxão do cursor sobre os pontos das curvas, a
// mola que os traz de volta e a grade que cede. Só contas, sem DOM, para dar para testar. As medidas são
// em unidades do desenho (quadro 10).

/** O puxão nos pontos que ficam na curva: o raio e o deslocamento no centro. */
export const RAIO = 155;
export const FORCA = 24;
/** As alças acompanham o ponto delas e ainda recebem um puxão próprio, mais curto. */
export const RAIO_ALCA = 120;
export const FORCA_ALCA = 12.2;
/** Mola com amortecimento crítico. Voltando para casa, leva cerca de 900 ms; atrás do cursor, é mais viva. */
export const OMEGA = 7.4;
export const OMEGA_IDA = 14;

/** A grade: o raio em volta do cursor, o quanto um ponto cede e a distância do abraço da letra. */
export const RAIO_GRADE = 170;
export const CEDE = 5;
export const ABRACO = 46;

function rumo(x: number, y: number, cx: number, cy: number, raio: number, forca: number): [number, number] {
  const dx = cx - x;
  const dy = cy - y;
  const d = Math.hypot(dx, dy);
  if (d >= raio || d < 0.01) return [0, 0];
  const f = Math.min(d, forca * (1 - d / raio) ** 2); // nunca passa do cursor
  return [(dx / d) * f, (dy / d) * f];
}

/** O deslocamento de um ponto da curva (casa em x, y) com o cursor em (cx, cy). */
export function puxao(x: number, y: number, cx: number, cy: number): [number, number] {
  return rumo(x, y, cx, cy, RAIO, FORCA);
}

/** O deslocamento de uma alça: o do ponto dela (casa em ax, ay) mais o próprio, até o teto de FORCA. */
export function puxaoAlca(x: number, y: number, ax: number, ay: number, cx: number, cy: number): [number, number] {
  const [px, py] = puxao(ax, ay, cx, cy);
  const [qx, qy] = rumo(x, y, cx, cy, RAIO_ALCA, FORCA_ALCA);
  const tx = px + qx;
  const ty = py + qy;
  const t = Math.hypot(tx, ty);
  return t > FORCA ? [(tx / t) * FORCA, (ty / t) * FORCA] : [tx, ty];
}

/** Quanto um ponto da grade sente o cursor (de 1, nele, a 0, no raio) e para onde cede, para longe. */
export function grade(x: number, y: number, cx: number, cy: number): { peso: number; dx: number; dy: number } {
  const dx = x - cx;
  const dy = y - cy;
  const d = Math.hypot(dx, dy);
  if (d >= RAIO_GRADE) return { peso: 0, dx: 0, dy: 0 };
  const peso = (1 - d / RAIO_GRADE) ** 2;
  const f = d < 0.01 ? 0 : (CEDE * peso) / d;
  return { peso, dx: dx * f, dy: dy * f };
}

/**
 * Um passo da mola, em um eixo: [posição, velocidade] depois de `dt` segundos rumo ao `alvo`.
 * Voltando para casa (alvo 0), nunca passa do ponto.
 */
export function mola(x: number, v: number, alvo: number, dt: number, omega = OMEGA): [number, number] {
  const a = x - alvo;
  const e = Math.exp(-omega * dt);
  const t = (v + omega * a) * dt;
  const nv = (v - omega * t) * e;
  const nx = alvo + (a + t) * e;
  if (alvo === 0 && x !== 0 && Math.sign(nx) !== Math.sign(x)) return [0, 0];
  return [nx, nv];
}
