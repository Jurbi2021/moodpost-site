// A conexão da abertura no navegador: ela sai sempre da porta do Imagem #1, medida na tela, e o Moody
// entrega a ponta para a pessoa ligar ao Post (docs/movimento.md, item 5). As contas da curva estão em
// conexao.ts, e os estados, em estado-ponta.ts.
//
// Enquanto não está encaixada, a linha e o botão são do Moody (`data-conexao-moody`) e saem com ele nas
// passagens (camera.ts). Encaixada, vira uma conexão de verdade e sai com o resto do quadro.

import { caminhoConexao, type Ponto } from './conexao.ts';
import { proximo, type EstadoPonta, type Evento } from './estado-ponta.ts';
import { freioLongo, geoAllDay } from './curvas.ts';
import { mola } from './nome-mola.ts';
import { Moody, obterMoody } from './moody.ts';
import { composicaoCelular, desenhoAtual } from './modo.ts';

const ENCAIXE = 40; // a distância da porta do Post em que a ponta encaixa, em pixels da tela
const IDA_MS = 600; // pelo teclado, a ponta indo até o Post
const DESCE = 110; // depois do encaixe, os dois passos do Moody para baixo, em pixels do desenho
const DESCE_MS = 900;
/** No celular o Post está logo abaixo da linha: ele sai para a direita e um pouco para cima, para fora da curva. */
const SAI_CELULAR: Ponto = { x: 110, y: -44 };
/** No celular, a ponta percorre este caminho enquanto a pessoa rola, da mão do Moody até perto do Post. */
const GUIA_CELULAR: Ponto = { x: -148, y: 80 };
/** Daqui em diante da pista o contorno do post acende e o anel pulsa na porta. */
const PERTO_DA_PORTA = 0.7;

