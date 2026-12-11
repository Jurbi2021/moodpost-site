// O motor do Moody: troca de pose, piscar e olhar. Docs/movimento.md, item 5.
//   - a troca de pose é a interpolação dos braços (mesmo número de pontos), 400 a 600 ms, com
//     Geo All Day; só a comemoração usa o "Passa e volta" (cerca de 3%);
//   - o piscar: 140 ms, a cada 4 a 7 s, só com a aba visível e o Moody à vista, nunca de olhos em arco;
//   - o olhar: o da pose, mais o cursor (na abertura inteiro, nas outras seções com metade da força),
//     com atraso de uns 300 ms.
// Um único laço de requestAnimationFrame para todos os Moodys, parado quando nenhum está à vista.
// Os braços vão pelo atributo `d`, por código, porque o Safari não aplica a propriedade `d` do CSS.

import { POSES, TAMANHO, vetor, misturar, caminho, limitar, type NomePose, type Vetor } from './moody-poses.ts';
import { geoAllDay, passaEVolta } from './curvas.ts';

const OLHAR_MAX = 1.6; // deslocamento máximo do cursor, em unidades do desenho do Moody
const PISCAR_MS = 140;
const PISCAR_MIN = 0.12;
const sorteio = () => 4000 + Math.random() * 3000;

export interface OpcoesTroca {
  ms?: number;
  curva?: (x: number) => number;
}

export class Moody {
  svg: SVGSVGElement;
  pose: NomePose;
  /** o que está desenhado agora (no meio de uma troca, fica entre duas poses) */
  atual: Vetor;
  forca: number;
  largura: number;
  /** virado de lado (scaleX(-1)): o olhar do cursor inverte no eixo x */
  espelhado: boolean;
  visivel = false;

  private bracos: SVGPathElement[];
  private maos: SVGCircleElement[];
  private pontos: SVGGElement;
  private arco: SVGGElement;
  private sorriso: SVGGElement;
  private boca_o: SVGGElement;

  private troca: { de: Vetor; para: Vetor; t0: number; ms: number; curva: (x: number) => number } | null = null;
  private olharX = 0;
  private olharY = 0;
  private proximoPiscar = 0;
  private piscarDesde = -1;

  constructor(svg: SVGSVGElement) {
    this.svg = svg;
    this.pose = (svg.dataset.pose as NomePose) ?? 'puxando';
    this.atual = vetor(POSES[this.pose]);
    this.forca = Number(svg.dataset.forcaCursor ?? 0.5);
    this.largura = Number(svg.dataset.largura ?? 100);
    this.espelhado = svg.dataset.espelhado === '1';
    const q = <T extends Element>(s: string) => svg.querySelector<T>(s)!;
    this.bracos = [0, 1, 2, 3].map((i) => q<SVGPathElement>(`[data-braco="${i}"]`));
    this.maos = [0, 1, 2, 3].map((i) => q<SVGCircleElement>(`[data-mao="${i}"]`));
    this.pontos = q('[data-olhos-pontos]');
    this.arco = q('[data-olhos-arco]');
    this.sorriso = q('[data-boca-sorriso]');
    this.boca_o = q('[data-boca-o]');
    this.olharX = this.atual[38];
    this.olharY = this.atual[39];
  }

  get trocando() {
    return this.troca !== null;
  }

  /** Troca de pose. Se já estiver trocando, continua de onde está. A comemoração usa o "Passa e volta". */
  irPara(nome: NomePose, op: OpcoesTroca = {}) {
    const curva = op.curva ?? (nome === 'comemorando' ? passaEVolta : geoAllDay);
    const ms = op.ms ?? 500;
    this.pose = nome;
    this.svg.dataset.pose = nome;
    this.troca = { de: this.atual, para: vetor(POSES[nome]), t0: performance.now(), ms, curva };
    acordar();
  }

