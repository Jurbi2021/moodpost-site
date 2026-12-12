// O nome do fim em Canvas 2D (docs/movimento.md, item 6 e a exceção do desempenho): as conexões grossas
// do quadro 9, que o cursor (ou o dedo) afasta e que voltam como uma mola. A geometria e as cores são
// lidas do SVG da seção, que é o que aparece sem JavaScript e com movimento reduzido.
// O laço só roda enquanto há ponto em movimento, e para fora da tela e com a aba escondida.
import { empurrao, mola, FORCA } from './nome-mola.ts';

const PASSO = 3; // a distância entre os pontos lidos de cada caminho, em unidades do desenho

/**
 * Um trecho que começa com `m` parte de onde o anterior acabou: sozinho, ele precisa do ponto de partida em
 * `M`. Os pares que sobram depois do primeiro são linhas relativas.
 */
function absoluto(parte: string, fim: { x: number; y: number }) {
  const numero = '[+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?';
  const m = parte.match(new RegExp(`^m[\\s,]*(${numero})[\\s,]*(${numero})[\\s,]*`));
  if (!m) return parte;
  const resto = parte.slice(m[0].length);
  return `M ${fim.x + Number(m[1])} ${fim.y + Number(m[2])} ${/^[+.\d-]/.test(resto) ? 'l ' : ''}${resto}`;
}

const svg = document.querySelector<SVGSVGElement>('#fim svg.nome-fim');
if (svg && !matchMedia('(prefers-reduced-motion: reduce)').matches) iniciar(svg);

interface Ponto {
  x: number; // a casa, em pixels do desenho
  y: number;
  dx: number; // o deslocamento e a velocidade dele
  dy: number;
  vx: number;
  vy: number;
}

