// As poses do Moody C2 no site. A fonte são os quadros de design/telas/trailer.dc.html;
// a regra (quatro curvas `M x y C x y x y x y` por pose, o mesmo número de pontos, para a troca
// poder interpolar) é a de marca/Moody.md. O componente Moody.astro (no servidor) e o motor
// moody.ts (no navegador) leem este arquivo: os dados são um só.

export type NomePose = 'puxando' | 'present' | 'recorte' | 'apontando' | 'contente' | 'comemorando' | 'plugUpRight' | 'solto' | 'aceito' | 'apontandoContente';

/** x0 y0, x1 y1, x2 y2, x3 y3: a curva `M x0 y0 C x1 y1 x2 y2 x3 y3`. */
export type Braco = readonly [number, number, number, number, number, number, number, number];

export interface Pose {
  /** esquerda de cima, esquerda de baixo, direita de cima, direita de baixo */
  bracos: readonly [Braco, Braco, Braco, Braco];
  /** 1 onde o braço segura algo (a mão fica na ponta dele) */
  maos: readonly [number, number, number, number];
  /** 1 com as portas vazias nas pontas dos quatro braços (só o rosto Aceito, como no app) */
  portas?: 0 | 1;
  olhos: 'pontos' | 'arco';
  boca: 'sorriso' | 'o';
  /** deslocamento dos olhos em relação ao rosto de frente, em unidades do desenho do Moody */
  olhar: readonly [number, number];
  /** deslocamento da boca */
  boca_d: readonly [number, number];
  /** 1 quando o desenho está espelhado (o reflexo e a luz da cabeça passam para o outro lado) */
  espelho: 0 | 1;
}

const LE_NORMAL: Braco = [33.5, 24, 25, 24, 22, 9, 12, 8];
const LB_NORMAL: Braco = [33.5, 24, 25, 24, 22, 39, 12, 40];
const LE_ESTICADO: Braco = [33.5, 24, 26, 24, 16, 25, 2, 25];
const LB_PUXANDO: Braco = [33.5, 24, 27, 28, 22, 38, 16, 41];
const RE_NORMAL: Braco = [62.5, 24, 71, 24, 74, 9, 84, 8];
const RB_NORMAL: Braco = [62.5, 24, 71, 24, 74, 39, 84, 40];
const RE_ESTICADO: Braco = [62.5, 24, 72, 24, 82, 22, 96, 20];
const RE_RECORTE: Braco = [62.5, 24, 72, 24, 80, 30, 94, 34];
// o braço direito na diagonal, levando a ponta da conexão até a entrada do Post (quadro 6)
const RE_PLUG: Braco = [62.5, 24, 72, 18, 80, 4, 92, -12];

// o rosto Aceito (marca/Moody.md): os dois braços de cima sobem e os de baixo se juntam a eles
const E_ACEITO: Braco = [33.5, 24, 24, 24, 18, 14, 16, 3];
const D_ACEITO: Braco = [62.5, 24, 72, 24, 78, 14, 80, 3];

const espelharBraco = (b: Braco): Braco => b.map((v, i) => (i % 2 === 0 ? 96 - v : v)) as unknown as Braco;

/**
 * O mesmo desenho visto de lado, sem girar o SVG: cada ponto vai de x para 96 - x (o rosto do
 * Moody é centrado em x = 48) e os braços trocam de lado. Os olhos e a boca são desenhados um
 * pouco à direita do centro, e o espelho devolve a diferença.
 */
export function espelhar(p: Pose): Pose {
  const [le, lb, re, rb] = p.bracos;
  const [ml, mb, mr, mrb] = p.maos;
  const deslocaOlhos = p.olhos === 'arco' ? -4.0 : -2.4;
  const deslocaBoca = p.boca === 'o' ? -1.0 : -1.2;
  return {
    bracos: [espelharBraco(re), espelharBraco(rb), espelharBraco(le), espelharBraco(lb)],
    maos: [mr, mrb, ml, mb],
    portas: p.portas,
    olhos: p.olhos,
    boca: p.boca,
    olhar: [deslocaOlhos - p.olhar[0], p.olhar[1]],
    boca_d: [deslocaBoca - p.boca_d[0], p.boca_d[1]],
    espelho: p.espelho === 1 ? 0 : 1,
  };
}

