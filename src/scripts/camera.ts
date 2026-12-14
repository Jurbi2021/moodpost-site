// A câmera do passeio. Docs/movimento.md: item 1 (câmera presa à rolagem), item 2 (o mergulho e a cor
// que passa), item 3 (as conexões), item 4 (o conteúdo e os brinquedos), item 5 (o Moody) e item 6
// (o mapa; a grade está em grade.ts).
//
// A rolagem é sempre a nativa: nada de pin, Lenis, ScrollSmoother nem normalizeScroll, e nenhum
// ouvinte de wheel ou touch. Cada parada é a sua própria pista (algumas alturas de tela, em `svh`) e o
// quadro fica `position: sticky` dentro dela; o ScrollTrigger só lê o progresso e move uma linha do
// tempo com `scrub: 0.5` (a câmera alcança a rolagem em meio segundo).
// Sem movimento reduzido e sem JavaScript, nada disto existe: a página é a do passo 4.

import { geoAllDay, freioLongo, pico, picoSuave, suave, estalo, passaEVolta } from './curvas.ts';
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
  /** seletor, dentro do node, da caixa que se enche de cor (o primeiro filho, se faltar) */
  caixa?: string;
  /** ajusta o quadro antes de a câmera medir (só com a câmera ligada) */
  preparar?: (cena: HTMLElement) => void;
  /** a pose com que o Moody entra na parada (a final, do desenho, é a que ele tem quando o brinquedo acaba) */
  poseInicial?: NomePose;
  /** o Moody sai junto com a seção, na viagem, sem apagar no começo da passagem (só o Publicado) */
  moodySaiJunto?: boolean;
  /** o Moody entra dentro do brinquedo (em vez de entrar junto com o assentar) */
  moodyNoBrinquedo?: boolean;
  /** o brinquedo da parada: roda por tempo, no ritmo de quem lê */
  brinquedo?: (c: Contexto) => Brinquedo | null;
}

export const PARADAS: Parada[] = [
  { id: 'abertura', assenta: 0, permanencia: 0.5, mergulho: 1, node: '[data-no]' },
  { id: 'de-fora', assenta: 0.4, permanencia: 1, mergulho: 1, moodyNoBrinquedo: true, brinquedo: deFora }, // sai em viagem simples
  { id: 'criar', assenta: 0.4, permanencia: 1.4, mergulho: 1, node: '[data-no-mergulho]', brinquedo: criar }, // sem Moody
  {
    id: 'midia',
    assenta: 0.4,
    permanencia: 1.4,
    mergulho: 1,
    node: '[data-no-proximo]',
    caixa: '[data-nitido] > div',
    preparar: prepararMidia,
    brinquedo: midia,
  },
  { id: 'texto', assenta: 0.4, permanencia: 1.2, mergulho: 1, brinquedo: texto },
  { id: 'post', assenta: 0.4, permanencia: 1.8, mergulho: 1, node: '[data-no-post]', moodyNoBrinquedo: true, brinquedo: post },
  { id: 'publicado', assenta: 0.4, permanencia: 1.6, mergulho: 1, poseInicial: 'contente', moodySaiJunto: true, brinquedo: publicado },
  { id: 'numeros', assenta: 0.4, permanencia: 1, mergulho: 1, brinquedo: numeros }, // sem Moody: ele saiu com o Publicado
  { id: 'fim', assenta: 0.4, permanencia: 0.2, mergulho: 0, brinquedo: fim }, // o fim da página
];

// Onde cada coisa acontece dentro do mergulho (0 = começo do primeiro movimento, 1 = tela cheia na cor)
const MERGULHO = {
  antecipa: [0, 0.16] as const, // encolhe 8% e volta (item 2)
  cresce: [0.16, 0.8] as const, // o node cresce até a tela (item 2, Pico)
  somem: [0.16, 0.5] as const, // o resto do quadro some
  cor: [0.4, 0.8] as const, // o node se enche da cor da parada seguinte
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
  /** põe tudo no estado final de uma vez (quando a pessoa passa direto: as funções de retorno do GSAP não rodam) */
  finalizar?: () => void;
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
  wrap: HTMLElement | null; // o Moody desta parada (os Números não têm)
  svg: SVGSVGElement | null;
  node: HTMLElement | null;
  cor: HTMLElement | null;
  outros: HTMLElement[];
  travel: number; // telas de rolagem útil da pista
  fAssenta: number;
  fSaida: number;
  dm: number;
  /** põe a parada no estado final de uma vez (o brinquedo e a entrada do Moody) */
  concluir: () => void;
  prog: number; // progresso suavizado da pista (0 a 1)
  // medidas, em pixels da tela, com o quadro preso
  S: number;
  tx: number;
  ty: number;
}

