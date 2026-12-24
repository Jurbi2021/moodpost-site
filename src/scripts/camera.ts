// A câmera do passeio. Docs/movimento.md: item 1 (câmera presa à rolagem), item 2 (o mergulho e a cor
// que passa), item 3 (as conexões), item 4 (o conteúdo e os brinquedos), item 5 (o Moody) e item 6
// (o mapa; a grade está em grade.ts).
//
// A rolagem é sempre a nativa: nada de pin, Lenis, ScrollSmoother nem normalizeScroll, e nenhum
// ouvinte de wheel ou touch. Cada parada é a sua própria pista (algumas alturas de tela, em `svh`) e o
// quadro fica `position: sticky` dentro dela; o ScrollTrigger só lê o progresso e move uma linha do
// tempo com `scrub: 0.5` (a câmera alcança a rolagem em meio segundo).
// Sem movimento reduzido e sem JavaScript, nada disto existe: a página é a do passo 4.

import { secaoVista } from './cookies.ts';
import { secaoParaRestaurar } from './restauro.ts';
import { geoAllDay, freioLongo, pico, picoSuave, suave, estalo, passaEVolta } from './curvas.ts';
import { obterMoody } from './moody.ts';
import { mascarar } from './defora.ts';
import { desenharConexoes } from './conexoes.ts';
import { criarLista, fatia } from './lista.ts';
import type { NomePose } from './moody-poses.ts';
import { composicaoCelular, desenhoAtual, modoAtual } from './modo.ts';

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
  { id: 'abertura', assenta: 0, permanencia: 0.5, mergulho: 1, node: '[data-no]', brinquedo: aberturaCelular },
  { id: 'de-fora', assenta: 0.4, permanencia: 0.5, mergulho: 1, moodyNoBrinquedo: true, brinquedo: deFora }, // sai em viagem simples
  { id: 'criar', assenta: 0.4, permanencia: 0.6, mergulho: 1, node: '[data-no-mergulho]', brinquedo: criar }, // sem Moody
  {
    id: 'midia',
    assenta: 0.4,
    permanencia: 2.1, // 0,7 por item da lista
    moodyNoBrinquedo: true,
    mergulho: 1,
    node: '[data-no-proximo]',
    caixa: '[data-nitido] > div',
    preparar: prepararMidia,
    brinquedo: midia,
  },
  { id: 'texto', assenta: 0.4, permanencia: 2.1, mergulho: 1, moodyNoBrinquedo: true, brinquedo: texto }, // 0,7 por item da lista
  { id: 'post', assenta: 0.4, permanencia: 1.8, mergulho: 1, node: '[data-no-post]', moodyNoBrinquedo: true, brinquedo: post },
  { id: 'publicado', assenta: 0.4, permanencia: 1.6, mergulho: 1, poseInicial: 'contente', moodySaiJunto: true, brinquedo: publicado },
  { id: 'numeros', assenta: 0.4, permanencia: 1, mergulho: 1, brinquedo: numeros }, // sem Moody: ele saiu com o Publicado
  { id: 'fim', assenta: 0.4, permanencia: 0.2, mergulho: 0, brinquedo: fim }, // o fim da página
];

// Onde cada coisa acontece dentro do mergulho (0 = começo do primeiro movimento, 1 = tela cheia na cor)
const MERGULHO = {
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
  /** nas paradas com a lista lateral: o estado de cada item */
  itens?: Itens;
}
export interface Itens {
  /** o estado de antes de a pessoa chegar */
  antes: () => void;
  /** mostra o item: com `animar`, a ação dele toca; sem, o estado aparece pronto, só por opacity */
  mostrar: (i: number, animar: boolean) => void;
}

const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const celular = composicaoCelular();
const modo = modoAtual();

// a janela mudou de modo (girou o celular, ou o desktop foi estreitado): recomeça no modo certo
{
  let tempo = 0;
  let secaoAoGirar = '';
  // girar o celular muda a altura de tudo e a rolagem se ajusta antes de o `resize` chegar: a seção em que
  // a pessoa estava é a que o último movimento de rolagem, de antes da virada, registrou
  const historico: { t: number; id: string }[] = [];
  let quadro = 0;
  addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => {
        historico.push({ t: performance.now(), id: secaoAtual() });
        if (historico.length > 12) historico.shift();
      });
    },
    { passive: true },
  );
  addEventListener('resize', () => {
    if (!tempo) {
      const antes = historico.filter((h) => h.t < performance.now() - 120).pop() ?? historico[historico.length - 1];
      secaoAoGirar = antes?.id ?? secaoAtual();
    }
    clearTimeout(tempo);
    tempo = window.setTimeout(() => {
      tempo = 0;
      if (modoAtual() === modo) return;
      // recarrega no modo certo; no celular, guarda a seção em que a pessoa estava, para voltar ao começo dela
      if (composicaoCelular()) sessionStorage.setItem(CHAVE_SECAO, secaoAoGirar);
      location.reload();
    }, 250);
  });
}

const CHAVE_SECAO = 'moodpost-secao';
/** A seção que está no meio da tela. */
function secaoAtual(): string {
  const meio = scrollY + innerHeight / 2;
  const secoes = [...document.querySelectorAll<HTMLElement>('main > .secao, .passeio-mapa > .secao')];
  return ([...secoes].reverse().find((el) => el.getBoundingClientRect().top + scrollY <= meio) ?? secoes[0])?.id ?? '';
}
/** Depois de girar o celular: volta ao começo da seção em que a pessoa estava (uma vez). `topo` dá o ponto de rolagem. */
function restaurarSecao(topo: (id: string) => number | null) {
  const id = sessionStorage.getItem(CHAVE_SECAO);
  if (!id) return;
  sessionStorage.removeItem(CHAVE_SECAO);
  const y = topo(id);
  if (y !== null) scrollTo({ top: y, behavior: 'instant' });
}
/**
 * Com a câmera, a rolagem é nossa: o navegador não a restaura (ela chegaria antes de as pistas estarem medidas).
 * Ao sair, guarda a seção em que a pessoa estava; ao carregar, recarregando ou voltando no histórico, o fim de
 * `iniciar` leva ao começo dela, já assentada. Uma visita nova começa no topo, ou no `#hash` de uma seção.
 */
