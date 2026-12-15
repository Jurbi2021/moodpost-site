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
 * onde o node fica na borda da tela. Perto do node, o trecho reto encolhe. `alcaMin` é o menor tamanho das
 * alças: no celular, onde os nodes ficam a poucos pixels, elas são curtas (14).
 */
export function caminhoConexao(a: Ponto, b: Ponto, reto = 0, alcaMin = ALCA_MIN): string {
  const r = Math.max(0, Math.min(reto, b.x - a.x - alcaMin));
  const x0 = a.x + r;
  const vao = Math.abs(b.x - x0);
  const c1 = x0 + Math.max(alcaMin, vao * ALCA_SAIDA);
  const c2 = b.x - Math.max(alcaMin, vao * ALCA_CHEGADA);
  const inicio = r > 0 ? `M${n(a.x)} ${n(a.y)} L${n(x0)} ${n(a.y)}` : `M${n(a.x)} ${n(a.y)}`;
  return `${inicio} C${n(c1)} ${n(a.y)} ${n(c2)} ${n(b.y)} ${n(b.x)} ${n(b.y)}`;
}

const n = (v: number) => +v.toFixed(2);
const curva = (a: Ponto, c1: Ponto, c2: Ponto, b: Ponto) =>
  `M${n(a.x)} ${n(a.y)} C${n(c1.x)} ${n(c1.y)} ${n(c2.x)} ${n(c2.y)} ${n(b.x)} ${n(b.y)}`;

/** De cima para baixo, da borda de uma caixa à de outra (o chat até o painel do Moody, no quadro 3). */
export function caminhoVertical(a: Ponto, b: Ponto): string {
  const vao = b.y - a.y;
  return curva(a, { x: a.x, y: a.y + vao * 0.56 }, { x: b.x - (b.x - a.x) * 0.03, y: b.y - vao * 0.35 }, b);
}

/** Passando por `via`, deitada ali, para contornar um node no meio do caminho (quadro 3b). */
export function caminhoComDesvio(a: Ponto, via: Ponto, b: Ponto): string {
  const ida = via.x - a.x;
  const volta = b.x - via.x;
  return (
    curva(a, { x: a.x + ida * 0.54, y: a.y }, { x: via.x - ida * 0.3, y: via.y }, via) +
    ` C${n(via.x + volta * 0.65)} ${n(via.y)} ${n(b.x - volta * 0.46)} ${n(b.y)} ${n(b.x)} ${n(b.y)}`
  );
}
