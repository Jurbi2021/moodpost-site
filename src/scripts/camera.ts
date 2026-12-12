// A câmera do passeio. Docs/movimento.md: item 1 (câmera presa à rolagem), item 2 (o mergulho e a cor
// que passa), item 3 (as conexões), item 4 (o conteúdo e os brinquedos), item 5 (o Moody) e item 6
// (o mapa; a grade está em grade.ts).
//
// A rolagem é sempre a nativa: nada de pin, Lenis, ScrollSmoother nem normalizeScroll, e nenhum
// ouvinte de wheel ou touch. Cada parada é a sua própria pista (algumas alturas de tela, em `svh`) e o
// quadro fica `position: sticky` dentro dela; o ScrollTrigger só lê o progresso e move uma linha do
// tempo com `scrub: 0.5` (a câmera alcança a rolagem em meio segundo).
// Sem movimento reduzido e sem JavaScript, nada disto existe: a página é a do passo 4.

import { geoAllDay, freioLongo, pico, suave } from './curvas.ts';
import { obterMoody } from './moody.ts';
import type { NomePose } from './moody-poses.ts';

type Gsap = typeof import('gsap').gsap;
type Timeline = import('gsap').core.Timeline;
type ST = typeof import('gsap/ScrollTrigger').ScrollTrigger;

/**
 * As paradas, na ordem do passeio. Os tempos são em alturas de tela de rolagem. Mude aqui.
 *   assenta      o conteúdo assentando depois do mergulho que chegou aqui (0 se é a primeira)
 *   permanencia  a janela do brinquedo e da leitura, antes de a saída começar
 *   mergulho     da saída (o node que cresce) até a tela toda na cor da parada seguinte (0 se é a última)
 */
export interface Parada {
  id: string;
  assenta: number;
  permanencia: number;
  mergulho: number;
  /** seletor, dentro do quadro, do node que mergulha na saída */
  node?: string;
  /** o brinquedo da parada: roda por tempo, no ritmo de quem lê */
  brinquedo?: (c: Contexto) => Brinquedo | null;
}

export const PARADAS: Parada[] = [
  { id: 'abertura', assenta: 0, permanencia: 0.5, mergulho: 1, node: '[data-no]' },
  { id: 'de-fora', assenta: 0.4, permanencia: 1, mergulho: 1, node: '[data-no-mergulho]', brinquedo: deFora },
  { id: 'midia', assenta: 0.4, permanencia: 0.6, mergulho: 0, brinquedo: midia },
];

// Onde cada coisa acontece dentro do mergulho (0 = começo do primeiro movimento, 1 = tela cheia na cor)
const MERGULHO = {
  antecipa: [0, 0.16] as const, // encolhe 8% e volta (item 2)
  cresce: [0.16, 0.8] as const, // o node cresce até a tela (item 2, Pico)
  somem: [0.16, 0.5] as const, // o resto do quadro some
  cor: [0.4, 0.8] as const, // o node se enche da cor da parada seguinte
  moody: [0.3, 0.8] as const, // o Moody troca de pose (item 5, Geo All Day)
};
const ASSENTA_DE = 0.93; // o conteúdo assenta de 93% a 100% do tamanho (item 2)

export interface Contexto {
  gsap: Gsap;
  ScrollTrigger: ST;
  sec: HTMLElement;
  cena: HTMLElement;
  palco: HTMLElement;
  /** 1 pixel do desenho, em pixels da tela */
  u: () => number;
  /** onde, em pixels de rolagem, a parada passa de `fracao` da pista (0 a 1) */
  ponto: (fracao: number) => number;
  /** a fração da pista em que o assentar termina */
  fimDoAssentar: number;
  /** a fração da pista em que a saída (o mergulho) começa */
  inicioDaSaida: number;
}
export interface Brinquedo {
  /** toca uma vez, quando a pessoa chega; se passar direto, completa na hora; na volta, fica pronto */
  tl: Timeline;
}

const forcada = new URLSearchParams(location.search).get('camera') === '1';
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const largo = innerWidth >= 1200;

if (!reduzido && (largo || forcada)) {
  iniciar().catch((e) => {
    console.error(e);
    // se algo falhar, a página volta a ser a do passo 4
    document.documentElement.classList.remove('camera', 'camera-forcada');
  });
}

interface Estado {
  p: Parada;
  sec: HTMLElement;
  palco: HTMLElement;
  cena: HTMLElement;
  wrap: HTMLElement; // o Moody desta parada
  pose: NomePose;
  largura: number;
  node: HTMLElement | null;
  cor: HTMLElement | null;
  outros: HTMLElement[];
  travel: number; // telas de rolagem útil da pista
  fAssenta: number;
  fSaida: number;
  dm: number;
  prog: number; // progresso suavizado da pista (0 a 1)
  // medidas, em pixels da tela, com o quadro preso
  pos: { x: number; y: number; s: number };
  S: number;
  tx: number;
  ty: number;
}