async function iniciar() {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const html = document.documentElement;

  // ---- as paradas ---------------------------------------------------------------------------------
  for (const p of PARADAS) if (p.preparar) p.preparar(document.querySelector<HTMLElement>(`#${p.id} .cena`)!);
  const E: Estado[] = PARADAS.map((p) => {
    const sec = document.getElementById(p.id)!;
    const palco = sec.querySelector<HTMLElement>('.cena-wrap')!;
    const cena = sec.querySelector<HTMLElement>('.cena')!;
    const wrap = cena.querySelector<HTMLElement>('[data-moody-wrap]');
    const svg = wrap?.querySelector<SVGSVGElement>('svg') ?? null;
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
      ((p.caixa ? node.querySelector<HTMLElement>(p.caixa) : null) ?? (node.firstElementChild as HTMLElement)).append(cor);
    }
    return {
      p,
      sec,
      palco,
      cena,
      wrap,
      svg,
      node,
      cor,
      outros: [...cena.children].filter((el) => el !== node && el !== wrap) as HTMLElement[],
      travel,
      fAssenta: p.assenta / travel,
      fSaida: (p.assenta + p.permanencia) / travel,
      dm: p.mergulho / travel,
      concluir: () => {},
      prog: 0,
      S: 1,
      tx: 0,
      ty: 0,
    };
  });

  // o Moody chega com a pose de chegada (a do desenho vem quando o brinquedo acaba)
  for (const e of E) if (e.p.poseInicial && e.svg) obterMoody(e.svg)?.ficarEntre(e.p.poseInicial, e.p.poseInicial, 0);

  // ---- a geometria, em pixels da tela, com o quadro preso ----------------------------------------
  const geo = { u: 1 };
  function medir() {
    const ref = E[0];
    geo.u = ref.cena.offsetWidth / 1440;
    const x0 = (ref.palco.clientWidth - ref.cena.offsetWidth) / 2;
    const y0 = (ref.palco.clientHeight - ref.cena.offsetHeight) / 2;
    for (const e of E) {
      if (e.node) {
        // do centro do node ao centro da tela, e a escala que cobre a tela inteira
        const cx = x0 + e.node.offsetLeft + e.node.offsetWidth / 2;
        const cy = y0 + e.node.offsetTop + e.node.offsetHeight / 2;
        e.tx = e.palco.clientWidth / 2 - cx;
        e.ty = e.palco.clientHeight / 2 - cy;
        e.S = Math.max(e.palco.clientWidth / e.node.offsetWidth, e.palco.clientHeight / e.node.offsetHeight) * 1.04;
      }
    }
  }
  medir();

  // ---- as pistas: assentar, brinquedo, saída ----------------------------------------------------------
  E.forEach((e, i) => {
    const prox = E[i + 1];

    // o brinquedo da parada (criado antes da linha do tempo: as peças que ele cria também somem no mergulho)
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
          b.tl.progress(1, true);
          b.finalizar?.();
        };
        e.concluir = completar;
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
    e.outros = [...e.cena.children].filter((el) => el !== e.node && el !== e.wrap) as HTMLElement[];

    // O Moody da parada (item 5): entra junto com o conteúdo dela (Freio longo), já na pose da ação, e sai
    // por opacity no começo da passagem (Suave). Nenhum Moody fica na tela durante o mergulho ou a viagem.
    const percursoDe = () => e.sec.offsetHeight - e.palco.clientHeight;
    const concluirBrinquedo = e.concluir;
    let entrou = i === 0; // a abertura tem a entrada própria (abertura.ts)
    if (i > 0 && e.svg && !e.p.moodyNoBrinquedo) {
      const entrada = gsap.fromTo(
        e.svg,
        { y: () => ENTRADA.y * geo.u, opacity: 0 },
        { y: 0, opacity: 1, duration: ENTRADA.duracao, ease: freioLongo, delay: 0.25, paused: true },
      );
      const jaEntrou = () => {
        entrou = true;
        entrada.progress(1);
      };
      e.concluir = () => {
        concluirBrinquedo();
        jaEntrou();
      };
      ScrollTrigger.create({
        trigger: e.sec,
        start: 'top top',
        onEnter: () => {
          if (entrou) return;
          entrou = true;
          entrada.play();
        },
        onEnterBack: () => !entrou && jaEntrou(),
        onRefresh: (self) => {
          if (!entrou && self.scroll() > self.start) jaEntrou();
        },
      });
    }
    if (prox) {
      const apaga = e.p.moodySaiJunto ? null : e.wrap; // o Publicado leva o Moody junto, na viagem
      // a conexão que ele segura sai e volta junto com ele, na mesma opacidade (item 5)
      const conexoes = () => e.cena.querySelectorAll('[data-conexao-moody]');
      const some = (ja: boolean) => {
        if (!apaga) return;
        const como = { duration: ja ? 0 : 0.18, ease: suave, overwrite: true };
        gsap.to(apaga, { opacity: 0, ...como });
        if (conexoes().length) gsap.to(conexoes(), { autoAlpha: 0, ...como });
      };
      const volta = () => {
        if (!apaga) return;
        const como = { duration: 0.18, ease: suave, overwrite: true };
        gsap.to(apaga, { opacity: 1, ...como });
        if (conexoes().length) gsap.to(conexoes(), { autoAlpha: 1, ...como });
      };
      ScrollTrigger.create({
        trigger: e.sec,
        start: () => `top+=${e.fSaida * percursoDe()} top`,
        onEnter: () => {
          e.concluir();
          some(false);
        },
        onLeaveBack: volta,
        onRefresh: (self) => {
          if (self.scroll() >= self.start) some(true);
        },
      });
    }

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: e.sec, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true },
      onUpdate: () => {
        e.prog = tl.progress();
        if (prox) e.cena.classList.toggle('mergulhando', e.prog > e.fSaida);
      },
    });

    // o conteúdo assenta de 93% a 100% (item 2, Freio longo)
    if (e.p.assenta > 0) {
      gsap.set(e.cena, { transformOrigin: '50% 50%' });
      if (i > 0 && E[i - 1].node) {
        // a parada anterior mergulhou: o node, já cheio da cor desta parada, é o fundo, e o conteúdo assenta
        // por cima dele (93% a 100%, saindo da transparência). O node só sai quando o assentar chega a 100%:
        // aí o fundo do palco (da mesma cor) entra e a pista anterior termina.
        const fundo = getComputedStyle(e.palco).backgroundColor;
        tl.fromTo(e.palco, { backgroundColor: 'rgba(0, 0, 0, 0)' }, { backgroundColor: fundo, ease: 'none', duration: 0.0001 }, e.fAssenta);
        // a transparência sai em metade do assentar, para o conteúdo nunca ficar fraco demais sobre o node
        tl.fromTo(e.cena, { opacity: 0 }, { opacity: 1, ease: freioLongo, duration: e.fAssenta * 0.5 }, 0);
      } else tl.fromTo(e.palco, { opacity: 0 }, { opacity: 1, ease: freioLongo, duration: e.fAssenta }, 0);
      tl.fromTo(e.cena, { scale: ASSENTA_DE }, { scale: 1, ease: freioLongo, duration: e.fAssenta }, 0);
    }

    // a saída: antecipa, cresce, enche de cor (item 2)
    if (e.node && e.cor && prox) {
      const no = e.node;
      const at = (a: number) => e.fSaida + a * e.dm;
      const dur = (a0: number, a1: number) => (a1 - a0) * e.dm;
      e.cor.style.background = getComputedStyle(prox.palco).backgroundColor;
      // o node que espia desfocado na borda ganha foco: a cópia nítida entra por opacity (o desfoque é fixo)
      const nitido = no.querySelector<HTMLElement>('[data-nitido]');
      const desfocado = no.querySelector<HTMLElement>('[data-proximo]');
      if (nitido && desfocado) {
        tl.to(desfocado, { opacity: 0, ease: suave, duration: dur(0, 0.3) }, at(0));
        tl.to(nitido, { opacity: 1, ease: suave, duration: dur(0, 0.3) }, at(0));
      }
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
    // a viagem simples, sem mergulho: o conteúdo sobe (Pico suave) e some enquanto a parada seguinte aparece
    // por cima, a cor passando por opacity (item 1 e item 2, só a parte da cor)
    if (!e.node && prox && e.dm > 0) {
      const at = (a: number) => e.fSaida + a * e.dm;
      const dur = (a0: number, a1: number) => (a1 - a0) * e.dm;
      tl.fromTo(e.cena, { y: 0 }, { y: () => -0.18 * e.palco.clientHeight, ease: picoSuave, duration: dur(0, 1), immediateRender: false }, at(0));
      // o conteúdo some junto com o aparecer da parada seguinte (a mesma janela dela), para nunca sobrar pouco na tela
      const aSeguinte = Math.max(0, 1 - prox.p.assenta / e.p.mergulho);
      tl.fromTo(e.cena, { opacity: 1 }, { opacity: 0, ease: suave, duration: dur(aSeguinte, 1), immediateRender: false }, at(aSeguinte));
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
      onToggle: (self) => promover([e.cor, e.node ? null : e.cena], self.isActive),
    });

  });

  /** onde, em pixels de rolagem, a parada termina de assentar (um pouco além, para o conteúdo estar a 100%) */
  const assentada = (e: Estado) => e.sec.offsetTop + e.fAssenta * (e.sec.offsetHeight - e.palco.clientHeight) + 4;
  function irParaAssentada(e: Estado) {
    e.concluir();
    scrollTo({ top: assentada(e), behavior: 'instant' });
    ScrollTrigger.update();
    // a câmera não precisa alcançar a rolagem: já chega no lugar
    for (const t of ScrollTrigger.getAll()) t.getTween?.(false)?.progress(1);
  }

  // o Tab chegou a um link do Fim antes de ele assentar: a página vai até lá, para o foco ficar à vista
  const ultima = E[E.length - 1];
  ultima.sec.addEventListener('focusin', () => {
    requestAnimationFrame(() => {
      if (scrollY < assentada(ultima) - 8) irParaAssentada(ultima);
    });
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
    const ids = ['midia', 'texto', 'post'];
    // cada link leva à parada já assentada e no estado final do brinquedo, nunca ao meio de uma passagem
    mapa.addEventListener('click', (ev) => {
      const link = (ev.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      const alvo = link ? E.find((e) => `#${e.p.id}` === link.getAttribute('href')) : null;
      if (!link || !alvo) return;
      ev.preventDefault();
      irParaAssentada(alvo);
      history.pushState(null, '', link.hash);
      const titulo = alvo.sec.querySelector<HTMLElement>('h2');
      titulo?.setAttribute('tabindex', '-1');
      titulo?.focus({ preventScroll: true });
    });
    const ativos = new Set<string>();
    const marcar = () => {
      // nas sobreposições duas paradas estão ativas ao mesmo tempo: vale a mais adiante
      const atual = [...ids].reverse().find((i) => ativos.has(i));
      for (const id of ids) {
        const link = mapa.querySelector<HTMLElement>(`a[href="#${id}"]`);
        if (!link) continue;
        if (id === atual) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    };
    for (const id of ids) {
      ScrollTrigger.create({
        trigger: `#${id}`,
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => {
          if (self.isActive) ativos.add(id);
          else ativos.delete(id);
          marcar();
        },
      });
    }
  }

  // ---- fecha: refaz as medidas quando a tela muda, depois que as fontes chegam ----------------------
  ScrollTrigger.addEventListener('refreshInit', medir);
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  html.classList.add('camera-pronta');
  (window as unknown as { __cameraPronta?: boolean }).__cameraPronta = true;

  // o contador de quadros, só com ?fps=1 (temporário: fica até o passo do celular)
  if (new URLSearchParams(location.search).get('fps') === '1') (await import('./diagnostico.ts')).iniciar();
}

// ---- os brinquedos ------------------------------------------------------------------------------------

/** Deixa o brinquedo no estado de antes de começar (o `from` só vale depois de renderizado uma vez). */
function pronto(tl: Timeline): Brinquedo {
  tl.progress(1, true);
  tl.progress(0, true);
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
  const moodySvg = q('[data-moody-wrap] svg');
  if (!moodySvg) return null;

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
  // depois da segunda conexão chegar ao cartão: o cartão e o Moody entram juntos, ele já segurando a ponta
  sobe([pedido], 2.5);
  tl.from(moodySvg, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo }, 2.5);
  return pronto(tl);
}

/**
 * O node `Texto #1`, que espia desfocado na borda da Mídia, vira o node que mergulha: ganha um
 * invólucro (para andar e crescer junto com uma cópia nítida) e a cópia nítida, que entra por
 * `opacity` enquanto o desfoque fixo some. O desfoque não é animado (docs/movimento.md).
 */
function prepararMidia(cena: HTMLElement) {
  const velho = cena.querySelector<HTMLElement>('[data-proximo]');
  if (!velho || cena.querySelector('[data-no-proximo]')) return;
  const inv = document.createElement('div');
  inv.setAttribute('data-no-proximo', '');
  inv.setAttribute('aria-hidden', 'true');
  inv.style.cssText = `position: absolute; left: ${velho.style.left}; top: ${velho.style.top}; width: ${velho.style.width}; z-index: 2`;
  velho.before(inv);
  velho.style.cssText = velho.style.cssText.replace(/(^|;\s*)(left|top|width|z-index):[^;]*/g, '$1');
  velho.style.position = 'relative';
  const nitido = velho.cloneNode(true) as HTMLElement;
  nitido.removeAttribute('data-proximo');
  nitido.setAttribute('data-nitido', '');
  nitido.style.filter = 'none';
  nitido.style.opacity = '0';
  nitido.style.position = 'absolute';
  nitido.style.left = '0';
  nitido.style.top = '0';
  nitido.style.width = '100%';
  inv.append(velho, nitido);
}

/** O recorte: a moldura começa na foto inteira (9:16) e o Moody puxa o canto até o 4:5; o Instagram fica pronto. */
function midia(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const q = (s: string) => cena.querySelector<HTMLElement>(s);
  const frame = q('[data-recorte]');
  const baixo = q('[data-recorte-sombra]'); // a sombra de baixo (158 px), que cresce com o canto que sobe
  const foto = q('[data-foto]');
  const linhaIg = q('[data-rede-ig]');
  const ajuste = q('[data-ajuste]');
  const recortado = q('[data-recortado]');
  const moody = q('[data-moody-wrap]');
  const proximo = q('[data-no-proximo]');
  if (!frame || !baixo || !foto || !linhaIg || !ajuste || !recortado || !moody) return null;
  const u = () => c.u();
  baixo.style.transformOrigin = '50% 100%';

  // o Instagram ainda "Fora da proporção" e o botão "Ajustar formato", por cima do estado final
  const cobertura = (el: HTMLElement) => {
    el.style.position = el.style.position || 'relative';
  };
  cobertura(linhaIg);
  const igAntes = linhaIg.cloneNode(true) as HTMLElement;
  igAntes.removeAttribute('data-rede-ig');
  igAntes.style.cssText += '; position: absolute; inset: 0; border-top: 0; background: var(--t-surface)';
  (igAntes.children[0] as HTMLElement).style.background = 'var(--c-pending)';
  const estado = igAntes.children[3] as HTMLElement;
  estado.style.color = 'var(--c-pendingText)';
  estado.textContent = 'Fora da proporção';
  linhaIg.append(igAntes);
  cobertura(ajuste);
  recortado.style.opacity = '0';
  const botao = document.createElement('span');
  botao.textContent = 'Ajustar formato';
  botao.setAttribute('aria-hidden', 'true');
  botao.style.cssText =
    'position: absolute; left: calc(14 * var(--u)); top: calc(10 * var(--u)); height: calc(30 * var(--u)); padding: 0 calc(12 * var(--u)); border-radius: calc(8 * var(--u)); background: var(--t-primary); color: var(--t-onPrimary); display: inline-flex; align-items: center; font-size: calc(12.5 * var(--u)); font-weight: 450';
  ajuste.append(botao);

  // a moldura começa na foto inteira (533 px, 9:16) e o canto de baixo sobe 158 px até o 4:5 (375 px); a borda de cima não se mexe
  const SOBE = 533 - 375;
  const K = 533 / 375;
  const etiquetas = [...frame.children] as HTMLElement[]; // as quatro alças e o "4:5"
  const rotulo = etiquetas[etiquetas.length - 1];
  frame.style.transformOrigin = '50% 0%';

  const blocos = [
    ...cena.querySelectorAll<HTMLElement>('[data-texto] > div:first-child, [data-texto] li'),
    ...([...cena.children] as HTMLElement[]).filter(
      (el) => !el.hasAttribute('data-texto') && el !== moody && el !== proximo && el !== baixo && !el.classList.contains('luz'),
    ),
  ];
  const tl = gsap.timeline({ paused: true });
  tl.from(blocos, { y: () => ENTRADA.y * u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, 0);

  const T = 1.3; // quando o Moody pega o canto
  const D = 1.2; // quanto dura o puxão (158 px, no ritmo de quem lê)
  tl.fromTo(frame, { scaleY: K }, { scaleY: 1, ease: geoAllDay, duration: D }, T);
  tl.fromTo(etiquetas.slice(0, 4), { scaleY: 1 / K }, { scaleY: 1, ease: geoAllDay, duration: D }, T);
  tl.fromTo(baixo, { scaleY: 0 }, { scaleY: 1, ease: geoAllDay, duration: D }, T);
  const passos = () => {
    const svg = moody.querySelector<SVGSVGElement>('svg');
    if (svg) obterMoody(svg)?.caminhar(SOBE - Number(gsap.getProperty(moody, 'y')) / u(), SOBE, 0, -1);
  };
  tl.fromTo(moody, { y: () => SOBE * u() }, { y: 0, ease: geoAllDay, duration: D, onUpdate: passos }, T);
  // a troca de estado que precisa ser notada (Estalo): o Instagram fica pronto, o botão vira a linha
  const E = T + D;
  tl.fromTo(igAntes, { opacity: 1 }, { opacity: 0, ease: estalo, duration: 0.3 }, E);
  tl.fromTo(botao, { opacity: 1 }, { opacity: 0, ease: estalo, duration: 0.3 }, E);
  tl.fromTo(recortado, { opacity: 0 }, { opacity: 1, ease: estalo, duration: 0.3 }, E);
  tl.fromTo(rotulo, { opacity: 0 }, { opacity: 1, ease: estalo, duration: 0.3 }, E);
  // o node que espia na borda ganha foco quando o brinquedo acaba (a cópia nítida entra por opacity)
  const b = pronto(tl);
  b.finalizar = () => {
    const svg = moody.querySelector<SVGSVGElement>('svg');
    if (svg) obterMoody(svg)?.caminhar();
  };
  return b;
}

const VAZIO = 'Escreva o pedido no painel e gere.'; // as frases do AINode.md do app
// quando cada "Gerar" é apertado, quanto o "Gerando" fica no espaço do resultado e a digitação (segundos)
const GERAR_TEXTO = { clique: 1.9, gerando: 2 };
const GERAR_IMAGEM = { clique: 3.9, gerando: 3 };

/**
 * "Ou crie direto no canvas": a ideia entra, as duas conexões se desenham, e os dois nodes de IA passam
 * pelos estados do app: vazio, "Gerando · 0:02" (o "Gerar" vira "Parar") e o resultado. No Texto IA o texto
 * vai aparecendo; na Imagem IA a foto aparece de uma vez (Estalo). Sem Moody.
 */
function criar(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const q = <T extends Element = HTMLElement>(s: string) => cena.querySelector<T>(s);
  const titulo = [...cena.querySelectorAll<HTMLElement>('[data-texto] > h2, [data-texto] > p')];
  const ideia = q('[data-ideia]');
  const textoIa = q('[data-texto-ia]');
  const imagemIa = q('[data-imagem-ia]');
  const svg = q<SVGSVGElement>('[data-linhas]');
  const legenda = q('[data-texto-ia] [data-resultado]');
  const foto = q('[data-imagem-ia] [data-resultado]');
  if (!ideia || !textoIa || !imagemIa || !svg || !legenda || !foto) return null;

  // a legenda em duas partes, como no Texto: a escrita e a que falta (invisível, para o cursor não pular)
  const no = legenda.firstChild;
  const cursor = legenda.lastElementChild as HTMLElement | null;
  if (!no || !cursor) return null;
  const completo = no.textContent ?? '';
  const digitado = document.createElement('span');
  const resto = document.createElement('span');
  resto.style.color = 'transparent';
  no.replaceWith(digitado);
  cursor.after(resto);

  // o espaço do resultado em surface-2, por cima: vazio ou "Gerando", sem ícone girando, sem brilho e sem barra
  const espaco = (dentro: HTMLElement, recuo: string, raio: string) => {
    const el = document.createElement('span');
    el.style.cssText = `position: absolute; inset: ${recuo}; display: flex; align-items: center; justify-content: center; padding: 0 calc(16 * var(--u)); box-sizing: border-box; text-align: center; border-radius: ${raio}; background: var(--t-surface2); color: var(--t-muted); font-size: calc(12 * var(--u)); font-variant-numeric: tabular-nums`;
    dentro.append(el);
    return el;
  };
  const noTexto = espaco(legenda, 'calc(10 * var(--u))', 'calc(8 * var(--u))');
  const naFoto = espaco(foto, '-1px', '0'); // o quadro da foto já arredonda os cantos
  const botao = (no: HTMLElement) => no.querySelector<HTMLElement>('[data-gerar]')!;
  // o botão ganha o rótulo num filho (ele troca de texto) e o anel em accent, que acende por opacity
  const botoes = [botao(textoIa), botao(imagemIa)].map((el) => {
    const rotulo = document.createElement('span');
    rotulo.textContent = el.textContent;
    const anel = document.createElement('span');
    anel.style.cssText = 'position: absolute; inset: calc(-1 * var(--u)); border-radius: inherit; border: calc(1.5 * var(--u)) solid var(--t-accent); opacity: 0';
    el.style.position = 'relative';
    el.replaceChildren(rotulo, anel);
    return { rotulo, anel };
  });
  const gerando = (s: number) => `Gerando · 0:0${Math.floor(s)}`;

  const escreve = completo.length / CPS;
  const comecaTexto = GERAR_TEXTO.clique + GERAR_TEXTO.gerando;
  const fimTexto = comecaTexto + escreve;
  const comecaFoto = GERAR_IMAGEM.clique + GERAR_IMAGEM.gerando;
  const FIM = Math.max(fimTexto, comecaFoto + 0.3);

  // tudo o que é texto na tela sai do tempo `t`, para o estado ser o certo em qualquer ponto
  const aplicar = (t: number) => {
    const n = Math.round(Math.min(completo.length, Math.max(0, (t - comecaTexto) * CPS)));
    digitado.textContent = completo.slice(0, n);
    resto.textContent = completo.slice(n);
    cursor.style.visibility = t >= comecaTexto ? '' : 'hidden';
    noTexto.textContent = t < GERAR_TEXTO.clique ? VAZIO : gerando(Math.min(t - GERAR_TEXTO.clique, GERAR_TEXTO.gerando));
    naFoto.textContent = t < GERAR_IMAGEM.clique ? VAZIO : gerando(Math.min(t - GERAR_IMAGEM.clique, GERAR_IMAGEM.gerando));
    botoes[0].rotulo.textContent = t >= GERAR_TEXTO.clique && t < fimTexto ? 'Parar' : 'Gerar';
    botoes[1].rotulo.textContent = t >= GERAR_IMAGEM.clique && t < comecaFoto ? 'Parar' : 'Gerar';
  };

  const tl = gsap.timeline({ paused: true });
  const sobe = (els: HTMLElement[], em: number) =>
    tl.from(els, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, em);
  sobe(titulo, 0);
  sobe([ideia], 0.25);
  // as conexões nascem da porta da ideia, pelo comprimento (item 3)
  [...svg.querySelectorAll<SVGPathElement>('path')].forEach((path, i) => {
    path.setAttribute('pathLength', '1');
    path.style.strokeDasharray = '1';
    tl.fromTo(path, { strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0, opacity: 1, duration: ENTRADA.duracao, ease: freioLongo }, 0.75 + i * 0.15);
  });
  sobe([textoIa, imagemIa], 0.95);
  // o "Gerar" apertado: o anel acende (Estalo) e apaga
  [GERAR_TEXTO.clique, GERAR_IMAGEM.clique].forEach((em, i) => {
    tl.fromTo(botoes[i].anel, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: estalo, immediateRender: false }, em);
    tl.to(botoes[i].anel, { opacity: 0, duration: 0.3, ease: suave }, em + 0.6);
  });
  tl.fromTo(noTexto, { opacity: 1 }, { opacity: 0, duration: 0.3, ease: estalo, immediateRender: false }, comecaTexto);
  tl.fromTo(naFoto, { opacity: 1 }, { opacity: 0, duration: 0.3, ease: estalo, immediateRender: false }, comecaFoto);
  // o desenho da foto só existe com o resultado, para nada aparecer pelos cantos do "Gerando"
  tl.from(foto.querySelectorAll('circle, path'), { opacity: 0, duration: 0.3, ease: estalo }, comecaFoto);
  const relogio = { t: 0 };
  tl.fromTo(relogio, { t: 0 }, { t: FIM, duration: FIM, ease: 'none', onUpdate: () => aplicar(relogio.t) }, 0);

  const b = pronto(tl);
  aplicar(0);
  b.finalizar = () => aplicar(FIM);
  return b;
}

const TEXTO_COMPLETO_DE = 190; // as duas primeiras frases já aparecem escritas (até "frete grátis até domingo.")
const CPS = 30; // o texto digita a ~30 caracteres por segundo (item 4)

/** O Texto: o resto do texto é digitado, os contadores acompanham, o X e o Threads passam do limite. */
function texto(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const q = (s: string) => cena.querySelector<HTMLElement>(s);
  const rotulo = q('label');
  const moodyWrap = q('[data-moody-wrap]');
  const moodySvg = moodyWrap?.querySelector<SVGSVGElement>('svg');
  const cartao = rotulo?.parentElement;
  if (!rotulo || !cartao || !moodyWrap || !moodySvg) return null;
  const moody = obterMoody(moodySvg);

  // o texto em duas partes: a que já foi digitada e a que falta (invisível, só para o cartão não crescer)
  const no = [...rotulo.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim().length > 100);
  const cursor = rotulo.lastElementChild as HTMLElement;
  if (!no) return null;
  const completo = no.textContent ?? '';
  const digitado = document.createElement('span');
  const resto = document.createElement('span');
  resto.style.color = 'transparent';
  no.replaceWith(digitado);
  cursor.after(resto);

  // as quatro linhas dos contadores
  const linhas = [...cartao.children].slice(2) as HTMLElement[];
  const limites = ['2.200', '3.000', '500', '280'];
  const nomes = ['Instagram', 'LinkedIn', 'Threads', 'X'];
  const contador = (linha: HTMLElement) => linha.children[3] as HTMLElement;
  const contadores = linhas.map(contador);

  // Threads e X: o estado final é o âmbar do desenho; por cima fica o verde de antes de passar do limite
  const verdes = [2, 3].map((i) => {
    const linha = linhas[i];
    linha.style.position = 'relative';
    const v = linha.cloneNode(true) as HTMLElement;
    v.style.cssText += '; position: absolute; inset: 0; border-top: 0; background: var(--t-surface)';
    (v.children[0] as HTMLElement).style.background = 'var(--c-published)';
    (v.children[3] as HTMLElement).style.color = 'var(--t-muted)';
    linha.append(v);
    return { el: v, cont: v.children[3] as HTMLElement };
  });

  const aplicar = (n: number) => {
    const k = Math.min(completo.length, Math.max(0, Math.round(n)));
    digitado.textContent = completo.slice(0, k);
    resto.textContent = completo.slice(k);
    contadores.forEach((el, i) => (el.textContent = `${k} de ${limites[i]}`));
    verdes.forEach((v, i) => (v.cont.textContent = `${k} de ${limites[i + 2]}`));
  };
  aplicar(TEXTO_COMPLETO_DE);

  const blocos = [
    ...cena.querySelectorAll<HTMLElement>('[data-texto] > div:first-child, [data-texto] li'),
    cartao,
  ];
  const tl = gsap.timeline({ paused: true });
  tl.from(blocos, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, 0);

  // a digitação, no ritmo de quem lê
  const T0 = 1.0;
  const proxy = { n: TEXTO_COMPLETO_DE };
  const restante = completo.length - TEXTO_COMPLETO_DE;
  tl.to(proxy, { n: completo.length, duration: restante / CPS, ease: 'none', onUpdate: () => aplicar(proxy.n) }, T0);
  // o X passa de 280 e o Threads de 500 (Estalo); o Moody olha para o que apontou quando o primeiro estoura
  const quando = (limite: number) => T0 + (limite - TEXTO_COMPLETO_DE) / CPS;
  tl.fromTo(verdes[1].el, { opacity: 1 }, { opacity: 0, ease: estalo, duration: 0.3 }, quando(280));
  tl.fromTo(verdes[0].el, { opacity: 1 }, { opacity: 0, ease: estalo, duration: 0.3 }, quando(500));
  tl.call(() => moody?.irPara('apontando'), [], quando(280));
  void nomes;

  const b = pronto(tl);
  b.finalizar = () => {
    aplicar(completo.length);
    moody?.ficarEntre('apontando', 'apontando', 0);
  };
  return b;
}

/**
 * O Post: a conexão da imagem se desenha sozinha até a porta; depois o Moody entra e leva a ponta da conexão
 * do Texto da porta do Texto #1 até a porta do Post, com a linha nascendo junto com a mão. Quando encaixa,
 * o Post ganha corpo e as prévias de cada rede entram.
 */
function post(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const q = (s: string) => cena.querySelector<HTMLElement>(s);
  const texto = [...cena.querySelectorAll<HTMLElement>('[data-texto] > h2, [data-texto] > p')];
  const entradas = [...cena.querySelectorAll<HTMLElement>('[data-entrada], [data-porta]')]; // as portas de entrada ficam desde o começo
  const no = q('[data-no-post]');
  const previas = [...cena.querySelectorAll<HTMLElement>('[data-previa]')];
  const linhas = cena.querySelector<SVGSVGElement>('[data-linhas]');
  const moodyWrap = q('[data-moody-wrap]');
  const moodySvg = moodyWrap?.querySelector<SVGSVGElement>('svg');
  const caminhos = [...(linhas?.querySelectorAll<SVGPathElement>('path') ?? [])];
  if (!no || !linhas || !moodyWrap || !moodySvg || previas.length === 0 || caminhos.length !== 2) return null;
  const [imagem, conexaoTexto] = caminhos;

  // o caminho da ponta da conexão do Texto, em pontos (antes de o pathLength normalizar o desenho)
  const comprimento = conexaoTexto.getTotalLength();
  const PONTOS = 160;
  const trilha = Array.from({ length: PONTOS + 1 }, (_, i) => conexaoTexto.getPointAtLength((comprimento * i) / PONTOS));
  const fim = trilha[PONTOS];
  const ponta = (s: number) => {
    const k = Math.min(PONTOS, Math.max(0, s * PONTOS));
    const i = Math.min(PONTOS - 1, Math.floor(k));
    const f = k - i;
    return { x: trilha[i].x + (trilha[i + 1].x - trilha[i].x) * f, y: trilha[i].y + (trilha[i + 1].y - trilha[i].y) * f };
  };
  // o Moody anda com a mão na ponta: a mão fica na porta no fim, então o deslocamento é a ponta menos a porta
  const levar = (s: number) => {
    const p = ponta(s);
    gsap.set(moodyWrap, { x: (p.x - fim.x) * c.u(), y: (p.y - fim.y) * c.u() });
    const antes = ponta(s - 0.01);
    const depois = ponta(s + 0.01);
    obterMoody(moodySvg)?.caminhar(s * comprimento, comprimento, depois.x - antes.x, depois.y - antes.y);
  };
  // na mão dele, a linha é dele (sai junto com ele); encaixada na porta do Post, é do canvas
  conexaoTexto.setAttribute('data-conexao-moody', '');
  const encaixar = () => conexaoTexto.removeAttribute('data-conexao-moody');

  // as conexões de verdade nascem desenhadas da porta de saída para a frente (item 3), por stroke-dashoffset
  for (const p of caminhos) {
    p.setAttribute('pathLength', '1');
    p.setAttribute('stroke-dasharray', '1');
  }

  const tl = gsap.timeline({ paused: true });
  const sobe = (els: HTMLElement[], em: number, intervalo = ENTRADA.intervalo) =>
    tl.from(els, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: intervalo }, em);
  sobe(texto, 0);
  sobe(entradas, 0.25);
  tl.fromTo(imagem, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: ENTRADA.duracao, ease: freioLongo }, 0.9);
  // o Moody entra, já com a mão na porta do Texto #1, e leva a ponta até a porta do Post
  tl.from(moodySvg, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo }, 1.5);
  const VIAGEM = 1.4;
  tl.fromTo(conexaoTexto, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: VIAGEM, ease: freioLongo }, 1.7);
  const proxy = { s: 0 };
  tl.to(proxy, { s: 1, duration: VIAGEM, ease: freioLongo, onUpdate: () => levar(proxy.s) }, 1.7);
  // encaixou: o post ganha corpo e as prévias entram
  tl.call(encaixar, [], 1.7 + VIAGEM);
  sobe([no], 1.7 + VIAGEM);
  sobe(previas, 2.0 + VIAGEM, 0.15);

  const b = pronto(tl);
  levar(0); // o estado de antes: o Moody com a mão na porta do Texto #1
  b.finalizar = () => {
    levar(1);
    encaixar();
  };
  return b;
}

