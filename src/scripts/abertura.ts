// A abertura (quadros 1 e 2 de design/telas/trailer.dc.html).
// Cada movimento daqui está na lista de docs/movimento.md:
//   - a entrada ao carregar (node, linha e Moody): exceção do item 7, uma vez, em até 1,5 s;
//   - a linha nasce por stroke-dashoffset: exceção do desempenho, item 3;
//   - a deriva dos nodes do fundo: item 7 (o piscar e os olhos são do motor do Moody, moody.ts);
//   - o contorno do post e o deslocamento dos nodes do fundo: item 6 (a grade que acende é de grade.ts).
// Um laço de requestAnimationFrame, parado fora da tela e com a aba escondida.
// Anima só transform e opacity, fora o stroke-dashoffset da linha.

import { freioLongo } from './curvas.ts';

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
  (cena.parentElement?.clientWidth ?? 0) < 1200 // telas estreitas: sem ilustração, nada a animar
) {
  liberar();
} else {
  iniciar(raiz, cena);
}

function iniciar(raiz: HTMLElement, cena: HTMLElement) {
  const mouseFino = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const no = cena.querySelector<HTMLElement>('[data-no]')!;
  const moody = cena.querySelector<HTMLElement>('[data-moody]')!;
  const linha = cena.querySelector<SVGPathElement>('path.linha')!;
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
  const inicioLinha = linha.getPointAtLength(0); // a porta do node
  const extra = cena.querySelector<HTMLElement>('[data-linha-extra]')!;
  const palco = cena.parentElement!;
  /** a sobra de cada lado em tela larga, em pixels do desenho */
  const sobra = () => Math.max(0, (palco.clientWidth - cena.clientWidth) / 2 / u);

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
    // a linha nasce da porta: primeiro o trecho reto da sobra (só em tela larga), depois a curva
    const reto = sobra();
    const andou = p * (reto + comprimento);
    extra.style.transform = `scaleX(${reto ? clamp(andou / reto) : 0})`;
    const naCurva = Math.max(0, andou - reto);
    linha.style.strokeDashoffset = String(1 - clamp(naCurva / comprimento));
    linha.style.opacity = naCurva > 0 ? '1' : '0';
    const ponta = andou < reto ? { x: inicioLinha.x - reto + andou, y: inicioLinha.y } : linha.getPointAtLength(naCurva);
    moody.style.opacity = String(clamp((t - ENTRADA.moody[0]) / (ENTRADA.moody[1] - ENTRADA.moody[0])));
    moody.style.transform = `translate(${(ponta.x - fimLinha.x) * u}px, ${(ponta.y - fimLinha.y) * u}px)`;

    if (t >= ENTRADA.linha[1]) {
      for (const el of [no, moody]) {
        el.style.removeProperty('opacity');
        el.style.removeProperty('transform');
      }
      linha.style.removeProperty('stroke-dashoffset');
      linha.style.removeProperty('opacity');
      extra.style.removeProperty('transform');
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
    // no palco, e não no quadro: em tela larga o cursor também vale nas faixas dos lados
    palco.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      clientX = e.clientX;
      clientY = e.clientY;
      temPonteiro = true;
      dentro = true;
      acordar();
    });
    palco.addEventListener('pointerleave', () => {
      dentro = false;
      acordar();
    });
  }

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

  // ---- o laço -----------------------------------------------------------------------------
  let rodando = false;
  let quadro = 0;
  let ultimo = 0;
  let visivel = true;

  function acordar() {
    if (rodando || !visivel || document.hidden) return;
    rodando = true;
    ultimo = performance.now();
    for (const c of camadas) c.el.style.willChange = 'transform';
    quadro = requestAnimationFrame(tick);
  }
  function dormir() {
    if (!rodando) return;
    rodando = false;
    cancelAnimationFrame(quadro);
    for (const c of camadas) c.el.style.removeProperty('will-change');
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

    // o contorno do post
    if (dentro) {
      const postX = POST.x + sobra(); // o contorno fica na borda da tela
      const dx = Math.max(postX - cx, 0, cx - (postX + POST.w));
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
      const alvoPX = dentro && mouseFino ? -Math.max(-1, Math.min(1, (cx - 720) / 720)) * m : 0;
      const alvoPY = dentro && mouseFino ? -Math.max(-1, Math.min(1, (cy - 450) / 450)) * m : 0;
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
  extra.style.transform = 'scaleX(0)';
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
