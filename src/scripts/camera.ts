// A câmera do passeio (passo 5): por enquanto um mergulho só, de "O que vem de fora" para a Mídia.
// Docs/movimento.md: item 1 (câmera presa à rolagem), item 2 (o mergulho e a cor que passa),
// item 4 (o conteúdo entrando), item 5 (o Moody) e item 6 (o mapa e a grade, em grade.ts).
//
// A rolagem é sempre a nativa: nada de pin, Lenis, ScrollSmoother nem normalizeScroll, e nenhum
// ouvinte de wheel ou touch. Cada seção é a sua própria pista (uma altura em `svh`), e o quadro fica
// `position: sticky` dentro dela; o ScrollTrigger só lê o progresso e move uma linha do tempo com
// `scrub: 0.5` (a câmera alcança a rolagem em meio segundo).
// Sem movimento reduzido e sem JavaScript, nada disto existe: a página é a do passo 4.

import { geoAllDay, freioLongo, pico, suave } from './curvas.ts';
import { obterMoody } from './moody.ts';

/** Os tempos da câmera, em alturas de tela de rolagem. Mude aqui. */
export const CAMERA = {
  /** "O que vem de fora" parada, para ler, antes de o node começar a crescer (os 0 a 50% da pista) */
  permanenciaTelas: 1,
  /** do primeiro movimento do node até a tela toda na cor da Mídia */
  mergulhoTelas: 1,
  /** o assentar do conteúdo da Mídia (0 a 40% da pista dela) e o tempo de leitura depois */
  midiaTelas: 1,
  midiaAssentaAte: 0.4, // fração da pista da Mídia
} as const;

// Onde cada coisa acontece dentro do mergulho (0 = começo do primeiro movimento, 1 = tela cheia na cor)
const MERGULHO = {
  antecipa: [0, 0.16] as const, // encolhe 8% e volta (item 2)
  cresce: [0.16, 0.8] as const, // o node cresce até a tela (item 2, Pico)
  somem: [0.16, 0.5] as const, // o resto do quadro some
  cor: [0.4, 0.8] as const, // o node se enche da cor da Mídia
  moody: [0.3, 0.8] as const, // o Moody troca de pose (item 5, Geo All Day)
};

const forcada = new URLSearchParams(location.search).get('camera') === '1';
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const largo = innerWidth >= 1200;

if (!reduzido && (largo || forcada)) {
  iniciar().catch(() => {
    // se algo falhar, a página volta a ser a do passo 4
    document.documentElement.classList.remove('camera', 'camera-forcada');
  });
}