function iniciar(svg: SVGSVGElement) {
  const cena = svg.closest<HTMLElement>('.cena')!;
  const canvas = document.createElement('canvas');
  canvas.className = 'nome-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // O desenho é lido de forma genérica: quaisquer caminhos (retos, curvos, com vários trechos ou dentro de
  // grupos com transform) e quaisquer círculos como portas. Nada aqui depende das letras.
  const desenhados = <T extends Element>(sel: string) => [...svg.querySelectorAll<T>(sel)].filter((el) => !el.closest('defs, clipPath, mask'));
  /** de um ponto do elemento para um ponto do viewBox (os transforms no caminho até o SVG) */
  const matriz = (el: SVGGraphicsElement) => svg.getScreenCTM()!.inverse().multiply(el.getScreenCTM()!);
  const ponto = (x: number, y: number): Ponto => ({ x, y, dx: 0, dy: 0, vx: 0, vy: 0 });

  /** quanto um transform com escala aumenta as espessuras e os raios */
  const ampliacao = (m: DOMMatrix) => Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  // um caminho de apoio, para medir um trecho de cada vez (um `d` pode ter vários trechos soltos)
  const apoio = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.append(apoio);

  const conexoes = desenhados<SVGPathElement>('path')
    .filter((path) => path !== apoio)
    .map((path) => {
      const m = matriz(path);
      let fim: DOMPoint | null = null;
      const trechos = (path.getAttribute('d') ?? '')
        .split(/(?=[Mm])/)
        .filter((parte) => parte.trim())
        .map((parte) => {
          apoio.setAttribute('d', fim ? absoluto(parte, fim) : parte);
          const total = apoio.getTotalLength();
          const n = Math.max(1, Math.ceil(total / PASSO));
          const lidos = Array.from({ length: n + 1 }, (_, i) => apoio.getPointAtLength((total * i) / n));
          fim = lidos[n];
          return lidos.map((local) => {
            const q = new DOMPoint(local.x, local.y).matrixTransform(m);
            return ponto(q.x, q.y);
          });
        });
      const estilo = getComputedStyle(path);
      return { cor: estilo.stroke, largura: parseFloat(estilo.strokeWidth) * ampliacao(m), trechos };
    });
  apoio.remove();
  const pontos = conexoes.flatMap((c) => c.trechos.flat());
  if (!pontos.length) return;
  // cada porta acompanha o ponto de conexão mais perto dela
  const portas = desenhados<SVGCircleElement>('circle').map((el) => {
    const m = matriz(el);
    const c = new DOMPoint(el.cx.baseVal.value, el.cy.baseVal.value).matrixTransform(m);
    const perto = (p: Ponto) => Math.hypot(p.x - c.x, p.y - c.y);
    const estilo = getComputedStyle(el);
    const preso = pontos.reduce((a, b) => (perto(b) < perto(a) ? b : a));
    return {
      ponto: preso,
      fora: { x: c.x - preso.x, y: c.y - preso.y }, // a porta mantém a posição dela em relação à linha
      r: el.r.baseVal.value * ampliacao(m),
      largura: parseFloat(estilo.strokeWidth) * ampliacao(m),
      cor: estilo.stroke,
      fundo: estilo.fill,
    };
  });

  // a área que o canvas cobre: a do desenho, mais o quanto o empurrão alcança
  const folga = FORCA + 20;
  const xs = pontos.map((p) => p.x);
  const ys = pontos.map((p) => p.y);
  const area = { x: Math.min(...xs) - folga, y: Math.min(...ys) - folga, l: 0, a: 0 };
  area.l = Math.max(...xs) + folga - area.x;
  area.a = Math.max(...ys) + folga - area.y;
  const caixa = svg.viewBox.baseVal;

  svg.after(canvas);
  svg.classList.add('no-canvas');

  // ---- o tamanho: o canvas acompanha o lugar do SVG ----------------------------------------------
  function medir() {
    const rs = svg.getBoundingClientRect();
    const rc = cena.getBoundingClientRect();
    if (!rs.width || !cena.offsetWidth) return;
    const escala = rc.width / cena.offsetWidth; // a câmera pode estar assentando o quadro (93% a 100%)
    const u = rs.width / escala / caixa.width; // 1 unidade do desenho, em pixels do layout
    const largura = area.l * u;
    const altura = area.a * u;
    canvas.style.left = `${(rs.left - rc.left) / escala + area.x * u}px`;
    canvas.style.top = `${(rs.top - rc.top) / escala + area.y * u}px`;
    canvas.style.width = `${largura}px`;
    canvas.style.height = `${altura}px`;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    desenhar();
  }

  function desenhar() {
    const k = canvas.width / area.l;
    ctx!.setTransform(k, 0, 0, k, -area.x * k, -area.y * k);
    ctx!.clearRect(area.x, area.y, area.l, area.a);
    ctx!.lineCap = 'round';
    ctx!.lineJoin = 'round';
    for (const c of conexoes) {
      ctx!.strokeStyle = c.cor;
      ctx!.lineWidth = c.largura;
      ctx!.beginPath();
      for (const trecho of c.trechos) trecho.forEach((p, i) => (i ? ctx!.lineTo(p.x + p.dx, p.y + p.dy) : ctx!.moveTo(p.x + p.dx, p.y + p.dy)));
      ctx!.stroke();
    }
    for (const porta of portas) {
      const p = porta.ponto;
      ctx!.beginPath();
      ctx!.arc(p.x + p.dx + porta.fora.x, p.y + p.dy + porta.fora.y, porta.r, 0, Math.PI * 2);
      ctx!.fillStyle = porta.fundo;
      ctx!.fill();
      ctx!.strokeStyle = porta.cor;
      ctx!.lineWidth = porta.largura;
      ctx!.stroke();
    }
  }

  // ---- o cursor e o dedo ----------------------------------------------------------------------------
  let cursor: { x: number; y: number } | null = null; // em pixels da janela
  let rodando = false;
  let visivel = false;
  let quadro = 0;
  let ultimo = 0;

  function acordar() {
    if (rodando || !visivel || document.hidden) return;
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
    const dt = Math.min(0.05, Math.max(0, (agora - ultimo) / 1000));
    ultimo = agora;
    let cx = 0;
    let cy = 0;
    if (cursor) {
      const r = canvas.getBoundingClientRect();
      cx = area.x + ((cursor.x - r.left) / r.width) * area.l;
      cy = area.y + ((cursor.y - r.top) / r.height) * area.a;
    }
    let mexendo = false;
    for (const p of pontos) {
      const [ax, ay] = cursor ? empurrao(p.x, p.y, cx, cy) : [0, 0];
      [p.dx, p.vx] = mola(p.dx, p.vx, ax, dt);
      [p.dy, p.vy] = mola(p.dy, p.vy, ay, dt);
      if (Math.abs(p.dx - ax) > 0.05 || Math.abs(p.dy - ay) > 0.05 || Math.abs(p.vx) > 0.5 || Math.abs(p.vy) > 0.5) mexendo = true;
      else {
        p.dx = ax;
        p.dy = ay;
        p.vx = p.vy = 0;
      }
    }
    desenhar();
    // parado (no lugar, ou empurrado sem o cursor andar), o laço dorme
    if (mexendo) quadro = requestAnimationFrame(tick);
    else rodando = false;
  }

  const mover = (x: number, y: number) => {
    cursor = { x, y };
    acordar();
  };
  const soltar = () => {
    if (!cursor) return;
    cursor = null;
    acordar();
  };
  addEventListener('pointermove', (e) => e.pointerType !== 'touch' && mover(e.clientX, e.clientY), { passive: true });
  document.documentElement.addEventListener('pointerleave', soltar);
  addEventListener('blur', soltar);
  // o dedo: ouvintes passivos, que não travam a rolagem
  const dedo = (e: TouchEvent) => e.touches[0] && mover(e.touches[0].clientX, e.touches[0].clientY);
  addEventListener('touchstart', dedo, { passive: true });
  addEventListener('touchmove', dedo, { passive: true });
  addEventListener('touchend', soltar, { passive: true });
  addEventListener('touchcancel', soltar, { passive: true });
  // a página rolou com o cursor parado: o nome passou por baixo dele
  addEventListener('scroll', () => cursor && acordar(), { passive: true });

  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel) acordar();
    else dormir();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? dormir() : acordar()));
  new ResizeObserver(medir).observe(cena);
  medir();
}
