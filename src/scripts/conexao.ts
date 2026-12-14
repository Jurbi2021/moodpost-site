// A curva da conexão da abertura, da porta do node até a ponta (docs/movimento.md, itens 3 e 5).
// Só contas, em pixels do desenho, para dar para testar.

export interface Ponto {
  x: number;
  y: number;
}

/** No desenho (quadro 1): `M247 582 C387 582 443.2 623.8 593.2 623.8`. As alças saem daí. */
const VAO = 346.2045454545455;
const ALCA_SAIDA = 140 / VAO;
const ALCA_CHEGADA = 150 / VAO;
const ALCA_MIN = 60;

/**
 * Da porta `a` até a ponta `b`. `reto` é o trecho reto que sai da porta: a sobra das telas largas,
 * onde o node fica na borda da tela. Perto do node, o trecho reto encolhe.
 */
export function caminhoConexao(a: Ponto, b: Ponto, reto = 0): string {
  const r = Math.max(0, Math.min(reto, b.x - a.x - ALCA_MIN));
  const x0 = a.x + r;
  const vao = Math.abs(b.x - x0);
  const c1 = x0 + Math.max(ALCA_MIN, vao * ALCA_SAIDA);
  const c2 = b.x - Math.max(ALCA_MIN, vao * ALCA_CHEGADA);
  const n = (v: number) => +v.toFixed(2);
  const inicio = r > 0 ? `M${n(a.x)} ${n(a.y)} L${n(x0)} ${n(a.y)}` : `M${n(a.x)} ${n(a.y)}`;
  return `${inicio} C${n(c1)} ${n(a.y)} ${n(c2)} ${n(b.y)} ${n(b.x)} ${n(b.y)}`;
}
