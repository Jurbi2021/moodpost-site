// O nome do fim em Canvas 2D (docs/movimento.md, item 6 e a exceção do desempenho): as conexões grossas
// do quadro 9, que o cursor (ou o dedo) afasta e que voltam como uma mola. A geometria e as cores são
// lidas do SVG da seção, que é o que aparece sem JavaScript e com movimento reduzido.
// O laço só roda enquanto há ponto em movimento, e para fora da tela e com a aba escondida.
import { empurrao, mola } from './nome-mola.ts';

const svg = document.querySelector<SVGSVGElement>('#fim svg.nome-fim');
if (svg && !matchMedia('(prefers-reduced-motion: reduce)').matches) iniciar(svg);

// a faixa do desenho que o canvas cobre: o nome vai de y=190 a 344, e o empurrão anda até 85
const TOPO = 80;
const ALTURA = 400;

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

  const conexoes = [...svg.querySelectorAll<SVGPathElement>('path')].map((path) => ({
    cor: getComputedStyle(path).stroke,
    largura: Number(path.getAttribute('stroke-width')),
    pontos: [...path.getAttribute('d')!.matchAll(/[ML]\s*([\d.-]+)\s+([\d.-]+)/g)].map(
      (m): Ponto => ({ x: Number(m[1]), y: Number(m[2]), dx: 0, dy: 0, vx: 0, vy: 0 }),
    ),
  }));
  const pontos = conexoes.flatMap((c) => c.pontos);
  // cada porta acompanha o ponto da conexão em que ela está
  const portas = [...svg.querySelectorAll<SVGCircleElement>('circle')].map((el) => {
    const x = Number(el.getAttribute('cx'));
    const y = Number(el.getAttribute('cy'));
    const perto = (p: Ponto) => Math.hypot(p.x - x, p.y - y);
    const estilo = getComputedStyle(el);
    return {
      ponto: pontos.reduce((a, b) => (perto(b) < perto(a) ? b : a)),
      r: Number(el.getAttribute('r')),
      largura: Number(el.getAttribute('stroke-width')),
      cor: estilo.stroke,
      fundo: estilo.fill,
    };
  });

  svg.after(canvas);
  svg.classList.add('no-canvas');

  // ---- o tamanho: o canvas acompanha o lugar do SVG ----------------------------------------------
  function medir() {
    const rs = svg.getBoundingClientRect();
    const rc = cena.getBoundingClientRect();
    if (!rs.width || !cena.offsetWidth) return;
    const escala = rc.width / cena.offsetWidth; // a câmera pode estar assentando o quadro (93% a 100%)
    const largura = rs.width / escala;
    const u = largura / 1440;
    canvas.style.left = `${(rs.left - rc.left) / escala}px`;
    canvas.style.top = `${(rs.top - rc.top) / escala + TOPO * u}px`;
    canvas.style.width = `${largura}px`;
    canvas.style.height = `${ALTURA * u}px`;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(ALTURA * u * dpr);
    desenhar();
  }

  function desenhar() {
    const k = canvas.width / 1440;
    ctx!.setTransform(k, 0, 0, k, 0, -TOPO * k);
    ctx!.clearRect(0, TOPO, 1440, ALTURA);
    ctx!.lineCap = 'round';
    ctx!.lineJoin = 'round';
    for (const c of conexoes) {
      ctx!.strokeStyle = c.cor;
      ctx!.lineWidth = c.largura;
      ctx!.beginPath();
      c.pontos.forEach((p, i) => (i ? ctx!.lineTo(p.x + p.dx, p.y + p.dy) : ctx!.moveTo(p.x + p.dx, p.y + p.dy)));
      ctx!.stroke();
    }
    for (const porta of portas) {
      const p = porta.ponto;
      ctx!.beginPath();
      ctx!.arc(p.x + p.dx, p.y + p.dy, porta.r, 0, Math.PI * 2);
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
      cx = ((cursor.x - r.left) / r.width) * 1440;
      cy = TOPO + ((cursor.y - r.top) / r.height) * ALTURA;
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
