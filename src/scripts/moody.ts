// O motor do Moody: troca de pose, piscar e olhar. Docs/movimento.md, item 5.
//   - a troca de pose é a interpolação dos braços (mesmo número de pontos), 400 a 600 ms, com
//     Geo All Day; só a comemoração usa o "Passa e volta" (cerca de 3%);
//   - o piscar: 140 ms, a cada 4 a 7 s, só com a aba visível e o Moody à vista, nunca de olhos em arco;
//   - o olhar: o da pose, mais o cursor (na abertura inteiro, nas outras seções com metade da força).
//     O olho não desliza: espera o atraso de uns 300 ms e chega num pulo curto (olhar.ts).
// Um único laço de requestAnimationFrame para todos os Moodys, parado quando nenhum está à vista.
// Cada quadro lê primeiro (retângulos) e escreve depois, e só escreve o que mudou.
// Os braços vão pelo atributo `d`, por código, porque o Safari não aplica a propriedade `d` do CSS.

import { composicaoCelular } from './modo.ts';
import { POSES, TAMANHO, vetor, misturar, caminho, limitar, type NomePose, type Vetor } from './moody-poses.ts';
import { geoAllDay, passaEVolta } from './curvas.ts';
import { andar, type Caminhada } from './andar.ts';
import { Olhar, direcaoDaRolagem } from './olhar.ts';

const OLHAR_MAX = 1.6; // deslocamento máximo do cursor, em unidades do desenho do Moody
const PULO_MIN_PX = 0.5; // o cursor só vira pulo se o olho andaria ao menos meio pixel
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
  visivel = false;
  /** para onde ele olha em vez do cursor (em pixels da tela) */
  alvo: { x: number; y: number } | null = null;
  private caminhada: Caminhada | null = null;
  private corpo: SVGGElement;
  private sombra: SVGElement;

  private bracos: SVGPathElement[];
  private maos: SVGCircleElement[];
  private portas: SVGCircleElement[];
  private pontos: SVGGElement;
  private arco: SVGGElement;
  private sorriso: SVGGElement;
  private boca_o: SVGGElement;
  private cabecaEsp: SVGElement;
  private reflexos: SVGElement[];

  private troca: { de: Vetor; para: Vetor; t0: number; ms: number; curva: (x: number) => number } | null = null;
  private olhar = new Olhar();
  private desejoX = 0;
  private desejoY = 0;
  private pxPorUnidade = 1;
  private proximoPiscar = 0;
  private piscarDesde = -1;
  /** o último valor escrito em cada atributo: só se escreve o que mudou */
  private escrito = new Map<Element, Map<string, string>>();

  constructor(svg: SVGSVGElement) {
    this.svg = svg;
    this.pose = (svg.dataset.pose as NomePose) ?? 'puxando';
    this.atual = vetor(POSES[this.pose]);
    this.forca = Number(svg.dataset.forcaCursor ?? 0.5);
    this.largura = Number((composicaoCelular() && svg.dataset.larguraCelular) || svg.dataset.largura || 100);
    const q = <T extends Element>(s: string) => svg.querySelector<T>(s)!;
    this.bracos = [0, 1, 2, 3].map((i) => q<SVGPathElement>(`[data-braco="${i}"]`));
    this.maos = [0, 1, 2, 3].map((i) => q<SVGCircleElement>(`[data-mao="${i}"]`));
    this.portas = [0, 1, 2, 3].map((i) => q<SVGCircleElement>(`[data-porta-braco="${i}"]`));
    this.corpo = q('[data-corpo]');
    this.sombra = q('[data-sombra]');
    this.pontos = q('[data-olhos-pontos]');
    this.arco = q('[data-olhos-arco]');
    this.sorriso = q('[data-boca-sorriso]');
    this.boca_o = q('[data-boca-o]');
    this.cabecaEsp = q('[data-cabeca-esp]'); // a cabeça de frente fica sempre opaca; a de lado entra por cima
    this.reflexos = [q('[data-reflexo]'), q('[data-reflexo-esp]')];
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

  /** Pose guiada por quem controla o tempo (a rolagem da câmera): de `de` para `para`, com t de 0 a 1. */
  ficarEntre(de: NomePose, para: NomePose, t: number) {
    this.troca = null;
    this.atual = misturar(vetor(POSES[de]), vetor(POSES[para]), t);
    this.pose = t >= 0.5 ? para : de;
    this.desenharPose();
  }

  /**
   * Os passos (item 5): a distância já percorrida e a do trajeto, em pixels do desenho, e a direção.
   * Sem argumentos, ou no fim do trajeto, ele fica parado na pose.
   */
  caminhar(d = 0, total = 0, dx = 1, dy = 0) {
    const k = 88 / this.largura; // pixels do desenho do site -> unidades do desenho do Moody
    const n = Math.hypot(dx, dy) || 1;
    this.caminhada = d > 0 && d < total ? { d: d * k, total: total * k, dir: [dx / n, dy / n] } : null;
    this.desenharPose();
  }

  /** Leitura do quadro (sem escrever nada): onde o cursor manda o olho estar. */
  ler(doMouse: { x: number; y: number } | null, rolagem: -1 | 0 | 1 = 0) {
    const cursor = this.alvo ?? doMouse;
    if (!cursor) {
      // sem mouse (celular), os olhos acompanham a direção da rolagem
      this.desejoX = 0;
      this.desejoY = rolagem * OLHAR_MAX * this.forca;
      return;
    }
    const r = this.svg.getBoundingClientRect();
    const px = r.width / 88; // pixels por unidade do desenho do Moody
    this.pxPorUnidade = px;
    const cabecaX = r.left + (48 - 4) * px;
    const cabecaY = r.top + (24 + 2) * px;
    const dx = cursor.x - cabecaX;
    const dy = cursor.y - cabecaY;
    const d = Math.hypot(dx, dy) || 1;
    const u = r.width / this.largura; // 1 pixel do desenho do site, em pixels da tela
    const intensidade = Math.min(1, d / (300 * u)) * OLHAR_MAX * this.forca;
    this.desejoX = (dx / d) * intensidade;
    this.desejoY = (dy / d) * intensidade;
  }

  /** Escrita do quadro: a pose, o olhar e o piscar. */
  escrever(agora: number) {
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

    // o olhar: o da pose mais o pulo do cursor
    this.olhar.passo(agora, this.desejoX, this.desejoY, PULO_MIN_PX / this.pxPorUnidade, OLHAR_MAX * this.forca);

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

    const ox = (this.atual[38] + this.olhar.x).toFixed(3);
    const oy = (this.atual[39] + this.olhar.y).toFixed(3);
    this.definir(
      this.pontos,
      'transform',
      escala === 1 ? `translate(${ox} ${oy})` : `translate(${ox} ${oy}) translate(0 22.4) scale(1 ${escala.toFixed(3)}) translate(0 -22.4)`,
    );
    this.definir(this.arco, 'transform', `translate(${ox} ${oy})`);
    const bx = (this.atual[40] + this.olhar.x * 0.5).toFixed(3);
    const by = (this.atual[41] + this.olhar.y * 0.5).toFixed(3);
    this.definir(this.sorriso, 'transform', `translate(${bx} ${by})`);
    this.definir(this.boca_o, 'transform', `translate(${bx} ${by})`);
  }

  /** Reinicia o relógio do piscar quando o Moody volta à vista. */
  reiniciarPiscar(agora: number) {
    this.piscarDesde = -1;
    this.proximoPiscar = agora + sorteio();
  }

  /** setAttribute só se o valor mudou (nada de redesenhar um Moody parado). */
  private definir(el: Element, nome: string, valor: string) {
    let m = this.escrito.get(el);
    if (!m) this.escrito.set(el, (m = new Map()));
    if (m.get(nome) === valor) return;
    m.set(nome, valor);
    el.setAttribute(nome, valor);
  }

  private desenharPose() {
    const passo = this.caminhada ? andar(this.atual, this.caminhada) : null;
    const v = passo?.v ?? this.atual;
    const sobe = passo ? passo.sobe.toFixed(2) : '0';
    this.definir(this.corpo, 'transform', `translate(0 ${-sobe})`);
    this.definir(this.sombra, 'transform', `translate(0 ${sobe})`);
    for (let i = 0; i < 4; i++) {
      this.definir(this.bracos[i], 'd', caminho(v, i * 8));
      this.definir(this.maos[i], 'cx', String(+v[i * 8 + 6].toFixed(2)));
      this.definir(this.maos[i], 'cy', String(+v[i * 8 + 7].toFixed(2)));
      this.definir(this.maos[i], 'opacity', String(limitar(v[32 + i])));
      this.definir(this.portas[i], 'cx', String(+v[i * 8 + 6].toFixed(2)));
      this.definir(this.portas[i], 'cy', String(+v[i * 8 + 7].toFixed(2)));
      this.definir(this.portas[i], 'opacity', String(limitar(v[43])));
    }
    const arco = limitar(v[36]);
    const o = limitar(v[37]);
    this.definir(this.pontos, 'opacity', String(1 - arco));
    this.definir(this.arco, 'opacity', String(arco));
    this.definir(this.sorriso, 'opacity', String(1 - o));
    this.definir(this.boca_o, 'opacity', String(o));
    const esp = limitar(v[42]);
    this.definir(this.cabecaEsp, 'opacity', String(esp));
    this.definir(this.reflexos[0], 'opacity', String(1 - esp));
    this.definir(this.reflexos[1], 'opacity', String(esp));
  }
}