export function criarPonta(cena: HTMLElement, reduzido: boolean) {
  const q = <T extends Element>(s: string) => cena.querySelector<T>(s)!;
  const palco = cena.parentElement!;
  // o quadro do celular (390 de largura) tem a sua própria curva; sem hover, a ponta anda com a rolagem
  const celular = composicaoCelular();
  const DES = desenhoAtual();
  const linha = q<SVGPathElement>(celular ? 'path.linha-cel' : 'path.linha-largo');
  const grupo = linha.parentElement!;
  const extra = q<HTMLElement>('[data-linha-extra]');
  const porta = q<HTMLElement>('[data-porta-saida]');
  const post = q<HTMLElement>('[data-post]');
  const portaPost = q<HTMLElement>('[data-post] .porta-acesa');
  const wrapMoody = q<HTMLElement>('[data-moody-wrap]');
  const svgMoody = q<SVGSVGElement>('[data-moody-wrap] svg');
  /** onde a mão do Moody segura a ponta (o fim da linha do desenho) */
  const fim = linha.getPointAtLength(linha.getTotalLength());
  const mao: Ponto = { x: fim.x, y: fim.y }; // um SVGPoint não se copia com `...`
  extra.style.display = 'none'; // a curva calculada já tem o trecho reto

  // o botão da ponta: só existe com JavaScript
  const caixa = document.createElement('div');
  caixa.className = 'ponta-caixa';
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'ponta';
  botao.hidden = true;
  if (celular) botao.tabIndex = -1; // no celular quem liga é o anel na porta do Post
  botao.setAttribute('data-conexao-moody', '');
  botao.setAttribute('aria-label', 'Ligar a imagem ao post');
  botao.innerHTML = '<span class="ponta-anel" aria-hidden="true"></span><span class="ponta-miolo" aria-hidden="true"></span>';
  const aviso = document.createElement('span');
  aviso.className = 'so-leitor';
  aviso.setAttribute('role', 'status');
  caixa.append(botao, aviso);
  q('[data-texto]').after(caixa);

  // o anel na porta do Post (celular): pulsa quando a linha chega perto, e tocar nele liga a imagem ao post
  let anel: HTMLButtonElement | null = null;
  if (celular) {
    anel = document.createElement('button');
    anel.type = 'button';
    anel.className = 'ponta anel-porta';
    anel.hidden = true;
    anel.setAttribute('aria-label', 'Ligar a imagem ao post');
    anel.innerHTML = '<span class="ponta-anel" aria-hidden="true"></span><span class="ponta-miolo" aria-hidden="true"></span>';
    caixa.append(anel);
  }

  let estado: EstadoPonta = 'esperando';
  let ponta: Ponto = { ...mao }; // onde a ponta está, em pixels do desenho
  /** no celular, quanto a ponta já andou da mão do Moody para perto do Post, em pixels do desenho */
  let guia: Ponto = { x: 0, y: 0 };
  let desenhado = '';

  // o Moody: com movimento reduzido ele não está no motor, e só troca o desenho
  const moody = () => (reduzido ? null : obterMoody(svgMoody));

  /** Mede a porta do node, a do Post e a escala. Nada, se a ilustração não está na tela. */
  function medir() {
    const r = cena.getBoundingClientRect();
    const p = porta.getBoundingClientRect();
    if (!r.width || !p.width) return null;
    const u = r.width / DES.w;
    const a = portaPost.getBoundingClientRect();
    const pt = (x: number, y: number) => ({ x: (x - r.left) / u, y: (y - r.top) / u });
    return {
      de: pt(p.left + p.width / 2, p.top + p.height / 2),
      post: pt(a.left + a.width / 2, a.top + a.height / 2),
      centroPost: { x: a.left + a.width / 2, y: a.top + a.height / 2 },
      sobra: Math.max(0, (palco.clientWidth - cena.clientWidth) / 2 / u),
      pt,
      u,
    };
  }

  function desenhar() {
    // no mergulho o node cresce, e a linha (que já está saindo) fica onde estava
    if (cena.classList.contains('mergulhando')) return;
    const m = medir();
    if (!m) return;
    if (estado === 'esperando') ponta = { x: mao.x + guia.x, y: mao.y + guia.y };
    if (estado === 'encaixada') ponta = m.post;
    const d = caminhoConexao(m.de, ponta, m.sobra);
    if (d !== desenhado) linha.setAttribute('d', (desenhado = d));
    // o botão vai com a ponta (encaixada, o foco de quem usa o teclado fica na porta do Post)
    botao.style.left = `calc(${ponta.x.toFixed(2)} * var(--u))`;
    botao.style.top = `calc(${ponta.y.toFixed(2)} * var(--u))`;
    if (anel) {
      // o anel fica no centro da porta do Post, medida na tela
      anel.style.left = `calc(${m.post.x.toFixed(2)} * var(--u))`;
      anel.style.top = `calc(${m.post.y.toFixed(2)} * var(--u))`;
    }
  }

  function mudar(evento: Evento) {
    const antes = estado;
    estado = proximo(estado, evento);
    if (estado === antes) return;
    botao.dataset.estado = estado;
    post.classList.remove('alvo');
    const m = moody();
    if (estado === 'segurando' || estado === 'ligando') m?.irPara('solto', { ms: 400 });
    if (estado === 'esperando') {
      m?.irPara('puxando', { ms: 400 });
      if (m) m.alvo = null;
    }
    if (estado === 'encaixada') encaixar();
    if (anel) anel.hidden = estado !== 'esperando' || !post.classList.contains('perto');
  }

  function encaixar() {
    // agora é uma conexão de verdade, e não é mais do Moody
    grupo.removeAttribute('data-conexao-moody');
    botao.removeAttribute('data-conexao-moody');
    botao.setAttribute('aria-disabled', 'true');
    botao.setAttribute('aria-label', 'Imagem ligada ao post');
    if (anel) anel.hidden = true;
    aviso.textContent = 'Imagem ligada ao post.';
    post.classList.add('ligado');
    sairDaLinha();
    // quem usou o teclado continua com o foco no botão; ele sai da ordem do Tab quando o foco sair
    const tirar = () => (botao.tabIndex = -1);
    if (document.activeElement === botao) botao.addEventListener('blur', tirar, { once: true });
    else tirar();
  }

  /** A linha passa onde ele está: ele dá dois passos para baixo e fica contente ali (item 5). */
  function sairDaLinha() {
    // no desktop ele dá dois passos para baixo; no celular, para a direita (o Post está logo abaixo)
    const saida: Ponto = celular ? SAI_CELULAR : { x: 0, y: DESCE };
    const dist = Math.hypot(saida.x, saida.y);
    const descer = (f: number) =>
      (wrapMoody.style.transform = `translate(calc(${(guia.x + saida.x * f).toFixed(2)} * var(--u)), calc(${(guia.y + saida.y * f).toFixed(2)} * var(--u)))`);
    const m = moody();
    if (!m) {
      // movimento reduzido: já aparece lá, contente, sem andar
      descer(1);
      new Moody(svgMoody).ficarEntre('contente', 'contente', 0);
      return;
    }
    m.alvo = null;
    const t0 = performance.now();
    const passo = (agora: number) => {
      const f = Math.min(1, Math.max(0, agora - t0) / DESCE_MS);
      const g = geoAllDay(f);
      descer(g);
      m.caminhar(dist * g, dist, saida.x, saida.y);
      if (f < 1) requestAnimationFrame(passo);
      else m.irPara('contente');
    };
    requestAnimationFrame(passo);
  }

  // ---- a volta (mola) e a ida pelo teclado ---------------------------------------------------------
  let quadro = 0;
  function animar() {
    cancelAnimationFrame(quadro);
    const vel = { x: 0, y: 0 };
    const de = { ...ponta };
    const t0 = performance.now();
    let antes = t0;
    const passo = (agora: number) => {
      const dt = Math.min(0.05, Math.max(0, agora - antes) / 1000);
      antes = agora;
      if (estado === 'voltando') {
        const [x, vx] = mola(ponta.x - mao.x, vel.x, 0, dt);
        const [y, vy] = mola(ponta.y - mao.y, vel.y, 0, dt);
        ponta = { x: mao.x + x, y: mao.y + y };
        vel.x = vx;
        vel.y = vy;
        if (Math.hypot(x, y) < 0.5) mudar('chegou');
      } else if (estado === 'ligando') {
        const alvo = medir()?.post ?? de;
        const f = freioLongo(Math.min(1, (agora - t0) / IDA_MS));
        ponta = { x: de.x + (alvo.x - de.x) * f, y: de.y + (alvo.y - de.y) * f };
        if (agora - t0 >= IDA_MS) mudar('chegou');
      } else return;
      olharPara(ponta);
      desenhar();
      if (estado === 'voltando' || estado === 'ligando') quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  }

  /** O Moody olha para a ponta enquanto ela não está na mão dele. */
  function olharPara(p: Ponto) {
    const m = moody();
    if (!m || estado === 'esperando' || estado === 'encaixada') return;
    const r = cena.getBoundingClientRect();
    const u = r.width / DES.w;
    m.alvo = { x: r.left + p.x * u, y: r.top + p.y * u };
  }

  // ---- o mouse e o dedo -----------------------------------------------------------------------------
  let dedo: number | null = null;
  let naPorta = false;
  let arrastou = false;
  let inicio = { x: 0, y: 0, rolagem: 0 };

  botao.addEventListener('pointerdown', (e) => {
    if (celular || estado === 'encaixada' || dedo !== null || e.button !== 0) return;
    dedo = e.pointerId;
    botao.setPointerCapture(e.pointerId);
    naPorta = false;
    arrastou = false;
    inicio = { x: e.clientX, y: e.clientY, rolagem: scrollY };
    cancelAnimationFrame(quadro);
    if (!reduzido) mudar('pegar');
  });

  botao.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dedo) return;
    if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 5) arrastou = true;
    const m = medir();
    if (!m) return;
    naPorta = arrastou && Math.hypot(e.clientX - m.centroPost.x, e.clientY - m.centroPost.y) <= ENCAIXE;
    post.classList.toggle('alvo', naPorta);
    if (reduzido) return; // a linha não estica
    ponta = naPorta ? m.post : m.pt(e.clientX, e.clientY);
    olharPara(ponta);
    desenhar();
  });

  function soltar(vale: boolean) {
    if (dedo === null) return;
    const id = dedo;
    dedo = null;
    if (botao.hasPointerCapture(id)) botao.releasePointerCapture(id);
    post.classList.remove('alvo');
    if (reduzido) {
      if (vale && naPorta) {
        estado = proximo(estado, 'pegar');
        mudar('soltar-na-porta');
      }
    } else if (vale && naPorta) mudar('soltar-na-porta');
    else {
      mudar('soltar-fora');
      animar();
    }
    desenhar();
  }
  botao.addEventListener('pointerup', (e) => e.pointerId === dedo && soltar(true));
  botao.addEventListener('pointercancel', (e) => e.pointerId === dedo && soltar(false));
  botao.addEventListener('lostpointercapture', (e) => e.pointerId === dedo && soltar(false));
  addEventListener('scroll', () => dedo !== null && Math.abs(scrollY - inicio.rolagem) > 8 && soltar(false), { passive: true });

  // ---- o teclado (e, com movimento reduzido, também o clique) ---------------------------------------
  botao.addEventListener('click', (e) => {
    if (estado === 'encaixada') return;
    const teclado = e.detail === 0;
    if (reduzido) {
      if (arrastou && !teclado) return;
      estado = proximo(estado, 'ligar');
      mudar('chegou');
      desenhar();
    } else if (teclado) {
      mudar('ligar');
      animar();
    }
  });

  /** Liga a imagem ao post (o anel do celular): a ponta vai sozinha até a porta, ou já chega, se o movimento é reduzido. */
  function ligar() {
    if (estado !== 'esperando') return;
    if (reduzido) {
      estado = proximo(estado, 'ligar');
      mudar('chegou');
      desenhar();
    } else {
      mudar('ligar');
      animar();
    }
  }
  anel?.addEventListener('click', ligar);

  /**
   * O progresso da pista (0 a 1), no celular: a rolagem leva a ponta, e o Moody junto, até perto do Post.
   * Perto da porta o contorno acende e o anel pulsa. Só vale enquanto a ponta está na mão do Moody.
   */
  function progresso(f: number) {
    if (!celular || estado !== 'esperando') return;
    const k = freioLongo(Math.min(1, Math.max(0, f)));
    guia = { x: GUIA_CELULAR.x * k, y: GUIA_CELULAR.y * k };
    wrapMoody.style.transform = `translate(calc(${guia.x.toFixed(2)} * var(--u)), calc(${guia.y.toFixed(2)} * var(--u)))`;
    const perto = f >= PERTO_DA_PORTA;
    post.classList.toggle('perto', perto);
    if (anel) anel.hidden = !perto;
    desenhar();
  }

  // o anel para de pulsar fora da tela
  new IntersectionObserver(([e]) => {
    botao.classList.toggle('fora', !e.isIntersecting);
    anel?.classList.toggle('fora', !e.isIntersecting);
  }).observe(cena);
  const observador = new ResizeObserver(desenhar);
  observador.observe(cena);
  observador.observe(palco);
  desenhar();

  return {
    desenhar,
    mao,
    linha,
    /** a entrada acabou: a ponta aparece na mão dele */
    mostrar() {
      botao.hidden = celular;
      desenhar();
    },
    progresso,
  };
}