/** O Publicado: os canais ficam verdes um a um, o card do calendário acende e o Moody comemora. */
function publicado(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const filhos = [...cena.children] as HTMLElement[];
  const titulo = filhos.find((el) => el.hasAttribute('data-texto'));
  const calendario = filhos.find((el) => el.textContent?.includes('Dezembro 2026'));
  const cartao = filhos.find((el) => el !== calendario && el.firstElementChild?.textContent?.startsWith('Post #1'));
  const moodyWrap = filhos.find((el) => el.hasAttribute('data-moody-wrap'));
  const dia = [...calendario.querySelectorAll<HTMLElement>('span')].find((el) => el.textContent === 'Linha Kids')?.parentElement;
  const pontos = dia ? ([...dia.querySelectorAll<HTMLElement>('span span')].filter((el) => el.children.length === 0 && el.style.borderRadius) as HTMLElement[]) : [];
  const canais = [...(cartao?.children[1]?.children ?? [])] as HTMLElement[];
  const moodySvg = moodyWrap?.querySelector<SVGSVGElement>('svg');
  if (!titulo || !calendario || !cartao || !dia || pontos.length !== 3 || canais.length !== 3 || !moodySvg) return null;
  const moody = obterMoody(moodySvg);

  // cada canal chega ao estado final (verde, com o visto) e, por cima, fica o estado de antes (Estalo ao trocar)
  const antes = canais.map((canal) => {
    canal.style.position = 'relative';
    const a = canal.cloneNode(true) as HTMLElement;
    a.setAttribute('aria-hidden', 'true');
    a.style.cssText += '; position: absolute; inset: 0; box-sizing: border-box; background: var(--t-surface); color: var(--t-muted); border: calc(1 * var(--u)) solid var(--t-borderStrong)';
    const visto = a.querySelector('svg');
    if (visto) {
      const bolinha = document.createElement('span');
      bolinha.style.cssText = 'width: calc(6 * var(--u)); height: calc(6 * var(--u)); border-radius: 999px; background: var(--t-muted); flex: none';
      visto.replaceWith(bolinha);
    }
    canal.append(a);
    return a;
  });

  const tl = gsap.timeline({ paused: true });
  const sobe = (els: HTMLElement[], em: number) =>
    tl.from(els, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, em);
  sobe([...titulo.querySelectorAll<HTMLElement>('h2')], 0);
  sobe([cartao], 0.25);
  sobe([calendario], 0.5);
  sobe([dia], 1.0);
  // cada canal sai (Estalo), e o ponto do card no calendário acende junto
  const T = 1.7;
  const PASSO = 0.5;
  antes.forEach((a, i) => {
    tl.fromTo(a, { opacity: 1 }, { opacity: 0, ease: estalo, duration: 0.3 }, T + i * PASSO);
    tl.fromTo(pontos[i], { opacity: 0.25 }, { opacity: 1, ease: estalo, duration: 0.3 }, T + i * PASSO);
  });
  // o Moody comemora quando o último canal fica verde: troca de pose e um pulo pequeno (Passa e volta, 3%)
  const C = T + 2 * PASSO + 0.3;
  tl.call(() => moody?.irPara('comemorando'), [], C);
  tl.fromTo(moodyWrap, { y: 0 }, { y: () => -16 * c.u(), ease: passaEVolta, duration: 0.5 }, C);
  tl.to(moodyWrap, { y: 0, ease: suave, duration: 0.4 }, C + 0.5);

  const b = pronto(tl);
  b.finalizar = () => moody?.ficarEntre('comemorando', 'comemorando', 0);
  return b;
}

/** Os Números: os três cartões entram prontos, e os dois vereditos aparecem (Estalo). Nada sobe contando. */
function numeros(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const [texto, ...cartoes] = [...cena.querySelectorAll<HTMLElement>(':scope > [data-texto]')];
  if (!texto || cartoes.length !== 3) return null;
  const vereditos = cartoes.slice(1).map((el) => el.lastElementChild as HTMLElement);

  const tl = gsap.timeline({ paused: true });
  const sobe = (els: HTMLElement[], em: number) =>
    tl.from(els, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, em);
  sobe([...texto.querySelectorAll<HTMLElement>('h2, p')], 0);
  sobe(cartoes, 0.25);
  // primeiro o que dá para afirmar, depois o que ainda não
  vereditos.forEach((el, i) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: estalo }, 1.2 + i * 0.5));
  return pronto(tl);
}

/** O Fim: o fecho, o "em breve" e onde acompanhar entram (item 4). O nome já chega montado, assentando com a seção. */
function fim(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const linhas = [...cena.querySelectorAll<HTMLElement>('div[data-texto] > h2, div[data-texto] > p')];
  if (!linhas.length) return null;
  const tl = gsap.timeline({ paused: true });
  tl.from(linhas, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, 0);
  return pronto(tl);
}