// ---- o laço compartilhado -----------------------------------------------------------------------
const todos: Moody[] = [];
const porSvg = new WeakMap<SVGSVGElement, Moody>();

/** O Moody ligado a este SVG (se já foi registrado). */
export const obterMoody = (svg: SVGSVGElement) => porSvg.get(svg);
let rodando = false;
let quadro = 0;
let ultimo = 0;
let cursor: { x: number; y: number } | null = null;
const mouseFino = matchMedia('(hover: hover) and (pointer: fine)').matches;
// sem mouse: o quanto e quando a página rolou por último
let dyRolagem = 0;
let tRolagem = 0;
let yAntes = scrollY;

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
  ultimo = agora;
  const ativos = todos.filter((m) => m.visivel || m.trocando);
  if (ativos.length === 0) return dormir();
  // primeiro se lê (retângulos), depois se escreve: sem forçar layout no meio do quadro
  const rolagem = mouseFino ? 0 : direcaoDaRolagem(dyRolagem, agora - tRolagem);
  for (const m of ativos) m.ler(mouseFino ? cursor : null, rolagem);
  for (const m of ativos) m.escrever(agora);
  quadro = requestAnimationFrame(tick);
}

/** Liga um Moody ao laço. Só anima com a página à vista e sem movimento reduzido. */
export function registrar(svg: SVGSVGElement): Moody {
  const m = new Moody(svg);
  todos.push(m);
  porSvg.set(svg, m);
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

if (!mouseFino) {
  addEventListener(
    'scroll',
    () => {
      dyRolagem = scrollY - yAntes;
      yAntes = scrollY;
      tRolagem = performance.now();
      acordar();
    },
    { passive: true },
  );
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