async function iniciar() {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const html = document.documentElement;

  const guia = document.querySelector<HTMLElement>('[data-guia]')!;
  const guiaSvg = guia.querySelector<SVGSVGElement>('svg')!;
  const guiaMoody = obterMoody(guiaSvg);
  const LARGURA_GUIA = 299; // o guia é desenhado na maior largura; as outras paradas o encolhem

  // ---- as paradas ---------------------------------------------------------------------------------
  const E: Estado[] = PARADAS.map((p) => {
    const sec = document.getElementById(p.id)!;
    const palco = sec.querySelector<HTMLElement>('.cena-wrap')!;
    const cena = sec.querySelector<HTMLElement>('.cena')!;
    const wrap = cena.querySelector<HTMLElement>('[data-moody-wrap]')!;
    const svg = wrap.querySelector<SVGSVGElement>('svg')!;
    const travel = p.assenta + p.permanencia + p.mergulho;
    sec.style.setProperty('--telas', String(1 + travel));
    // A pista da parada seguinte sobe por cima da anterior, para o conteúdo dela terminar de assentar
    // exatamente quando o mergulho da anterior termina: nunca há tela só de uma cor.
    if (PARADAS.find((q, j) => PARADAS[j + 1] === p && q.mergulho > 0)) {
      sec.setAttribute('data-sobrepoe', '');
      sec.style.setProperty('--sobrepoe', String(1 + p.assenta));
    }
    const node = p.node ? cena.querySelector<HTMLElement>(p.node) : null;
    let cor: HTMLElement | null = null;
    if (node) {
      cor = document.createElement('div');
      cor.className = 'cor-mergulho';
      cor.setAttribute('aria-hidden', 'true');
      (node.firstElementChild as HTMLElement).append(cor);
    }
    return {
      p,
      sec,
      palco,
      cena,
      wrap,
      pose: svg.dataset.pose as NomePose,
      largura: Number(svg.dataset.largura),
      node,
      cor,
      outros: [...cena.children].filter((el) => el !== node && el !== wrap) as HTMLElement[],
      travel,
      fAssenta: p.assenta / travel,
      fSaida: (p.assenta + p.permanencia) / travel,
      dm: p.mergulho / travel,
      prog: 0,
      pos: { x: 0, y: 0, s: 1 },
      S: 1,
      tx: 0,
      ty: 0,
    };
  });

  // ---- a geometria, em pixels da tela, com o quadro preso ----------------------------------------
  const geo = { u: 1 };
  function medir() {
    const ref = E[0];
    geo.u = ref.cena.offsetWidth / 1440;
    const x0 = (ref.palco.clientWidth - ref.cena.offsetWidth) / 2;
    const y0 = (ref.palco.clientHeight - ref.cena.offsetHeight) / 2;
    for (const e of E) {
      e.pos = { x: x0 + e.wrap.offsetLeft, y: y0 + e.wrap.offsetTop, s: e.largura / LARGURA_GUIA };
      if (e.node) {
        // do centro do node ao centro da tela, e a escala que cobre a tela inteira
        const cx = x0 + e.node.offsetLeft + e.node.offsetWidth / 2;
        const cy = y0 + e.node.offsetTop + e.node.offsetHeight / 2;
        e.tx = e.palco.clientWidth / 2 - cx;
        e.ty = e.palco.clientHeight / 2 - cy;
        e.S = Math.max(e.palco.clientWidth / e.node.offsetWidth, e.palco.clientHeight / e.node.offsetHeight) * 1.04;
      }
    }
    guia.style.setProperty('--u', `${geo.u}px`);
  }
  medir();

  // ---- o Moody guia: um só, que leva o personagem de uma parada à seguinte ------------------------
  const moodyIn = (e: Estado) => e.fSaida + MERGULHO.moody[0] * e.dm;
  const moodyFim = () => 1; // o Moody chega à posição do próximo quando o conteúdo dele termina de assentar
  // a passagem k -> k+1 está acontecendo: a saída de k já passou do começo do Moody e k+1 ainda não assentou
  const ativa = (k: number) => k >= 0 && k < E.length - 1 && E[k].prog >= moodyIn(E[k]) && E[k + 1].prog < E[k + 1].fAssenta;

  function atualizarGuia() {
    E.forEach((e, i) => {
      e.wrap.style.opacity = ativa(i - 1) || ativa(i) ? '0' : '';
    });
    const k = E.findIndex((_, i) => ativa(i));
    if (k < 0) {
      guia.style.opacity = '0';
      return;
    }
    const de = E[k];
    const para = E[k + 1];
    const t = Math.min(1, Math.max(0, (de.prog - moodyIn(de)) / (moodyFim() - moodyIn(de))));
    const e = geoAllDay(t);
    const x = de.pos.x + (para.pos.x - de.pos.x) * e;
    const y = de.pos.y + (para.pos.y - de.pos.y) * e;
    const s = de.pos.s + (para.pos.s - de.pos.s) * e;
    guia.style.opacity = '1';
    guia.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(4)})`;
    guiaMoody?.ficarEntre(de.pose, para.pose, e);
  }

  // ---- as pistas: assentar, brinquedo, saída ----------------------------------------------------------
  E.forEach((e, i) => {
    const prox = E[i + 1];
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: e.sec, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
      onUpdate: () => {
        e.prog = tl.progress();
        if (prox) e.cena.classList.toggle('mergulhando', e.prog > e.fSaida);
        atualizarGuia();
      },
    });

    // o conteúdo assenta de 93% a 100% (item 2, Freio longo)
    if (e.p.assenta > 0) {
      gsap.set(e.cena, { transformOrigin: '50% 50%' });
      tl.fromTo(e.palco, { opacity: 0 }, { opacity: 1, ease: freioLongo, duration: e.fAssenta }, 0);
      tl.fromTo(e.cena, { scale: ASSENTA_DE }, { scale: 1, ease: freioLongo, duration: e.fAssenta }, 0);
    }

    // a saída: antecipa, cresce, enche de cor (item 2)
    if (e.node && e.cor && prox) {
      const no = e.node;
      const at = (a: number) => e.fSaida + a * e.dm;
      const dur = (a0: number, a1: number) => (a1 - a0) * e.dm;
      e.cor.style.background = getComputedStyle(prox.sec).backgroundColor;
      tl.fromTo(no, { scale: 1 }, { scale: 0.92, ease: suave, duration: dur(0, 0.08), immediateRender: false }, at(0));
      tl.to(no, { scale: 1, ease: suave, duration: dur(0.08, 0.16) }, at(0.08));
      tl.fromTo(
        no,
        { scale: 1, x: 0, y: 0 },
        { scale: () => e.S, x: () => e.tx, y: () => e.ty, ease: pico, duration: dur(...MERGULHO.cresce), immediateRender: false },
        at(MERGULHO.cresce[0]),
      );
      tl.to(e.outros, { opacity: 0, ease: suave, duration: dur(...MERGULHO.somem) }, at(MERGULHO.somem[0]));
      tl.fromTo(e.cor, { opacity: 0 }, { opacity: 1, ease: suave, duration: dur(...MERGULHO.cor), immediateRender: false }, at(MERGULHO.cor[0]));
    }
    tl.set({}, {}, 1);

    // will-change só enquanto a pista está à vista (as camadas já nascem prontas)
    const promover = (els: (HTMLElement | null)[], ligar: boolean) => {
      for (const el of els) if (el) el.style.willChange = ligar ? 'transform, opacity' : '';
    };
    ScrollTrigger.create({
      trigger: e.sec,
      start: 'top bottom',
      end: 'bottom top',
      // o node que cresce, e o quadro que o contém, ficam de fora: com will-change o Chrome mantém a
      // rasterização do tamanho pequeno e a arte borra no zoom
      onToggle: (self) => promover([e.cor, e.node ? null : e.cena, i === 0 ? guia : null], self.isActive),
    });

    // o brinquedo da parada
    if (e.p.brinquedo) {
      const ponto = (fr: number) => {
        const percurso = e.sec.offsetHeight - e.palco.clientHeight;
        return e.sec.offsetTop + fr * percurso;
      };
      const ctx: Contexto = {
        gsap,
        ScrollTrigger,
        sec: e.sec,
        cena: e.cena,
        palco: e.palco,
        u: () => geo.u,
        ponto,
        fimDoAssentar: e.fAssenta,
        inicioDaSaida: e.fSaida,
      };
      const b = e.p.brinquedo(ctx);
      if (b) {
        // o brinquedo toca uma vez: se a pessoa volta, a seção fica no estado final (só o mergulho desfaz)
        let tocou = false;
        const tocar = () => {
          if (tocou) return;
          tocou = true;
          b.tl.play();
        };
        const completar = () => {
          tocou = true;
          b.tl.progress(1);
        };
        const percurso = () => e.sec.offsetHeight - e.palco.clientHeight;
        ScrollTrigger.create({
          trigger: e.sec,
          start: 'top top',
          onEnter: tocar,
          // chegou de baixo (um atalho do mapa, por exemplo) ou a página recarregou no meio: já está pronto
          onEnterBack: () => !tocou && completar(),
          onRefresh: (self) => {
            if (!tocou && self.scroll() > self.start) completar();
          },
        });
        // antes de a saída começar, o brinquedo já terminou (ou termina na hora)
        ScrollTrigger.create({
          trigger: e.sec,
          start: () => `top+=${e.fSaida * percurso()} top`,
          onEnter: completar,
        });
      }
    }
  });

  // ---- o mapa: só a partir da Mídia, com "onde estou" (item 6) --------------------------------------
  const mapa = document.querySelector<HTMLElement>('.mapa');
  if (mapa) {
    ScrollTrigger.create({
      trigger: '#midia',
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

  // o contador de quadros, só com ?fps=1 (temporário: fica até o passo do celular)
  if (new URLSearchParams(location.search).get('fps') === '1') (await import('./diagnostico.ts')).iniciar();
}

// ---- os brinquedos ------------------------------------------------------------------------------------

/** Deixa o brinquedo no estado de antes de começar (o `from` só vale depois de renderizado uma vez). */
function pronto(tl: Timeline): Brinquedo {
  tl.progress(1);
  tl.progress(0);
  return { tl };
}

const ENTRADA = { y: 16, duracao: 0.6, intervalo: 0.075 }; // item 4: 12 a 16 px, 500 a 700 ms, 60 a 90 ms

/** "O que vem de fora": a arte do plugin e o pedido da IA chegam, e as duas conexões se desenham. */
function deFora(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const q = (s: string) => cena.querySelector<HTMLElement>(s);
  const passo = (n: string) => q(`[data-passo="${n}"]`);
  const texto = [...cena.querySelectorAll<HTMLElement>('[data-texto] > h2, [data-texto] > p')];
  const figma = passo('figma');
  const plugin = passo('plugin');
  const no = passo('no');
  const chat = passo('chat');
  const pedido = passo('pedido');
  const svg = cena.querySelector<SVGSVGElement>('[data-linhas]');
  if (!figma || !plugin || !no || !chat || !pedido || !svg) return null;
  const mensagens = [...chat.querySelectorAll<HTMLElement>('span')].filter((s) => s.style.alignSelf);

  // as conexões pontilhadas nascem desenhadas (item 3): uma máscara com o mesmo caminho, em traço
  // contínuo, é desenhada por stroke-dashoffset e revela o pontilhado por baixo
  const NS = 'http://www.w3.org/2000/svg';
  let defs = svg.querySelector('defs');
  if (!defs) svg.prepend((defs = document.createElementNS(NS, 'defs')));
  const mascaras = [...svg.querySelectorAll<SVGPathElement>('path')].map((path, i) => {
    const mask = document.createElementNS(NS, 'mask');
    mask.id = `mascara-linha-${i}`;
    mask.setAttribute('maskUnits', 'userSpaceOnUse');
    for (const [k, v] of Object.entries({ x: '0', y: '0', width: '1440', height: '900' })) mask.setAttribute(k, v);
    const traco = document.createElementNS(NS, 'path');
    traco.setAttribute('d', path.getAttribute('d')!);
    for (const [k, v] of Object.entries({ fill: 'none', stroke: '#fff', 'stroke-width': '8', 'stroke-linecap': 'round', pathLength: '1', 'stroke-dasharray': '1' }))
      traco.setAttribute(k, v);
    mask.append(traco);
    defs!.append(mask);
    path.setAttribute('mask', `url(#${mask.id})`);
    return traco;
  });

  const tl = gsap.timeline({ paused: true });
  const sobe = (els: HTMLElement[], em: number) =>
    tl.from(els, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, em);
  sobe(texto, 0);
  sobe([figma, plugin], 0.25);
  tl.fromTo(mascaras[0], { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: ENTRADA.duracao, ease: freioLongo }, 0.75);
  sobe([no], 1.2);
  sobe([chat], 0.5);
  sobe(mensagens, 0.95);
  tl.fromTo(mascaras[1], { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: ENTRADA.duracao, ease: freioLongo }, 1.9);
  sobe([pedido], 2.3);
  return pronto(tl);
}

/** A Mídia: título, lista e cartões entram depois de o conteúdo assentar (item 4). */
function midia(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const wrap = cena.querySelector('[data-moody-wrap]');
  const blocos = [
    ...cena.querySelectorAll<HTMLElement>('[data-texto] > div:first-child, [data-texto] li'),
    ...([...cena.children] as HTMLElement[]).filter((el) => !el.hasAttribute('data-texto') && el !== wrap && !el.classList.contains('luz')),
  ];
  const tl = gsap.timeline({ paused: true });
  tl.from(blocos, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo });
  return pronto(tl);
}