async function iniciar() {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const html = document.documentElement;
  const deFora = document.getElementById('de-fora')!;
  const midia = document.getElementById('midia')!;
  const palcoA = deFora.querySelector<HTMLElement>('.cena-wrap')!;
  const cenaA = deFora.querySelector<HTMLElement>('.cena')!;
  const palcoB = midia.querySelector<HTMLElement>('.cena-wrap')!;
  const cenaB = midia.querySelector<HTMLElement>('.cena')!;
  const no = cenaA.querySelector<HTMLElement>('[data-no-mergulho]')!;
  const moodyA = cenaA.querySelector<HTMLElement>('[data-moody-a]')!;
  const moodyB = cenaB.querySelector<HTMLElement>('[data-moody-b]')!;
  const guia = document.querySelector<HTMLElement>('[data-guia]')!;
  const guiaSvg = guia.querySelector<SVGSVGElement>('svg')!;
  const guiaMoody = obterMoody(guiaSvg);

  // as pistas
  const totalA = CAMERA.permanenciaTelas + CAMERA.mergulhoTelas;
  deFora.style.setProperty('--telas', String(1 + totalA));
  midia.style.setProperty('--telas', String(1 + CAMERA.midiaTelas));

  // a camada de cor que enche o node (a cor de fundo da Mídia)
  const caixa = no.firstElementChild as HTMLElement;
  const cor = document.createElement('div');
  cor.className = 'cor-mergulho';
  cor.setAttribute('aria-hidden', 'true');
  caixa.append(cor);

  // o que some durante o mergulho: tudo do quadro, menos o node e o Moody
  const outros = [...cenaA.children].filter((el) => el !== no && el !== moodyA) as HTMLElement[];

  // ---- a geometria, em pixels da tela, com o quadro preso ------------------------------------
  const g = { u: 1, x0: 0, y0: 0, S: 1, tx: 0, ty: 0, a: { x: 0, y: 0 }, b: { x: 0, y: 0 }, escalaB: 1 };
  function medir() {
    g.u = cenaA.offsetWidth / 1440;
    g.x0 = (palcoA.clientWidth - cenaA.offsetWidth) / 2;
    g.y0 = (palcoA.clientHeight - cenaA.offsetHeight) / 2;
    // o node: do centro dele ao centro da tela, e a escala que cobre a tela inteira
    const cx = g.x0 + no.offsetLeft + no.offsetWidth / 2;
    const cy = g.y0 + no.offsetTop + no.offsetHeight / 2;
    g.tx = palcoA.clientWidth / 2 - cx;
    g.ty = palcoA.clientHeight / 2 - cy;
    g.S = Math.max(palcoA.clientWidth / no.offsetWidth, palcoA.clientHeight / no.offsetHeight) * 1.04;
    // o Moody guia: da posição do Moody de "O que vem de fora" à do Moody da Mídia
    g.a = { x: g.x0 + moodyA.offsetLeft, y: g.y0 + moodyA.offsetTop };
    g.b = { x: g.x0 + moodyB.offsetLeft, y: g.y0 + moodyB.offsetTop };
    g.escalaB = 169 / 194; // a largura do Moody da Mídia sobre a do de "O que vem de fora"
    guia.style.setProperty('--u', `${g.u}px`);
  }
  medir();

  // ---- o Moody guia ---------------------------------------------------------------------------
  let pA = 0; // progresso (suavizado) da pista de "O que vem de fora"
  let pB = 0; // e da pista da Mídia
  const fracDeFora = CAMERA.permanenciaTelas / totalA; // onde o mergulho começa na pista
  const dm = 1 - fracDeFora; // a parte da pista que é o mergulho
  const noMergulho = (a: number) => fracDeFora + a * dm; // posição do mergulho (0 a 1) na pista

  function atualizarGuia() {
    const t0 = noMergulho(MERGULHO.moody[0]);
    const t1 = noMergulho(MERGULHO.moody[1]);
    const noAssentou = pB >= CAMERA.midiaAssentaAte; // a Mídia já assentou: o Moody dela assume
    const guiaAtivo = pA >= t0 && !noAssentou;
    const t = Math.min(1, Math.max(0, (pA - t0) / (t1 - t0)));
    const e = geoAllDay(t);
    moodyA.style.opacity = pA >= t0 ? '0' : '';
    moodyB.style.opacity = noAssentou ? '1' : '0';
    guia.style.opacity = guiaAtivo ? '1' : '0';
    if (guiaAtivo) {
      const x = g.a.x + (g.b.x - g.a.x) * e;
      const y = g.a.y + (g.b.y - g.a.y) * e;
      const s = 1 + (g.escalaB - 1) * e;
      guia.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(4)})`;
      guiaMoody?.ficarEntre('trazendo', 'recorte', e);
    }
  }

  // ---- a pista de "O que vem de fora": parada, antecipa, mergulha, enche de cor -------------------
  const tlA = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: deFora, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
    onUpdate: () => {
      pA = tlA.progress();
      atualizarGuia();
    },
  });
  const p = (a: number) => noMergulho(a); // posição na linha do tempo (0 a 1)
  const d = (a0: number, a1: number) => (a1 - a0) * dm; // duração

  // antecipação: encolhe 8% e volta (item 2)
  tlA.fromTo(no, { scale: 1 }, { scale: 0.92, ease: suave, duration: d(0, 0.08), immediateRender: false }, p(0));
  tlA.to(no, { scale: 1, ease: suave, duration: d(0.08, 0.16) }, p(0.08));
  // o node cresce até ocupar a tela (item 2, Pico)
  tlA.fromTo(
    no,
    { scale: 1, x: 0, y: 0 },
    { scale: () => g.S, x: () => g.tx, y: () => g.ty, ease: pico, duration: d(...MERGULHO.cresce), immediateRender: false },
    p(MERGULHO.cresce[0]),
  );
  // o resto do quadro some
  tlA.to(outros, { opacity: 0, ease: suave, duration: d(...MERGULHO.somem) }, p(MERGULHO.somem[0]));
  // o node se enche da cor de fundo da seção seguinte (item 2)
  tlA.fromTo(cor, { opacity: 0 }, { opacity: 1, ease: suave, duration: d(...MERGULHO.cor), immediateRender: false }, p(MERGULHO.cor[0]));
  tlA.set({}, {}, 1); // a pista termina com a tela toda na cor

  // ---- a pista da Mídia: o conteúdo assenta de 93% a 100% (item 2, Freio longo) -----------------
  const tlB = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: midia, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
    onUpdate: () => {
      pB = tlB.progress();
      atualizarGuia();
    },
  });
  gsap.set(cenaB, { transformOrigin: '50% 50%' });
  tlB.fromTo(cenaB, { scale: 0.93, opacity: 0 }, { scale: 1, opacity: 1, ease: freioLongo, duration: CAMERA.midiaAssentaAte }, 0);
  tlB.set({}, {}, 1);

  // ---- will-change só enquanto a pista está à vista (as camadas já nascem prontas, sem engasgo) --------
  const promover = (els: HTMLElement[], ligar: boolean) => {
    for (const el of els) el.style.willChange = ligar ? 'transform, opacity' : '';
  };
  ScrollTrigger.create({
    trigger: deFora,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => promover([no, cor, guia], self.isActive),
  });
  ScrollTrigger.create({
    trigger: midia,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => promover([cenaB], self.isActive),
  });

  // ---- o conteúdo da Mídia entrando, depois de assentar (item 4, Freio longo, 600 ms, 75 ms entre um e outro)
  const blocos = [
    ...cenaB.querySelectorAll<HTMLElement>('[data-texto] > div:first-child, [data-texto] li'),
    ...[...cenaB.children].filter((el) => !el.hasAttribute('data-texto') && el !== moodyB && !el.classList.contains('luz')),
  ];
  const entradas = gsap.timeline({ paused: true });
  entradas.from(blocos, { y: () => 16 * g.u, opacity: 0, duration: 0.6, ease: freioLongo, stagger: 0.075 });
  ScrollTrigger.create({
    trigger: midia,
    start: () => `top+=${CAMERA.midiaAssentaAte * 0.5 * (midia.offsetHeight - palcoB.clientHeight)} top`,
    onEnter: () => entradas.play(),
    onLeaveBack: () => entradas.reverse(),
  });

  // ---- o mapa: só a partir da Mídia, com "onde estou" (item 6) -----------------------------------
  const mapa = document.querySelector<HTMLElement>('.mapa');
  if (mapa) {
    ScrollTrigger.create({
      trigger: midia,
      endTrigger: '#post',
      start: 'top top',
      end: 'bottom bottom',
      onToggle: (self) => mapa.toggleAttribute('data-visivel', self.isActive),
    });
    for (const id of ['midia', 'texto', 'post']) {
      const link = mapa.querySelector<HTMLElement>(`a[href="#${id}"]`);
      ScrollTrigger.create({
        trigger: `#${id}`,
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => {
          if (!link) return;
          if (self.isActive) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        },
      });
    }
  }

  // ---- fecha: refaz as medidas quando a tela muda, depois que as fontes chegam ----------------------
  ScrollTrigger.addEventListener('refreshInit', medir);
  ScrollTrigger.addEventListener('refresh', atualizarGuia);
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  atualizarGuia();
  html.classList.add('camera-pronta');
  (window as unknown as { __cameraPronta?: boolean }).__cameraPronta = true;

  // o contador de quadros, só com ?fps=1 (temporário, sai antes das outras paradas)
  if (new URLSearchParams(location.search).get('fps') === '1') (await import('./diagnostico.ts')).iniciar();
}
