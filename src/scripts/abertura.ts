// A abertura (quadros 1 e 2 de design/telas/trailer.dc.html).
// Cada movimento daqui está na lista de docs/movimento.md:
//   - a entrada ao carregar (node, linha e Moody): exceção do item 7, uma vez, em até 1,5 s;
//   - a linha nasce por stroke-dashoffset: exceção do desempenho, item 3;
//   - o piscar e os olhos: item 5; a deriva dos nodes do fundo: item 7;
//   - a grade, o contorno do post e o deslocamento dos nodes do fundo: item 6.
// Um único laço de requestAnimationFrame, parado fora da tela e com a aba escondida.
// Anima só transform e opacity, fora o stroke-dashoffset da linha.

const html = document.documentElement;
const raiz = document.querySelector<HTMLElement>('#abertura');
const cena = raiz?.querySelector<HTMLElement>('.cena') ?? null;

/** Libera o estado final do HTML (tira o esconderijo da entrada). */
function liberar() {
  html.classList.remove('js-abertura');
}

if (!raiz || !cena) {
  liberar();
} else if (
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  cena.clientWidth < 1200 // telas estreitas: sem ilustração, nada a animar
) {
  liberar();
} else {
  iniciar(raiz, cena);
}

function iniciar(raiz: HTMLElement, cena: HTMLElement) {
  const mouseFino = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // As curvas do docs/movimento.md
  const freioLongo = bezier(0.35, 0, 0, 1);

  const no = cena.querySelector<HTMLElement>('[data-no]')!;
  const moody = cena.querySelector<HTMLElement>('[data-moody]')!;
  const linha = cena.querySelector<SVGPathElement>('path.linha')!;
  const olhos = cena.querySelector<SVGGElement>('[data-olhos]')!;
  const boca = cena.querySelector<SVGGElement>('[data-boca]')!;
  const luz = cena.querySelector<HTMLElement>('[data-luz]')!;
  const luzGrade = cena.querySelector<HTMLElement>('.luz-grade')!;
  const post = cena.querySelector<HTMLElement>('[data-post]')!;
  const camadas = [...cena.querySelectorAll<HTMLElement>('[data-camada]')].map((el) => ({
    el,
    n: Number(el.dataset.camada) - 1, // 0, 1, 2
    x: 0,
    y: 0,
  }));

  // 1 pixel do desenho em pixels da tela (o quadro é desenhado em 1440 de largura)
  let u = cena.clientWidth / 1440;
  new ResizeObserver(() => (u = cena.clientWidth / 1440)).observe(cena);

  const comprimento = linha.getTotalLength();
  const fimLinha = linha.getPointAtLength(comprimento); // onde o Moody segura a ponta

  // ---- a entrada ao carregar -------------------------------------------------------------
  const ENTRADA = { no: [0, 600], linha: [300, 1400], moody: [300, 600] } as const;
  let t0 = 0; // início da entrada
  let entrando = true;

  function entrada(agora: number) {
    const t = agora - t0;
    const sobe = freioLongo(clamp((t - ENTRADA.no[0]) / (ENTRADA.no[1] - ENTRADA.no[0])));
    no.style.opacity = String(sobe);
    no.style.transform = `translateY(${(1 - sobe) * 16 * u}px)`;

    const p = freioLongo(clamp((t - ENTRADA.linha[0]) / (ENTRADA.linha[1] - ENTRADA.linha[0])));
    linha.style.strokeDashoffset = String(1 - p);
    const ponta = linha.getPointAtLength(p * comprimento);
    moody.style.opacity = String(clamp((t - ENTRADA.moody[0]) / (ENTRADA.moody[1] - ENTRADA.moody[0])));
    moody.style.transform = `translate(${(ponta.x - fimLinha.x) * u}px, ${(ponta.y - fimLinha.y) * u}px)`;

    if (t >= ENTRADA.linha[1]) {
      for (const el of [no, moody]) {
        el.style.removeProperty('opacity');
        el.style.removeProperty('transform');
      }
      linha.style.removeProperty('stroke-dashoffset');
      entrando = false;
    }
  }

  // ---- o mouse ----------------------------------------------------------------------------
  let dentro = false;
  let cx = 0; // cursor, em pixels do desenho
  let cy = 0;
  let clientX = 0;
  let clientY = 0;
  let temPonteiro = false;

  if (mouseFino) {
    cena.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      clientX = e.clientX;
      clientY = e.clientY;
      temPonteiro = true;
      if (!dentro) {
        dentro = true;
        luz.classList.add('ligada');
        snapLuz = true;
      }
      acordar();
    });
    cena.addEventListener('pointerleave', () => {
      dentro = false;
      luz.classList.remove('ligada');
      acordar();
    });
  }

  // olhos: atraso de uns 300 ms (constante de tempo de 100 ms), deslocamento pequeno
  const CABECA = { x: 749.6, y: 620 }; // centro da cabeça do Moody, em pixels do desenho
  const OLHAR_MAX = 1.6; // unidades do desenho do Moody: os olhos não saem da cabeça
  let olharX = 0;
  let olharY = 0;

  // grade que acende: janela de 170 px de raio que segue o cursor com atraso
  const LUZ_RAIO = 170;
  let luzX = 0;
  let luzY = 0;
  let snapLuz = false;

  // contorno do post: perto liga, longe desliga (com folga para não tremer)
  const POST = { x: 1230, y: 556, w: 280, h: 96 };
  let perto = false;

  // nodes do fundo: deslocamento com o cursor (até 12 px, em camadas) e deriva lenta (Linear)
  const PARALAXE = [4, 8, 12];
  const DERIVA = [
    { a: 2, periodo: 16000, fase: 0 },
    { a: 3, periodo: 20000, fase: 5000 },
    { a: 4, periodo: 14000, fase: 9000 },
  ];

  // ---- o piscar: 140 ms, a cada 4 a 7 s, só com a aba visível ---------------------------
  const PISCAR_MS = 140;
  const PISCAR_MIN = 0.12; // os olhos encolhem até 12% da altura
  let proximoPiscar = 0;
  let piscarDesde = -1;
  const sorteio = () => 4000 + Math.random() * 3000;

  // ---- o laço -----------------------------------------------------------------------------
  let rodando = false;
  let quadro = 0;
  let ultimo = 0;
  let visivel = true;

  function acordar() {
    if (rodando || !visivel || document.hidden) return;
    rodando = true;
    ultimo = performance.now();
    proximoPiscar = Math.max(proximoPiscar, ultimo + 1500);
    for (const c of camadas) c.el.style.willChange = 'transform';
    luz.style.willChange = 'transform';
    luzGrade.style.willChange = 'transform';
    quadro = requestAnimationFrame(tick);
  }
  function dormir() {
    if (!rodando) return;
    rodando = false;
    cancelAnimationFrame(quadro);
    for (const c of camadas) c.el.style.removeProperty('will-change');
    luz.style.removeProperty('will-change');
    luzGrade.style.removeProperty('will-change');
  }

  function tick(agora: number) {
    if (!rodando) return;
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;

    if (entrando) entrada(agora);

    // posição do cursor no desenho
    const r = cena.getBoundingClientRect();
    if (dentro && temPonteiro) {
      cx = (clientX - r.left) / u;
      cy = (clientY - r.top) / u;
    }

    // olhos
    let alvoX = 0;
    let alvoY = 0;
    if (dentro) {
      const dx = cx - CABECA.x;
      const dy = cy - CABECA.y;
      const d = Math.hypot(dx, dy) || 1;
      const forca = Math.min(1, d / 300);
      alvoX = (dx / d) * forca * OLHAR_MAX;
      alvoY = (dy / d) * forca * OLHAR_MAX;
    }
    const kOlhar = 1 - Math.exp(-dt / 0.1);
    olharX += (alvoX - olharX) * kOlhar;
    olharY += (alvoY - olharY) * kOlhar;

    // piscar
    let escala = 1;
    if (piscarDesde < 0 && agora >= proximoPiscar) {
      piscarDesde = agora;
      proximoPiscar = agora + sorteio();
    }
    if (piscarDesde >= 0) {
      const f = (agora - piscarDesde) / PISCAR_MS;
      if (f >= 1) piscarDesde = -1;
      else escala = 1 - (1 - PISCAR_MIN) * (1 - Math.abs(2 * f - 1));
    }
    olhos.setAttribute(
      'transform',
      `translate(${olharX.toFixed(3)} ${olharY.toFixed(3)}) translate(0 22.4) scale(1 ${escala.toFixed(3)}) translate(0 -22.4)`,
    );
    boca.setAttribute('transform', `translate(${(olharX * 0.5).toFixed(3)} ${(olharY * 0.5).toFixed(3)})`);

    // a janela da grade
    if (dentro) {
      if (snapLuz) {
        luzX = cx;
        luzY = cy;
        snapLuz = false;
      } else {
        const kLuz = 1 - Math.exp(-dt / 0.09);
        luzX += (cx - luzX) * kLuz;
        luzY += (cy - luzY) * kLuz;
      }
    }
    const lx = (luzX - LUZ_RAIO) * u;
    const ly = (luzY - LUZ_RAIO) * u;
    luz.style.transform = `translate(${lx}px, ${ly}px)`;
    luzGrade.style.transform = `translate(${-lx}px, ${-ly}px)`;

    // o contorno do post
    if (dentro) {
      const dx = Math.max(POST.x - cx, 0, cx - (POST.x + POST.w));
      const dy = Math.max(POST.y - cy, 0, cy - (POST.y + POST.h));
      const d = Math.hypot(dx, dy);
      const alvo = perto ? d < 190 : d < 150;
      if (alvo !== perto) {
        perto = alvo;
        post.classList.toggle('perto', perto);
      }
    } else if (perto) {
      perto = false;
      post.classList.remove('perto');
    }

    // os nodes do fundo: cursor (só mouse) e deriva
    const kCamada = 1 - Math.exp(-dt / 0.15);
    for (const c of camadas) {
      const m = PARALAXE[c.n];
      const alvoPX = dentro && mouseFino ? -((cx - 720) / 720) * m : 0;
      const alvoPY = dentro && mouseFino ? -((cy - 450) / 450) * m : 0;
      c.x += (alvoPX - c.x) * kCamada;
      c.y += (alvoPY - c.y) * kCamada;
      const d = DERIVA[c.n];
      const dx = d.a * triangulo((agora + d.fase) / d.periodo);
      const dy = d.a * triangulo((agora + d.fase * 1.7 + 3000) / (d.periodo * 1.3));
      c.el.style.transform = `translate(${(c.x + dx) * u}px, ${(c.y + dy) * u}px)`;
    }

    quadro = requestAnimationFrame(tick);
  }

  // parado fora da tela e com a aba escondida
  new IntersectionObserver(
    ([e]) => {
      visivel = e.isIntersecting;
      visivel ? acordar() : dormir();
    },
    { threshold: 0 },
  ).observe(cena);
  document.addEventListener('visibilitychange', () => (document.hidden ? dormir() : acordar()));

  // começa: esconde pelo inline, solta o HTML e toca a entrada
  no.style.opacity = '0';
  moody.style.opacity = '0';
  liberar();
  t0 = performance.now();
  acordar();
}

// ---- utilidades -----------------------------------------------------------------------------
function clamp(x: number) {
  return Math.min(1, Math.max(0, x));
}

/** Onda triangular (linear), de -1 a 1, com período 1. */
function triangulo(x: number) {
  return 4 * Math.abs(((x % 1) + 1) % 1 - 0.5) - 1;
}

/** cubic-bezier(x1, y1, x2, y2), como no CSS. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const cx = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
      const d = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * (1 - t) * t + 3 * (1 - x2) * t * t;
      if (Math.abs(cx - x) < 1e-5) break;
      t -= (cx - x) / (d || 1);
    }
    return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  };
}
