// A física do nome do fim (docs/movimento.md, item 6): o empurrão do cursor sobre os pontos de cada
// conexão e a mola que os traz de volta. Só contas, sem DOM, para dar para testar.

/** Raio do empurrão e o deslocamento no centro, em pixels do desenho. Tirados do quadro 10. */
export const RAIO = 220;
export const FORCA = 85;
/** A queda do empurrão com a distância, também do quadro 10: FORCA * (1 - d / RAIO) ^ QUEDA. */
export const QUEDA = 1.6;
/** Mola com amortecimento crítico: a volta leva cerca de 900 ms. */
export const OMEGA = 7.4;

/** Para onde o ponto (casa em x, y) é empurrado pelo cursor em (cx, cy): o deslocamento. */
export function empurrao(x: number, y: number, cx: number, cy: number): [number, number] {
  const dx = x - cx;
  const dy = y - cy;
  const d = Math.hypot(dx, dy);
  if (d >= RAIO) return [0, 0];
  const f = FORCA * (1 - d / RAIO) ** QUEDA;
  return d < 0.01 ? [0, f] : [(dx / d) * f, (dy / d) * f];
}

/**
 * Um passo da mola, em um eixo: [posição, velocidade] depois de `dt` segundos rumo ao `alvo`.
 * Voltando para casa (alvo 0), nunca passa do ponto.
 */
export function mola(x: number, v: number, alvo: number, dt: number): [number, number] {
  const a = x - alvo;
  const e = Math.exp(-OMEGA * dt);
  const t = (v + OMEGA * a) * dt;
  const nv = (v - OMEGA * t) * e;
  const nx = alvo + (a + t) * e;
  if (alvo === 0 && x !== 0 && Math.sign(nx) !== Math.sign(x)) return [0, 0];
  return [nx, nv];
}