function prepararRestauro() {
  history.scrollRestoration = 'manual';
  const ids = [...document.querySelectorAll<HTMLElement>('main > .secao, .passeio-mapa > .secao')].map((el) => el.id);
  const tipo = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
  const id = secaoParaRestaurar(tipo, sessionStorage.getItem(CHAVE_SECAO), location.hash, ids);
  if (id) sessionStorage.setItem(CHAVE_SECAO, id);
  else sessionStorage.removeItem(CHAVE_SECAO);
  addEventListener('pagehide', () => {
    // o girar do celular já guardou a seção dele: não sobrescreve
    if (!sessionStorage.getItem(CHAVE_SECAO)) sessionStorage.setItem(CHAVE_SECAO, secaoAtual());
  });
}
// sem câmera (modo aberto) a seção é só um bloco da página
if (modo === 'aberto') {
  // as seções abertas, uma embaixo da outra: a seção vale como vista ao cruzar a faixa do meio da tela
  const faixa = new IntersectionObserver(
    (lista) => {
      for (const l of lista) if (l.isIntersecting) secaoVista(l.target.id);
    },
    { rootMargin: '-45% 0px -45% 0px' },
  );
  for (const sec of document.querySelectorAll<HTMLElement>('main .secao[id]')) faixa.observe(sec);
  history.scrollRestoration = 'manual';
  addEventListener('load', () => restaurarSecao((id) => document.getElementById(id)?.offsetTop ?? null));
}