export const POSES: Record<NomePose, Pose> = {
  // Quadro 1: puxa a conexão com a mão esquerda
  puxando: {
    bracos: [LE_ESTICADO, LB_PUXANDO, RE_NORMAL, RB_NORMAL],
    maos: [1, 0, 0, 0],
    olhos: 'pontos',
    boca: 'sorriso',
    olhar: [0, 0],
    boca_d: [0, 0],
    espelho: 0,
  },
  // Abertura: entregou a ponta da conexão para a pessoa (mãos vazias) e olha para ela
  solto: {
    bracos: [LE_NORMAL, LB_NORMAL, RE_NORMAL, RB_NORMAL],
    maos: [0, 0, 0, 0],
    olhos: 'pontos',
    boca: 'sorriso',
    olhar: [0, 0],
    boca_d: [0, 0],
    espelho: 0,
  },
  // Quadro "depois dos cliques": o rosto Aceito do app, por 2 segundos depois de um Aceitar
  aceito: {
    bracos: [E_ACEITO, E_ACEITO, D_ACEITO, D_ACEITO],
    maos: [0, 0, 0, 0],
    portas: 1,
    olhos: 'arco',
    boca: 'sorriso',
    olhar: [-2.0, 0],
    boca_d: [-0.6, 0],
    espelho: 0,
  },
  // Quadro 3: apresenta o pedido da IA, segurando o cartão pela ponta com a mão direita e olhando para o Aceitar
  present: {
    bracos: [LE_NORMAL, LB_NORMAL, RE_ESTICADO, RB_NORMAL],
    maos: [0, 0, 1, 0],
    olhos: 'pontos',
    boca: 'sorriso',
    olhar: [1.0, -1.2],
    boca_d: [0.5, 0],
    espelho: 0,
  },
  // Quadro 6: liga o Texto ao Post, com o braço direito na diagonal, segurando a ponta da conexão na porta
  plugUpRight: {
    bracos: [LE_NORMAL, LB_NORMAL, RE_PLUG, RB_NORMAL],
    maos: [0, 0, 1, 0],
    olhos: 'pontos',
    boca: 'sorriso',
    olhar: [0.4, -2.2],
    boca_d: [0.2, 0],
    espelho: 0,
  },
  // Quadro 4: puxa o canto do recorte (o desenho vira o Moody de lado: aqui já vem espelhado)
  recorte: espelhar({
    bracos: [LE_NORMAL, LB_NORMAL, RE_RECORTE, RB_NORMAL],
    maos: [0, 0, 1, 0],
    olhos: 'pontos',
    boca: 'o',
    olhar: [-2.8, 1.0],
    boca_d: [-0.8, 0],
    espelho: 0,
  }),
  // Quadro 5: aponta o Threads e o X (também espelhado)
  apontando: espelhar({
    bracos: [LE_NORMAL, LB_NORMAL, RE_RECORTE, RB_NORMAL],
    maos: [0, 0, 1, 0],
    olhos: 'pontos',
    boca: 'o',
    olhar: [0.2, 0.8],
    boca_d: [0.7, 0],
    espelho: 0,
  }),
  // Quadro 5c: ainda apontando, já contente (só os olhos mudam)
  apontandoContente: espelhar({
    bracos: [LE_NORMAL, LB_NORMAL, RE_RECORTE, RB_NORMAL],
    maos: [0, 0, 1, 0],
    olhos: 'arco',
    boca: 'o',
    olhar: [-3.4, 1.2],
    boca_d: [0.7, 0],
    espelho: 0,
  }),
  // Quadro 6: pequeno, contente. Os quatro braços de "Por perto" (marca/Moody.md)
  contente: {
    bracos: [LE_NORMAL, LB_NORMAL, RE_NORMAL, RB_NORMAL],
    maos: [0, 0, 0, 0],
    olhos: 'arco',
    boca: 'sorriso',
    olhar: [0, 0],
    boca_d: [0.4, 0],
    espelho: 0,
  },
  // Quadro 7: comemora, de braços abertos
  comemorando: {
    bracos: [LE_ESTICADO, LB_NORMAL, RE_ESTICADO, RB_NORMAL],
    maos: [1, 0, 1, 0],
    olhos: 'arco',
    boca: 'sorriso',
    olhar: [-2.0, 0],
    boca_d: [-0.6, 0],
    espelho: 0,
  },
};

// ---- o vetor da pose: tudo o que a troca interpola, em números ---------------------------------
// 0..31 braços; 32..35 mãos; 36 olhos em arco (0 pontos, 1 arco); 37 boca "o" (0 sorriso, 1 o);
// 38..39 olhar; 40..41 deslocamento da boca; 42 espelho (0 de frente, 1 de lado); 43 portas nas pontas.

export const TAMANHO = 44;
export type Vetor = number[];

export function vetor(p: Pose): Vetor {
  return [
    ...p.bracos.flat(),
    ...p.maos,
    p.olhos === 'arco' ? 1 : 0,
    p.boca === 'o' ? 1 : 0,
    ...p.olhar,
    ...p.boca_d,
    p.espelho,
    p.portas ?? 0,
  ];
}

/** a + (b - a) * t, ponto a ponto. Com t acima de 1 (o "Passa e volta"), passa do alvo e volta. */
export function misturar(a: Vetor, b: Vetor, t: number): Vetor {
  if (t === 0) return a.slice();
  if (t === 1) return b.slice();
  const r = new Array<number>(TAMANHO);
  for (let i = 0; i < TAMANHO; i++) r[i] = a[i] + (b[i] - a[i]) * t;
  return r;
}

/** O atributo `d` de um braço (os 8 números do vetor, a partir de `de`). */
export function caminho(v: readonly number[], de: number): string {
  const n = (i: number) => +v[de + i].toFixed(2);
  return `M${n(0)} ${n(1)} C${n(2)} ${n(3)} ${n(4)} ${n(5)} ${n(6)} ${n(7)}`;
}

export const limitar = (x: number) => Math.min(1, Math.max(0, x));