  /** Um passo do laço. Devolve true se algo mudou na tela. */
  passo(agora: number, dt: number, cursor: { x: number; y: number } | null) {
    // a troca de pose
    if (this.troca) {
      const { de, para, t0, ms, curva } = this.troca;
      const f = limitar((agora - t0) / ms);
      this.atual = misturar(de, para, curva(f));
      if (f >= 1) {
        this.atual = para.slice();
        this.troca = null;
      }
      this.desenharPose();
    }

    // o olhar: o da pose mais o cursor (com a força desta instância)
    let cx = 0;
    let cy = 0;
    if (cursor) {
      const r = this.svg.getBoundingClientRect();
      const px = r.width / 88; // pixels por unidade do desenho do Moody
      const cabecaX = this.espelhado ? r.right - (48 - 4) * px : r.left + (48 - 4) * px;
      const cabecaY = r.top + (24 + 2) * px;
      const dx = cursor.x - cabecaX;
      const dy = cursor.y - cabecaY;
      const d = Math.hypot(dx, dy) || 1;
      const u = r.width / this.largura; // 1 pixel do desenho do site, em pixels da tela
      const intensidade = Math.min(1, d / (300 * u)) * OLHAR_MAX * this.forca;
      cx = (this.espelhado ? -dx / d : dx / d) * intensidade;
      cy = (dy / d) * intensidade;
    }
    const k = 1 - Math.exp(-dt / 0.1);
    this.olharX += (this.atual[38] + cx - this.olharX) * k;
    this.olharY += (this.atual[39] + cy - this.olharY) * k;

    // o piscar (só com olhos de ponto à vista)
    let escala = 1;
    const pontosVisiveis = this.atual[36] < 0.5;
    if (this.piscarDesde < 0 && agora >= this.proximoPiscar && pontosVisiveis) {
      this.piscarDesde = agora;
      this.proximoPiscar = agora + sorteio();
    }
    if (this.piscarDesde >= 0) {
      const f = (agora - this.piscarDesde) / PISCAR_MS;
      if (f >= 1) this.piscarDesde = -1;
      else escala = 1 - (1 - PISCAR_MIN) * (1 - Math.abs(2 * f - 1));
    }

    const ox = this.olharX.toFixed(3);
    const oy = this.olharY.toFixed(3);
    this.pontos.setAttribute(
      'transform',
      `translate(${ox} ${oy}) translate(0 22.4) scale(1 ${escala.toFixed(3)}) translate(0 -22.4)`,
    );
    this.arco.setAttribute('transform', `translate(${ox} ${oy})`);
    const bx = (this.atual[40] + (this.olharX - this.atual[38]) * 0.5).toFixed(3);
    const by = (this.atual[41] + (this.olharY - this.atual[39]) * 0.5).toFixed(3);
    this.sorriso.setAttribute('transform', `translate(${bx} ${by})`);
    this.boca_o.setAttribute('transform', `translate(${bx} ${by})`);
  }

  /** Reinicia o relógio do piscar quando o Moody volta à vista. */
  reiniciarPiscar(agora: number) {
    this.piscarDesde = -1;
    this.proximoPiscar = agora + sorteio();
  }

  private desenharPose() {
    const v = this.atual;
    for (let i = 0; i < 4; i++) {
      this.bracos[i].setAttribute('d', caminho(v, i * 8));
      this.maos[i].setAttribute('cx', String(+v[i * 8 + 6].toFixed(2)));
      this.maos[i].setAttribute('cy', String(+v[i * 8 + 7].toFixed(2)));
      this.maos[i].setAttribute('opacity', String(limitar(v[32 + i])));
    }
    const arco = limitar(v[36]);
    const o = limitar(v[37]);
    this.pontos.setAttribute('opacity', String(1 - arco));
    this.arco.setAttribute('opacity', String(arco));
    this.sorriso.setAttribute('opacity', String(1 - o));
    this.boca_o.setAttribute('opacity', String(o));
  }
}

// ---- o laço compartilhado -----------------------------------------------------------------------
const todos: Moody[] = [];
let rodando = false;
let quadro = 0;
let ultimo = 0;
let cursor: { x: number; y: number } | null = null;
const mouseFino = matchMedia('(hover: hover) and (pointer: fine)').matches;

function acordar() {
  if (rodando || document.hidden) return;
  if (!todos.some((m) => m.visivel || m.trocando)) return;
  rodando = true;
  ultimo = performance.now();
  quadro = requestAnimationFrame(tick);
}

function dormir() {
  rodando = false;
  cancelAnimationFrame(quadro);
}

function tick(agora: number) {
  if (!rodando) return;
  const dt = Math.min(0.05, (agora - ultimo) / 1000);
  ultimo = agora;
  let alguem = false;
  for (const m of todos) {
    if (!m.visivel && !m.trocando) continue;
    alguem = true;
    m.passo(agora, dt, mouseFino ? cursor : null);
  }
  if (!alguem) return dormir();
  quadro = requestAnimationFrame(tick);
}

/** Liga um Moody ao laço. Só anima com a página à vista e sem movimento reduzido. */
export function registrar(svg: SVGSVGElement): Moody {
  const m = new Moody(svg);
  todos.push(m);
  new IntersectionObserver(
    ([e]) => {
      const antes = m.visivel;
      m.visivel = e.isIntersecting;
      if (m.visivel && !antes) m.reiniciarPiscar(performance.now() + 800);
      acordar();
    },
    { threshold: 0 },
  ).observe(svg);
  return m;
}

if (mouseFino) {
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    cursor = { x: e.clientX, y: e.clientY };
    acordar();
  });
  document.documentElement.addEventListener('pointerleave', () => (cursor = null));
}
document.addEventListener('visibilitychange', () => (document.hidden ? dormir() : acordar()));

export { TAMANHO };