if (modo === 'largo' || modo === 'celular') {
  prepararRestauro();
  iniciar().catch((e) => {
    console.error(e);
    // se algo falhar, a página volta a ser a do passo 4
    document.documentElement.classList.remove('camera');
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
  /** toca o brinquedo, se ainda não tocou */
  tocar: () => void;
  // medidas, em pixels da tela, com o quadro preso
  S: number;
  tx: number;
  ty: number;
}

/**
 * As paradas que valem neste modo. No celular, só as seções já desenhadas para ele (`data-celular`), com
 * o tempo de cada uma pelo celular; a última delas não mergulha, porque a seguinte ainda é só texto.
 */
function paradasDoModo(): Parada[] {
  if (!celular) return PARADAS;
  const feitas = PARADAS.filter((p) => document.querySelector(`#${p.id}[data-celular]`)).map((p) => ({ ...p, ...(CELULAR[p.id] ?? {}) }));
  const ultima = feitas[feitas.length - 1];
  if (ultima && ultima.id !== PARADAS[PARADAS.length - 1].id) ultima.mergulho = 0;
  return feitas;
}

/** O que muda de tempo no celular, onde a câmera desce na vertical (alturas de tela de rolagem). */
const CELULAR: Record<string, Partial<Parada>> = {
  abertura: { permanencia: 1.6 }, // a rolagem leva a ponta do Moody até a porta do Post, onde ela encaixa
  'de-fora': { permanencia: 2 }, // os dois momentos: o Figma, depois o MCP
  criar: { permanencia: 0.8 },
};

async function iniciar() {
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const html = document.documentElement;

  // ---- as paradas ---------------------------------------------------------------------------------
  const paradas = paradasDoModo();
  for (const p of paradas) if (p.preparar) p.preparar(document.querySelector<HTMLElement>(`#${p.id} .cena`)!);
  const E: Estado[] = paradas.map((p) => {
    const sec = document.getElementById(p.id)!;
    const palco = sec.querySelector<HTMLElement>('.cena-wrap')!;
    const cena = sec.querySelector<HTMLElement>('.cena')!;
    const wrap = cena.querySelector<HTMLElement>('[data-moody-wrap]');
    const svg = wrap?.querySelector<SVGSVGElement>('svg') ?? null;
    const travel = p.assenta + p.permanencia + p.mergulho;
    sec.style.setProperty('--telas', String(1 + travel));
    // A pista da parada seguinte sobe por cima da anterior, para o conteúdo dela terminar de assentar
    // exatamente quando o mergulho da anterior termina: nunca há tela só de uma cor.
    if (paradas.find((q, j) => paradas[j + 1] === p && q.mergulho > 0)) {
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
      tocar: () => {},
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
    geo.u = ref.cena.offsetWidth / desenhoAtual().w;
    const x0 = (ref.palco.clientWidth - ref.cena.offsetWidth) / 2;
    // no celular o palco vai até o fim da tela e o quadro fica centrado só na parte de cima (100svh)
    const y0 = celular ? ref.cena.offsetTop : (ref.palco.clientHeight - ref.cena.offsetHeight) / 2;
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

  /** O fim de uma pista: a base dela na base do palco. No celular o palco é mais alto que a janela com as
   * barras do navegador à vista, e "bottom bottom" terminaria no lugar errado. */
  const fimDaPista = (palco: HTMLElement) => (celular ? () => `bottom ${palco.offsetHeight}px` : 'bottom bottom');

  // o salto do mapa: as paradas que ele só atravessa não contam como vistas, e a de chegada toca do começo
  let salto: Estado | null = null;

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
          if (salto) return;
          tocou = true;
          b.tl.progress(1, true);
          b.finalizar?.();
        };
        e.concluir = completar;
        e.tocar = tocar;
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
        // a lista lateral: a rolagem avança item a item, e o clique num título leva a ele
        if (b.itens) {
          const itens = b.itens;
          let atual = -1;
          const feitos = new Set<number>(); // a ação de cada item toca uma vez, indo para a frente
          const lista = criarLista(e.cena, (i) => irPara(e, i === 0 ? e.fAssenta : e.fAssenta + (i * (e.fSaida - e.fAssenta)) / 3));
          itens.antes();
          const ler = (self: InstanceType<ST>) => {
            if (salto && salto !== e) return;
            if (atual < 0 && self.scroll() < self.start) return;
            const saindo = self.progress >= e.fSaida;
            const i = saindo ? lista.total - 1 : fatia(self.progress, e.fAssenta, e.fSaida, lista.total);
            if (i === atual) return;
            const animar = !saindo && i > atual && !feitos.has(i);
            for (let k = 0; k <= i; k++) feitos.add(k);
            atual = i;
            lista.ativar(i);
            itens.mostrar(i, animar);
          };
          ScrollTrigger.create({ trigger: e.sec, start: 'top top', end: fimDaPista(e.palco), onEnter: ler, onUpdate: ler, onRefresh: ler });
        }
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
        if (salto) return;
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
    // a parada assentou: o evento `secao_vista` (só para quem aceitou os cookies). Um salto do mapa só conta a
    // parada de chegada, e não as que ele atravessa.
    ScrollTrigger.create({
      trigger: e.sec,
      start: () => `top+=${e.fAssenta * percursoDe()} top`,
      onEnter: () => (!salto || salto === e) && secaoVista(e.p.id),
      onEnterBack: () => (!salto || salto === e) && secaoVista(e.p.id),
    });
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
      scrollTrigger: { trigger: e.sec, start: 'top top', end: fimDaPista(e.palco), scrub: 0.5, invalidateOnRefresh: true },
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

    // a saída: o node cresce direto, sem encolher antes, e se enche de cor (item 2)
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

  /** onde, em pixels de rolagem, a pista passa de `fracao` (um pouco além, para o conteúdo estar a 100%) */
  const naPista = (e: Estado, fracao: number) => e.sec.offsetTop + fracao * (e.sec.offsetHeight - e.palco.clientHeight) + 4;
  const assentada = (e: Estado) => naPista(e, e.fAssenta);
  const irParaAssentada = (e: Estado) => irPara(e, e.fAssenta);
  /** salta, sem rolagem animada, para uma fração da pista */
  function irPara(e: Estado, fracao: number) {
    e.concluir();
    rolarAte(e, fracao);
  }
  function rolarAte(e: Estado, fracao: number) {
    scrollTo({ top: naPista(e, fracao), behavior: 'instant' });
    ScrollTrigger.update();
    // a câmera não precisa alcançar a rolagem: já chega no lugar
    for (const t of ScrollTrigger.getAll()) t.getTween?.(false)?.progress(1);
  }

  // o Tab chegou a um botão ou link de uma parada antes de ela assentar, ou já de saída: a página vai até
  // lá, para o foco ficar à vista. Só pelo teclado (um clique não mexe na rolagem).
  for (const e of [...E.filter((x) => ['de-fora', 'midia', 'texto', 'numeros'].includes(x.p.id)), E[E.length - 1]]) {
    e.sec.addEventListener('focusin', (ev) => {
      if (!(ev.target as Element).matches(':focus-visible')) return;
      requestAnimationFrame(() => {
        const saida = e.sec.offsetTop + e.fSaida * (e.sec.offsetHeight - e.palco.clientHeight);
        if (scrollY < assentada(e) - 8 || (e.p.mergulho > 0 && scrollY > saida)) irParaAssentada(e);
      });
    });
  }

  // ---- o mapa: só a partir da Mídia, com "onde estou" (item 6) --------------------------------------
  const mapa = document.querySelector<HTMLElement>('.mapa');
  const ancora = document.querySelector<HTMLElement>('.mapa-ancora');
  if (mapa && ancora) {
    const lista = celular ? ligarListaDoMapa(ancora) : null;
    ScrollTrigger.create({
      trigger: '#midia',
      endTrigger: '#post',
      start: 'top top',
      end: fimDaPista(document.querySelector<HTMLElement>('#post .cena-wrap')!),
      onToggle: (self) => mapa.toggleAttribute('data-visivel', self.isActive),
    });
    const ids = ['midia', 'texto', 'post'];
    // cada link leva ao começo da parada, já assentada (nunca ao meio de uma passagem), e o brinquedo toca
    // se ainda não tocou
    ancora.addEventListener('click', (ev) => {
      const link = (ev.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (link) lista?.fechar(false);
      const alvo = link ? E.find((e) => `#${e.p.id}` === link.getAttribute('href')) : null;
      if (!link || !alvo) return;
      ev.preventDefault();
      salto = alvo;
      rolarAte(alvo, alvo.fAssenta);
      salto = null;
      alvo.tocar();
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
        // a barra e a lista (celular) marcam o mesmo passo
        for (const link of ancora.querySelectorAll<HTMLElement>(`a[href="#${id}"]`)) {
          if (id === atual) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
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
  if (sessionStorage.getItem(CHAVE_SECAO)) {
    history.scrollRestoration = 'manual';
    restaurarSecao((id) => {
      const e = E.find((x) => x.p.id === id);
      return e ? naPista(e, e.fAssenta) : (document.getElementById(id)?.offsetTop ?? null);
    });
    ScrollTrigger.update();
  }
  (window as unknown as { __cameraPronta?: boolean }).__cameraPronta = true;
}

/**
 * A lista do mapa no celular (tela 13): tocar na barra abre, por cima da seção, com o passo atual marcado.
 * Fechar, Esc, a cortina e a rolagem fecham; o Tab fica dentro da lista enquanto ela está aberta.
 */
function ligarListaDoMapa(ancora: HTMLElement) {
  const q = <T extends HTMLElement>(s: string) => ancora.querySelector<T>(s)!;
  const abrir = q<HTMLButtonElement>('.mapa-abrir');
  const lista = q('.mapa-lista');
  const cortina = q('.mapa-cortina');
  const fechar = q<HTMLButtonElement>('.mapa-fechar');
  let aberta = false;
  let y0 = 0;

  function alternar(abre: boolean, devolverFoco = true) {
    if (abre === aberta) return;
    aberta = abre;
    lista.classList.toggle('aberta', abre);
    cortina.classList.toggle('aberta', abre);
    abrir.setAttribute('aria-expanded', String(abre));
    if (abre) {
      y0 = scrollY;
      // o foco vai ao passo atual (ou ao primeiro); a lista só fica visível depois do primeiro quadro
      requestAnimationFrame(() => (lista.querySelector<HTMLElement>('a[aria-current]') ?? lista.querySelector<HTMLElement>('a'))?.focus({ preventScroll: true }));
    } else if (devolverFoco) abrir.focus({ preventScroll: true });
  }

  abrir.addEventListener('click', () => alternar(true));
  fechar.addEventListener('click', () => alternar(false));
  cortina.addEventListener('click', () => alternar(false));
  ancora.addEventListener('keydown', (e) => {
    if (!aberta) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      alternar(false);
    } else if (e.key === 'Tab') {
      const itens = [fechar, ...lista.querySelectorAll<HTMLElement>('a')];
      const i = itens.indexOf(document.activeElement as HTMLElement);
      const prox = e.shiftKey ? (i <= 0 ? itens.length - 1 : i - 1) : i === itens.length - 1 ? 0 : i + 1;
      e.preventDefault();
      itens[prox].focus({ preventScroll: true });
    }
  });
  addEventListener('scroll', () => aberta && Math.abs(scrollY - y0) > 40 && alternar(false, false), { passive: true });
  return { fechar: (devolverFoco = true) => alternar(false, devolverFoco) };
}

// ---- os brinquedos ------------------------------------------------------------------------------------

/** Deixa o brinquedo no estado de antes de começar (o `from` só vale depois de renderizado uma vez). */
function pronto(tl: Timeline): Brinquedo {
  tl.progress(1, true);
  tl.progress(0, true);
  return { tl };
}

const ENTRADA = { y: 16, duracao: 0.6, intervalo: 0.075 }; // item 4: 12 a 16 px, 500 a 700 ms, 60 a 90 ms

/**
 * A conexão nasce pelo comprimento (item 3). Sem `autoRound: false`, o GSAP arredonda o dashoffset para
 * inteiro, e como ele vai de 1 a 0 a linha apareceria de uma vez.
 */
function nascer(tl: Timeline, linha: SVGPathElement, em: number, duracao = ENTRADA.duracao) {
  tl.fromTo(linha, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: duracao, ease: freioLongo, autoRound: false }, em);
}

/**
 * A abertura do celular (quadro 2): a rolagem da pista leva a ponta do Moody até perto do Post. A câmera só
 * avisa o progresso; quem move a ponta é a abertura (abertura.ts, ponta.ts). No desktop não faz nada.
 */
function aberturaCelular(c: Contexto): Brinquedo | null {
  if (!composicaoCelular()) return null;
  const { sec, cena, palco, gsap, ScrollTrigger } = c;
  ScrollTrigger.create({
    trigger: sec,
    start: 'top top',
    end: () => `top+=${(sec.offsetHeight - palco.clientHeight) * c.inicioDaSaida} top`,
    onUpdate: (self) => cena.dispatchEvent(new CustomEvent('pista', { detail: self.progress })),
    onRefresh: (self) => cena.dispatchEvent(new CustomEvent('pista', { detail: self.progress })),
  });
  return pronto(gsap.timeline({ paused: true }));
}

/** "O que vem de fora": a arte, o plugin e a conversa chegam; a linha do chat nasce até o painel do Moody. */
function deFora(c: Contexto): Brinquedo | null {
  if (composicaoCelular()) return deForaCelular(c);
  const { gsap, cena } = c;
  const q = (s: string) => cena.querySelector<HTMLElement>(s);
  const passo = (n: string) => q(`[data-passo="${n}"]`);
  const texto = [...cena.querySelectorAll<HTMLElement>('[data-texto] > h2, [data-texto] > p')];
  const figma = passo('figma');
  const plugin = passo('plugin');
  const chat = passo('chat');
  const pedido = passo('pedido');
  const linha = cena.querySelector<SVGPathElement>('[data-linha="chat"]');
  const moodySvg = q('[data-moody-wrap] svg');
  if (!figma || !plugin || !chat || !pedido || !linha || !moodySvg) return null;
  const mensagens = [...chat.querySelectorAll<HTMLElement>('span')].filter((s) => s.style.alignSelf);

  const tl = gsap.timeline({ paused: true });
  const sobe = (els: HTMLElement[], em: number) =>
    tl.from(els, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, em);
  sobe(texto, 0);
  sobe([figma, plugin], 0.25);
  sobe([chat], 0.5);
  sobe(mensagens, 0.95);
  // a linha do chat nasce pelo comprimento (item 3)
  nascer(tl, mascarar(linha), 1.3);
  // depois de a linha chegar: o painel e o Moody entram juntos, ele já segurando a ponta
  sobe([pedido], 1.9);
  tl.from(moodySvg, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo }, 1.9);
  return pronto(tl);
}

/**
 * "O que vem de fora" no celular (telas 3 e 4): dois momentos no mesmo quadro. O texto fica parado em cima, e
 * só o canvas troca: primeiro a arte e o plugin (o Enviar pulsando), depois, ao rolar, a conversa com a
 * sua IA e o painel do Moody (o Aceitar pulsando). A troca anda com a rolagem (scrub), por opacity.
 */
function deForaCelular(c: Contexto): Brinquedo | null {
  const { gsap, cena, sec } = c;
  const q = (s: string) => cena.querySelector<HTMLElement>(s);
  const passo = (n: string) => q(`[data-passo="${n}"]`);
  const texto = [...cena.querySelectorAll<HTMLElement>('[data-texto] > h2, [data-texto] > p')];
  const m1 = q('[data-m="1"]');
  const m2 = q('[data-m="2"]');
  const figma = passo('figma');
  const plugin = passo('plugin');
  const chat = passo('chat');
  const pedido = passo('pedido');
  const linha = cena.querySelector<SVGPathElement>('[data-linha="chat"]');
  const moodySvg = q('[data-moody-wrap] svg');
  if (!m1 || !m2 || !figma || !plugin || !chat || !pedido || !linha || !moodySvg) return null;
  const mensagens = [...chat.querySelectorAll<HTMLElement>('span')].filter((s) => s.style.alignSelf);
  const y = () => ENTRADA.y * c.u();

  // 1. ao chegar, por tempo: o texto e o primeiro momento entram
  const tl = gsap.timeline({ paused: true });
  const sobe = (els: HTMLElement[], em: number) =>
    tl.from(els, { y, opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, em);
  sobe(texto, 0);
  sobe([figma, plugin], 0.25);

  // 2. ao rolar: o primeiro momento sai e o segundo entra (uma janela da pista, entre o fim do assentar e a saída)
  sec.dataset.momento = '1';
  const de = c.fimDoAssentar + 0.35 * (c.inicioDaSaida - c.fimDoAssentar);
  const ate = c.fimDoAssentar + 0.7 * (c.inicioDaSaida - c.fimDoAssentar);
  const troca = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: sec, start: () => c.ponto(de), end: () => c.ponto(ate), scrub: 0.5, invalidateOnRefresh: true },
    onUpdate: () => {
      const m = troca.progress() >= 0.5 ? '2' : '1';
      if (sec.dataset.momento === m) return;
      sec.dataset.momento = m;
      sec.dispatchEvent(new Event('momento')); // o convite ao clique passa do Enviar para o Aceitar (defora.ts)
    },
  });
  troca.to(m1, { autoAlpha: 0, duration: 0.25 }, 0);
  troca.fromTo(m2, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.2);
  troca.from(chat, { y, opacity: 0, duration: 0.25, ease: freioLongo }, 0.2);
  troca.from(mensagens, { y, opacity: 0, duration: 0.2, ease: freioLongo, stagger: 0.06 }, 0.4);
  nascer(troca, mascarar(linha), 0.6, 0.25);
  troca.from(pedido, { y, opacity: 0, duration: 0.25, ease: freioLongo }, 0.85);
  troca.from(moodySvg, { y, opacity: 0, duration: 0.25, ease: freioLongo }, 0.85);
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

/**
 * A Mídia e os três itens da lista (quadros 4a a 4c): a foto inteira; o 4:5 que o Instagram pede, tracejado,
 * e o cartão das redes; o Moody puxando o canto até o 4:5, com o Instagram ficando pronto.
 */
function midia(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const q = <T extends Element = HTMLElement>(s: string) => cena.querySelector<T>(s);
  const frame = q('[data-recorte]');
  const baixo = q('[data-recorte-sombra]'); // a sombra de baixo (79 px; no celular, 45), que cresce com o canto que sobe
  const topo = q('[data-recorte-sombra-topo]'); // a de cima (79 px; no celular, 44), que cresce com o canto que desce
  const tracejado = q('[data-tracejado]');
  const cartao = q('[data-cartao]');
  const linhaIg = q('[data-rede-ig]');
  const ajuste = q('[data-ajuste]');
  const recortado = q('[data-recortado]');
  const moody = q('[data-moody-wrap]');
  const svg = moody?.querySelector<SVGSVGElement>('svg');
  if (!frame || !baixo || !topo || !tracejado || !cartao || !linhaIg || !ajuste || !recortado || !moody || !svg) return null;
  const u = () => c.u();
  baixo.style.transformOrigin = '50% 100%';
  topo.style.transformOrigin = '50% 0%';

  // o Instagram ainda "Fora da proporção" e o botão "Ajustar formato", por cima do estado final
  linhaIg.style.position = 'relative';
  const igAntes = linhaIg.cloneNode(true) as HTMLElement;
  igAntes.removeAttribute('data-rede-ig');
  igAntes.style.cssText += '; position: absolute; inset: 0; border-top: 0; background: var(--t-surface)';
  (igAntes.children[0] as HTMLElement).style.background = 'var(--c-pending)';
  const estado = igAntes.children[3] as HTMLElement;
  estado.style.color = 'var(--c-pendingText)';
  estado.textContent = 'Fora da proporção';
  linhaIg.append(igAntes);
  ajuste.style.position = 'relative';
  const botao = document.createElement('span');
  botao.textContent = 'Ajustar formato';
  botao.style.cssText =
    'position: absolute; left: calc(var(--rw-px, 14) * var(--u)); top: calc(var(--aj-t, 10) * var(--u)); height: calc(30 * var(--u)); padding: 0 calc(12 * var(--u)); border-radius: calc(8 * var(--u)); border: calc(1 * var(--u)) solid var(--t-borderStrong); box-sizing: border-box; display: inline-flex; align-items: center; font-size: calc(var(--aj-fs, 12.5) * var(--u)); font-weight: 450';
  ajuste.append(botao);

  // a moldura começa na foto inteira (533 px, 9:16) e fecha no centro até o 4:5 (375 px): a borda de cima desce 79 e a de baixo sobe 79
  // (no celular, 299 até 210, 44 e 45)
  // (no celular a foto tem 299 px de altura e o 4:5, 210)
  const FOTO_ALTA = composicaoCelular() ? 299 : 533;
  const RECORTE = composicaoCelular() ? 210 : 375;
  const SOBE = composicaoCelular() ? 45 : 79; // o quanto o canto de baixo sobe (o Moody sobe junto)
  const K = FOTO_ALTA / RECORTE;
  const etiquetas = [...frame.children] as HTMLElement[]; // as quatro alças e o "4:5"
  const rotulo = etiquetas[etiquetas.length - 1];
  const alcas = etiquetas.slice(0, 4);
  frame.style.transformOrigin = '50% 50%';

  // o que aparece em cada item (a opacidade de cada peça)
  const pecas = [tracejado, cartao, baixo, topo, frame, svg, igAntes, botao, recortado, rotulo];
  const VISTAS = [
    [0, 0, 0, 0, 0, 0, 1, 1, 0, 0],
    [1, 1, 0, 0, 0, 0, 1, 1, 0, 0],
    [0, 1, 1, 1, 1, 1, 0, 0, 1, 1],
  ];
  let acao: Timeline | null = null;
  /** o estado pronto de um item; com `dura`, a troca é só por opacity */
  const aplicar = (i: number, dura = 0) => {
    acao?.kill();
    acao = null;
    pecas.forEach((el, k) => gsap.to(el, { opacity: VISTAS[i][k], duration: dura, ease: suave, overwrite: true }));
    gsap.set([frame, baixo, topo, ...alcas], { scaleY: 1 });
    gsap.set(cartao, { y: 0 });
    gsap.set(moody, { y: 0 });
    obterMoody(svg)?.caminhar();
  };

  const tl = gsap.timeline({ paused: true });
  const blocos = [...cena.querySelectorAll<HTMLElement>('[data-item], [data-camada-lista]')];
  tl.from(blocos, { y: () => ENTRADA.y * u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, 0);

  const mostrar = (i: number, animar: boolean) => {
    if (!animar) return aplicar(i, 0.2);
    aplicar(Math.max(0, i - 1));
    if (i === 0) return; // a foto entra junto com a seção
    const t = (acao = gsap.timeline());
    if (i === 1) {
      t.fromTo(cartao, { y: () => ENTRADA.y * u(), opacity: 0 }, { y: 0, opacity: 1, duration: ENTRADA.duracao, ease: freioLongo }, 0.15);
      t.to(tracejado, { opacity: 1, duration: 0.3, ease: estalo }, 0.5);
      return;
    }
    const T = 0.7; // quando o Moody pega o canto
    const D = 1.2; // quanto dura o puxão (158 px, no ritmo de quem lê)
    gsap.set(frame, { scaleY: K });
    gsap.set(alcas, { scaleY: 1 / K });
    gsap.set([baixo, topo], { scaleY: 0 });
    gsap.set(moody, { y: SOBE * u() });
    t.to(tracejado, { opacity: 0, duration: 0.2, ease: suave }, 0);
    t.to([frame, baixo, topo], { opacity: 1, duration: 0.3, ease: suave }, 0.1);
    t.to(svg, { opacity: 1, duration: 0.4, ease: suave }, 0.2);
    const passos = () => obterMoody(svg)?.caminhar(SOBE - Number(gsap.getProperty(moody, 'y')) / u(), SOBE, 0, -1);
    t.to(frame, { scaleY: 1, ease: geoAllDay, duration: D }, T);
    t.to(alcas, { scaleY: 1, ease: geoAllDay, duration: D }, T);
    t.to([baixo, topo], { scaleY: 1, ease: geoAllDay, duration: D }, T);
    t.to(moody, { y: 0, ease: geoAllDay, duration: D, onUpdate: passos, onComplete: () => obterMoody(svg)?.caminhar() }, T);
    // a troca de estado que precisa ser notada (Estalo): o Instagram fica pronto, o botão vira a linha
    t.to([igAntes, botao], { opacity: 0, ease: estalo, duration: 0.3 }, T + D);
    t.to([recortado, rotulo], { opacity: 1, ease: estalo, duration: 0.3 }, T + D);
  };

  return { ...pronto(tl), itens: { antes: () => aplicar(0), mostrar } };
}

const TEXTO_NO_ITEM_1 = 190; // até "frete grátis até domingo.": dentro de todos os limites
const CPS = 30; // o texto digita a ~30 caracteres por segundo (item 4)

/**
 * O Texto e os três itens da lista (quadros 5a a 5c): o texto começa a ser escrito; vai até o fim, o X e o
 * Threads passam do limite e o Moody aponta; o Texto #3 entra, os dois passam a usá-lo e o Moody fica contente.
 */
function texto(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const q = <T extends Element = HTMLElement>(s: string) => cena.querySelector<T>(s);
  const rotulo = q('label');
  const texto3 = q('[data-texto3]');
  const svg = q<SVGSVGElement>('[data-moody-wrap] svg');
  const cartao = rotulo?.parentElement;
  if (!rotulo || !cartao || !texto3 || !svg) return null;

  // o texto em duas partes: a que já foi digitada e a que falta (invisível, só para o cartão não crescer)
  const no = [...rotulo.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim().length > 100);
  const cursor = rotulo.lastElementChild as HTMLElement;
  if (!no) return null;
  const completo = no.textContent ?? '';
  const inicio = completo.indexOf('. ') + 1; // a primeira frase já aparece escrita
  const digitado = document.createElement('span');
  const resto = document.createElement('span');
  resto.style.color = 'transparent';
  no.replaceWith(digitado);
  cursor.after(resto);

  // as quatro linhas dos contadores. No Threads e no X o HTML traz o estado final ("Usa o Texto #3"); por
  // cima dele vão o contador âmbar (passou do limite) e, por cima deste, o verde (dentro do limite)
  const linhas = [...cartao.children].slice(2) as HTMLElement[];
  const LIMITES = [2200, 3000, 500, 280];
  const formato = ['2.200', '3.000', '500', '280'];
  const contadores = [linhas[0], linhas[1]].map((l) => l.children[3] as HTMLElement);
  const camadas = [2, 3].map((i) => {
    const linha = linhas[i];
    linha.style.position = 'relative';
    const nova = (bola: string, cor: string) => {
      const el = linha.cloneNode(true) as HTMLElement;
      el.style.cssText += '; position: absolute; inset: 0; border-top: 0; background: var(--t-surface)';
      (el.children[0] as HTMLElement).style.background = bola;
      (el.children[3] as HTMLElement).style.color = cor;
      return el;
    };
    const ambar = nova('var(--c-pending)', 'var(--c-pendingText)');
    const verde = nova('var(--c-published)', 'var(--t-muted)');
    linha.append(ambar, verde);
    return { ambar, verde, limite: LIMITES[i], texto: formato[i], dentro: true };
  });

  /** O texto e os contadores com `n` caracteres. Com `estalo`, a passagem do limite é animada. */
  const escrever = (n: number, comEstalo = false) => {
    const k = Math.min(completo.length, Math.max(0, Math.round(n)));
    digitado.textContent = completo.slice(0, k);
    resto.textContent = completo.slice(k);
    contadores.forEach((el, i) => (el.textContent = `${k} de ${formato[i]}`));
    for (const l of camadas) {
      for (const el of [l.ambar, l.verde]) (el.children[3] as HTMLElement).textContent = `${k} de ${l.texto}`;
      const dentro = k <= l.limite;
      if (dentro === l.dentro && comEstalo) continue;
      l.dentro = dentro;
      gsap.to(l.verde, { opacity: dentro ? 1 : 0, duration: comEstalo ? 0.3 : 0, ease: estalo, overwrite: true });
    }
  };

  const moody = () => obterMoody(svg);
  let acao: Timeline | null = null;
  /** o estado pronto de um item (-1: antes de chegar); com `dura`, a troca é só por opacity */
  const aplicar = (i: number, dura = 0) => {
    acao?.kill();
    acao = null;
    escrever(i < 0 ? inicio : i === 0 ? TEXTO_NO_ITEM_1 : completo.length);
    const como = { duration: dura, ease: suave, overwrite: true };
    gsap.to(camadas.map((l) => l.ambar), { opacity: i === 2 ? 0 : 1, ...como });
    gsap.to(texto3, { opacity: i === 2 ? 1 : 0, ...como });
    gsap.set(texto3, { y: 0 });
    gsap.to(svg, { opacity: i >= 1 ? 1 : 0, ...como });
    gsap.set(svg, { y: 0 });
    const pose = i === 2 ? 'apontandoContente' : 'apontando';
    moody()?.ficarEntre(pose, pose, 0);
  };

  const tl = gsap.timeline({ paused: true });
  const blocos = [...cena.querySelectorAll<HTMLElement>('[data-item], [data-camada-lista="cartao"]')];
  tl.from(blocos, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, 0);

  /** A digitação de `de` até `ate`, no ritmo de quem lê, a partir de `em` segundos. */
  const digitar = (t: Timeline, de: number, ate: number, em: number) => {
    const proxy = { n: de };
    t.to(proxy, { n: ate, duration: (ate - de) / CPS, ease: 'none', onUpdate: () => escrever(proxy.n, true) }, em);
  };
  const mostrar = (i: number, animar: boolean) => {
    if (!animar) return aplicar(i, 0.2);
    aplicar(i - 1);
    const t = (acao = gsap.timeline());
    if (i === 0) digitar(t, inicio, TEXTO_NO_ITEM_1, 0.6);
    else if (i === 1) {
      digitar(t, TEXTO_NO_ITEM_1, completo.length, 0.3);
      // o Moody entra quando o primeiro limite estoura (o X), já apontando
      const estoura = 0.3 + (280 - TEXTO_NO_ITEM_1) / CPS;
      t.fromTo(svg, { y: () => ENTRADA.y * c.u(), opacity: 0 }, { y: 0, opacity: 1, duration: ENTRADA.duracao, ease: freioLongo, immediateRender: false }, estoura);
    } else {
      t.fromTo(texto3, { y: () => ENTRADA.y * c.u(), opacity: 0 }, { y: 0, opacity: 1, duration: ENTRADA.duracao, ease: freioLongo }, 0.1);
      t.to(camadas.map((l) => l.ambar), { opacity: 0, duration: 0.3, ease: estalo }, 0.8);
      t.call(() => moody()?.irPara('apontandoContente'), [], 1.0);
    }
  };

  return { ...pronto(tl), itens: { antes: () => aplicar(-1), mostrar } };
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
    el.style.cssText = `position: absolute; inset: ${recuo}; display: flex; align-items: center; justify-content: center; padding: 0 calc(16 * var(--uc, var(--u))); box-sizing: border-box; text-align: center; border-radius: ${raio}; background: var(--t-surface2); color: var(--t-muted); font-size: max(12px, calc(12 * var(--uc, var(--u)))); font-variant-numeric: tabular-nums`;
    dentro.append(el);
    return el;
  };
  const noTexto = espaco(legenda, 'calc(10 * var(--uc, var(--u)))', 'calc(8 * var(--uc, var(--u)))');
  const naFoto = espaco(foto, '-1px', '0'); // o quadro da foto já arredonda os cantos
  const botao = (no: HTMLElement) => no.querySelector<HTMLElement>('[data-gerar]')!;
  // o botão ganha o rótulo num filho (ele troca de texto) e o anel em accent, que acende por opacity
  const botoes = [botao(textoIa), botao(imagemIa)].map((el) => {
    const rotulo = document.createElement('span');
    rotulo.textContent = el.textContent;
    const anel = document.createElement('span');
    anel.style.cssText = 'position: absolute; inset: calc(-1 * var(--uc, var(--u))); border-radius: inherit; border: calc(1.5 * var(--uc, var(--u))) solid var(--t-accent); opacity: 0';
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
    // antes de a linha sair, ela fica invisível: a ponta redonda deixaria um pingo na porta
    tl.fromTo(path, { opacity: 0 }, { opacity: 1, duration: 0.01 }, 0.75 + i * 0.15);
    nascer(tl, path, 0.75 + i * 0.15);
  });
  sobe([textoIa, imagemIa], 0.95);
  // o "Gerar" apertado: o anel acende (Estalo) e apaga
  [GERAR_TEXTO.clique, GERAR_IMAGEM.clique].forEach((em, i) => {
    tl.fromTo(botoes[i].anel, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: estalo, immediateRender: false }, em);
    tl.to(botoes[i].anel, { opacity: 0, duration: 0.3, ease: suave }, em + 0.6);
  });
  tl.fromTo(noTexto, { opacity: 1 }, { opacity: 0, duration: 0.3, ease: estalo, immediateRender: false }, comecaTexto);
  tl.fromTo(naFoto, { opacity: 1 }, { opacity: 0, duration: 0.3, ease: estalo, immediateRender: false }, comecaFoto);
  // a arte da foto só existe com o resultado, para nada aparecer pelos cantos do "Gerando"
  tl.from(foto.querySelectorAll('picture'), { opacity: 0, duration: 0.3, ease: estalo }, comecaFoto);
  const relogio = { t: 0 };
  tl.fromTo(relogio, { t: 0 }, { t: FIM, duration: FIM, ease: 'none', onUpdate: () => aplicar(relogio.t) }, 0);

  const b = pronto(tl);
  aplicar(0);
  b.finalizar = () => aplicar(FIM);
  return b;
}

/** A troca do estado de um node de post (NoPost.astro): o de antes sai e o de depois entra (Estalo). */
function trocarEstado(tl: Timeline, partes: Element[], em: number) {
  const de = (qual: 'antes' | 'depois') => partes.flatMap((el) => [...el.querySelectorAll<HTMLElement>(`[data-${qual}]`)]);
  tl.fromTo(de('antes'), { opacity: 1 }, { opacity: 0, ease: estalo, duration: 0.3 }, em);
  tl.fromTo(de('depois'), { opacity: 0 }, { opacity: 1, ease: estalo, duration: 0.3 }, em);
}

/** onde a mão do Moody está no desenho do Post (quadro 6): é dali que o deslocamento dele é contado */
const MAO_POST = composicaoCelular() ? { x: 349, y: 626 } : { x: 460, y: 583.2 };
/** a porta do Post no celular (tela 8): depois do encaixe o Moody anda dali até o canto de baixo, onde a mão dele fica em MAO_POST */
const PORTA_POST_CEL = { x: 180, y: 415 };

/**
 * O Post: o node entra como Rascunho; a conexão da imagem se desenha até a entrada; o Moody entra e leva a
 * ponta da conexão do Texto #1 até lá, com a linha nascendo junto com a mão. Quando encaixa, o post vira
 * Agendado e as prévias de cada rede entram.
 */
function post(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const q = (s: string) => cena.querySelector<HTMLElement>(s);
  const texto = [...cena.querySelectorAll<HTMLElement>('[data-texto] > h2, [data-texto] > p')];
  const fontes = [...cena.querySelectorAll<HTMLElement>('[data-entrada]')];
  const no = q('[data-no-post]');
  const previas = [...cena.querySelectorAll<HTMLElement>('[data-previa]')];
  const moodyWrap = q('[data-moody-wrap]');
  const moodySvg = moodyWrap?.querySelector<SVGSVGElement>('svg');
  const imagem = cena.querySelector<SVGPathElement>('path[data-linha="imagem"]');
  const conexaoTexto = cena.querySelector<SVGPathElement>('path[data-linha="texto"]');
  if (!no || !moodyWrap || !moodySvg || !imagem || !conexaoTexto || previas.length === 0) return null;

  // a ponta anda pela linha medida nas portas; a régua é uma cópia dela, fora da tela e sem pathLength
  const regua = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  let s = 0;
  // no celular, depois do encaixe o Moody anda da porta até o canto de baixo (`volta` vai de 0, na porta, a 1, no canto)
  let volta = 0;
  const levar = (ate: number) => {
    s = ate;
    regua.setAttribute('d', conexaoTexto.getAttribute('d')!);
    const comprimento = regua.getTotalLength();
    const em = (f: number) => regua.getPointAtLength(comprimento * Math.min(1, Math.max(0, f)));
    const p = em(s);
    // em unidades do desenho, para continuar certo se a tela mudar de tamanho
    const resta = 1 - volta;
    moodyWrap.style.translate = `calc(${((p.x - MAO_POST.x) * resta).toFixed(2)} * var(--u)) calc(${((p.y - MAO_POST.y) * resta).toFixed(2)} * var(--u))`;
    const antes = em(s - 0.01);
    const depois = em(s + 0.01);
    if (volta === 0) obterMoody(moodySvg)?.caminhar(s * comprimento, comprimento, depois.x - antes.x, depois.y - antes.y);
  };
  desenharConexoes('post');
  conexaoTexto.addEventListener('redesenhada', () => levar(s));
  // na mão dele, a linha é dele (sai junto com ele); encaixada na porta do Post, é do canvas
  conexaoTexto.setAttribute('data-conexao-moody', '');
  const encaixar = () => conexaoTexto.removeAttribute('data-conexao-moody');

  // as conexões de verdade nascem desenhadas da porta de saída para a frente (item 3), por stroke-dashoffset
  for (const p of [imagem, conexaoTexto]) {
    p.setAttribute('pathLength', '1');
    p.setAttribute('stroke-dasharray', '1');
  }

  const tl = gsap.timeline({ paused: true });
  const sobe = (els: HTMLElement[], em: number, intervalo = ENTRADA.intervalo) =>
    tl.from(els, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: intervalo }, em);
  sobe(texto, 0);
  sobe(fontes, 0.25);
  sobe([no], 0.7); // a porta de entrada é filha dele: só existe junto
  nascer(tl, imagem, 1.3);
  // o Moody entra, já com a mão na porta do Texto #1, e leva a ponta até a entrada do Post
  tl.from(moodySvg, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo }, 1.7);
  const SAI = 1.9;
  const VIAGEM = 1.4;
  nascer(tl, conexaoTexto, SAI, VIAGEM);
  const proxy = { s: 0 };
  tl.to(proxy, { s: 1, duration: VIAGEM, ease: freioLongo, onUpdate: () => levar(proxy.s) }, SAI);
  // encaixou: o post vira Agendado e as prévias entram
  tl.call(encaixar, [], SAI + VIAGEM);
  trocarEstado(tl, [no], SAI + VIAGEM);
  sobe(previas, SAI + VIAGEM + 0.3, 0.15);
  // só no celular (tela 8): solta a ponta e anda até o canto de baixo, com o mesmo andar do resto do site
  const dx = PORTA_POST_CEL.x - MAO_POST.x;
  const dy = PORTA_POST_CEL.y - MAO_POST.y;
  const trecho = Math.hypot(dx, dy);
  const ANDA = SAI + VIAGEM + 0.5;
  if (composicaoCelular()) {
    const m = () => obterMoody(moodySvg);
    tl.call(() => m()?.irPara('solto', { ms: 400 }), [], ANDA);
    const volto = { f: 0 };
    tl.to(
      volto,
      {
        f: 1,
        duration: 1,
        ease: geoAllDay,
        onUpdate: () => {
          volta = volto.f;
          levar(s);
          // andando de volta: a direção é do canto para a porta, invertida
          m()?.caminhar(volta * trecho, trecho, -dx, -dy);
        },
        onComplete: () => {
          m()?.caminhar();
          m()?.irPara('contente');
        },
      },
      ANDA,
    );
  }

  const b = pronto(tl);
  levar(0); // o estado de antes: o Moody com a mão na porta do Texto #1
  b.finalizar = () => {
    if (composicaoCelular()) volta = 1;
    levar(1);
    encaixar();
    if (composicaoCelular()) obterMoody(moodySvg)?.ficarEntre('contente', 'contente', 0);
  };
  return b;
}

/** O Publicado: os canais ficam verdes um a um, o post vira Publicado e o Moody comemora. */
function publicado(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const filhos = [...cena.children] as HTMLElement[];
  const titulo = filhos.find((el) => el.hasAttribute('data-texto'));
  const calendario = filhos.find((el) => el.textContent?.includes('Dezembro 2026'));
  const cartao = filhos.find((el) => el.hasAttribute('data-post-card'));
  const moodyWrap = filhos.find((el) => el.hasAttribute('data-moody-wrap'));
  if (!titulo || !calendario || !cartao || !moodyWrap) return null;
  const dia = [...calendario.querySelectorAll<HTMLElement>('span')].find((el) => el.textContent === 'Linha Kids')?.parentElement;
  const pontos = dia ? ([...dia.querySelectorAll<HTMLElement>('span span')].filter((el) => el.children.length === 0 && el.style.borderRadius) as HTMLElement[]) : [];
  const canais = [...cartao.querySelectorAll<HTMLElement>('[data-canal]')];
  const moodySvg = moodyWrap.querySelector<SVGSVGElement>('svg');
  if (!dia || pontos.length !== 3 || canais.length !== 3 || !moodySvg) return null;
  const moody = obterMoody(moodySvg);

  const tl = gsap.timeline({ paused: true });
  const sobe = (els: HTMLElement[], em: number) =>
    tl.from(els, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, em);
  sobe([...titulo.querySelectorAll<HTMLElement>('h2')], 0);
  sobe([cartao], 0.25);
  sobe([calendario], 0.5);
  sobe([dia], 1.0);
  // cada canal sai (Estalo): o ponto dele fica verde, e o ponto do card no calendário acende junto
  const T = 1.7;
  const PASSO = 0.5;
  canais.forEach((canal, i) => {
    trocarEstado(tl, [canal], T + i * PASSO);
    tl.fromTo(pontos[i], { opacity: 0.25 }, { opacity: 1, ease: estalo, duration: 0.3 }, T + i * PASSO);
  });
  // com o último, o post vira Publicado e o Moody comemora: troca de pose e um pulo pequeno (Passa e volta, 3%)
  const C = T + 2 * PASSO + 0.3;
  trocarEstado(tl, [...cartao.querySelectorAll('[data-antes]:not([data-antes="ponto"])')].map((el) => el.parentElement!), C);
  tl.call(() => moody?.irPara('comemorando'), [], C);
  tl.fromTo(moodyWrap, { y: 0 }, { y: () => -16 * c.u(), ease: passaEVolta, duration: 0.5 }, C);
  tl.to(moodyWrap, { y: 0, ease: suave, duration: 0.4 }, C + 0.5);

  const b = pronto(tl);
  b.finalizar = () => moody?.ficarEntre('comemorando', 'comemorando', 0);
  return b;
}

/** Os Números: os quatro cards entram prontos, e o selo aparece (Estalo). Nada sobe contando. */
function numeros(c: Contexto): Brinquedo | null {
  const { gsap, cena } = c;
  const [texto, ...cartoes] = [...cena.querySelectorAll<HTMLElement>(':scope > [data-texto]')];
  if (!texto || cartoes.length !== 4) return null;
  // o lugar do selo em cada card de pergunta (vazio no que ainda não dá para afirmar)
  const selos = [...cena.querySelectorAll<HTMLElement>('[data-selo]')];

  const tl = gsap.timeline({ paused: true });
  const sobe = (els: HTMLElement[], em: number) =>
    tl.from(els, { y: () => ENTRADA.y * c.u(), opacity: 0, duration: ENTRADA.duracao, ease: freioLongo, stagger: ENTRADA.intervalo }, em);
  sobe([...texto.querySelectorAll<HTMLElement>('h2, p')], 0);
  sobe(cartoes, 0.25);
  tl.fromTo(selos, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: estalo }, 1.2);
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
