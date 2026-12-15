// O nome do fim em Canvas 2D (docs/movimento.md, item 6 e a exceção do desempenho): cada letra é uma
// conexão em curvas, que o cursor (ou o dedo) puxa e que volta como uma mola. A letra mais perto mostra as
// alças e o selo do tipo, uma linha tracejada liga o cursor ao ponto mais perto e, com o mouse, a grade da
// seção acende, cede e abraça a letra. As curvas, as portas e as cores são lidas do SVG da seção (quadro 9),
// que é o que aparece sem JavaScript e com movimento reduzido.
// O laço só roda enquanto algo se mexe, e para fora da tela e com a aba escondida.
import { puxao, puxaoAlca, grade, mola, OMEGA, OMEGA_IDA, RAIO_GRADE, ABRACO } from './nome-mola.ts';
import { suave } from './curvas.ts';
import { composicaoCelular } from './modo.ts';

// No celular o nome é o mesmo desenho do desktop, a 29,74% do tamanho (o SVG é só escalado). O traço, as
// portas e as bordas vêm maiores em unidades do desenho, para ficarem com a espessura do quadro do celular
// (3 px de traço e portas de 4,5 px); a grade não reage e o selo sobe para perto das letras.
const CEL = composicaoCelular();
const K_CEL = 0.2974;
const R_PORTA = CEL ? 4.5 / 7 / K_CEL : 1;

const PASSO_GRADE = 28;
const LETRA_PERTO = CEL ? 150 : 100; // a distância até a curva em que a letra fica ativa
const PONTA_ALCANCE = 135; // a linha tracejada: de onde ela aparece
const PONTA_ENCOSTA = 14; // e onde ela some, encostada
const SELO_BASE = CEL ? 104 : 157; // a base do selo, em unidades do desenho
const FADE = 0.18; // alças e selo, em segundos

interface Ponto {
  x: number; // a casa, em unidades do desenho
  y: number;
  dx: number; // o deslocamento e a velocidade dele
  dy: number;
  vx: number;
  vy: number;
  ancora?: Ponto; // só as alças: o ponto da curva a que ela pertence
}
type Curva = [Ponto, Ponto, Ponto, Ponto];

interface Letra {
  cor: string;
  largura: number;
  caminhos: { curvas: Curva[]; fechado: boolean }[];
  pontos: Ponto[];
  portas: { ponto: Ponto; r: number; largura: number }[];
  quadrados: Ponto[]; // os pontos do meio, sem porta
  casa: [number, number][]; // a curva parada, amostrada, para saber a distância
  centro: number;
  progresso: number; // das alças, de 0 a 1
  selo: HTMLElement;
}

const ponto = (x: number, y: number, ancora?: Ponto): Ponto => ({ x, y, dx: 0, dy: 0, vx: 0, vy: 0, ancora });
const curvaEm = (a: number, b: number, c: number, d: number, t: number) =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;

/** Os caminhos do desenho só usam M, C e Z, em coordenadas absolutas. */
function lerCaminho(d: string) {
  const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  let fim = ponto(n[0], n[1]);
  const curvas: Curva[] = [];
  for (let i = 2; i + 5 < n.length; i += 6) {
    const proximo = ponto(n[i + 4], n[i + 5]);
    curvas.push([fim, ponto(n[i], n[i + 1], fim), ponto(n[i + 2], n[i + 3], proximo), proximo]);
    fim = proximo;
  }
  return { curvas, fechado: /z\s*$/i.test(d) };
}

function iniciar(svg: SVGSVGElement) {
  const cena = svg.closest<HTMLElement>('.cena')!;
  const palco = cena.parentElement!;
  const canvas = document.createElement('canvas');
  canvas.className = 'nome-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const letras: Letra[] = [...svg.querySelectorAll<SVGGElement>('g[data-tipo]')].map((g) => {
    const paths = [...g.querySelectorAll('path')];
    const caminhos = paths.map((p) => lerCaminho(p.getAttribute('d')!));
    const pontos = caminhos.flatMap((c) => [c.curvas[0][0], ...c.curvas.flatMap((q) => q.slice(1) as Ponto[])]);
    const ancoras = caminhos.flatMap((c) => [c.curvas[0][0], ...c.curvas.map((q) => q[3])]);
    const circulos = [...g.querySelectorAll('circle')];
    const portas = circulos.map((el) => {
      const x = el.cx.baseVal.value;
      const y = el.cy.baseVal.value;
      return {
        ponto: ancoras.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)),
        r: el.r.baseVal.value * R_PORTA,
        largura: parseFloat(getComputedStyle(el).strokeWidth),
      };
    });
    const temPorta = (p: Ponto) => portas.some((o) => Math.hypot(o.ponto.x - p.x, o.ponto.y - p.y) < 0.5);
    // o fim de uma curva fechada é o começo dela: um quadrado só
    const quadrados = ancoras.filter((p, i) => !temPorta(p) && ancoras.findIndex((q) => q.x === p.x && q.y === p.y) === i);
    const casa = caminhos.flatMap((c) =>
      c.curvas.flatMap(([a, b, q, d]) =>
        Array.from({ length: 17 }, (_, i): [number, number] => [
          curvaEm(a.x, b.x, q.x, d.x, i / 16),
          curvaEm(a.y, b.y, q.y, d.y, i / 16),
        ]),
      ),
    );
    const estilo = getComputedStyle(paths[0]);
    const xs = casa.map((p) => p[0]);
    const selo = document.createElement('span');
    selo.className = 'nome-selo';
    selo.setAttribute('aria-hidden', 'true');
    selo.style.setProperty('--cor', estilo.stroke);
    selo.append(document.createElement('i'), g.dataset.nome!);
    return {
      cor: estilo.stroke,
      largura: parseFloat(estilo.strokeWidth),
      caminhos,
      pontos,
      portas,
      quadrados,
      casa,
      centro: (Math.min(...xs) + Math.max(...xs)) / 2,
      progresso: 0,
      selo,
    };
  });
  if (!letras.length) return;
  const todos = letras.flatMap((l) => l.pontos);

  const estiloCena = getComputedStyle(cena);
  const variavel = (nome: string, reserva: string) => estiloCena.getPropertyValue(nome).trim() || reserva;
  const cores = {
    fundo: variavel('--t-bg', '#0c0c0e'),
    ponto: variavel('--t-dot', '#23232a'),
    aceso: variavel('--luz-cor', '#55556a'),
    texto: variavel('--t-text', '#ececf1'),
  };

  svg.after(canvas, ...letras.map((l) => l.selo));
  svg.classList.add('no-canvas');

  // ---- o tamanho: o canvas cobre a tela da seção, na escala do SVG --------------------------------
  const area = { x: 0, y: 0, l: 1, a: 1 }; // em unidades do desenho
  let u = 1; // 1 unidade do desenho, em pixels do layout
  let temGrade = false; // no leiaute estreito não há fundo de pontos
  function medir() {
    const rs = svg.getBoundingClientRect();
    const rc = cena.getBoundingClientRect();
    if (!rs.width || !cena.offsetWidth) return;
    const escala = rc.width / cena.offsetWidth; // a câmera pode estar assentando o quadro (93% a 100%)
    u = rs.width / escala / svg.viewBox.baseVal.width;
    const esquerda = (rs.left - rc.left) / escala;
    const topo = (rs.top - rc.top) / escala;
    temGrade = !CEL && getComputedStyle(cena, '::before').display !== 'none';
    if (temGrade) {
      const sx = Math.max(0, (palco.clientWidth / u - 1440) / 2) + 80;
      const sy = Math.max(0, (palco.clientHeight / u - 900) / 2) + 80;
      Object.assign(area, { x: -sx, y: -sy, l: 1440 + 2 * sx, a: 900 + 2 * sy });
    } else {
      const xs = todos.map((p) => p.x);
      const ys = todos.map((p) => p.y);
      const x = Math.min(...xs) - 40;
      const y = Math.min(...ys) - 40;
      Object.assign(area, { x, y, l: Math.max(...xs) + 40 - x, a: Math.max(...ys) + 40 - y });
    }
    canvas.style.left = `${esquerda + area.x * u}px`;
    canvas.style.top = `${topo + area.y * u}px`;
    canvas.style.width = `${area.l * u}px`;
    canvas.style.height = `${area.a * u}px`;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(area.l * u * dpr);
    canvas.height = Math.round(area.a * u * dpr);
    for (const l of letras) {
      l.selo.style.left = `${esquerda + l.centro * u}px`;
      l.selo.style.top = `${topo + SELO_BASE * u}px`;
    }
    desenhar();
  }

  // ---- o cursor e o dedo -------------------------------------------------------------------------------
  let cursor: { x: number; y: number; mouse: boolean } | null = null; // em pixels da janela
  let aqui: { x: number; y: number } | null = null; // o cursor em unidades do desenho
  let ativa: Letra | null = null;
  const luz = { x: 0, y: 0, forca: 0, acesa: false }; // a grade segue o cursor com atraso

  // ---- o desenho ---------------------------------------------------------------------------------------
  function circulo(x: number, y: number, r: number) {
    ctx!.beginPath();
    ctx!.arc(x, y, r, 0, Math.PI * 2);
  }

  function desenharGrade() {
    const abraco = ativa && ativa.progresso > 0 ? ativa : null;
    const forca = suave(luz.forca);
    if (!temGrade || (!forca && !abraco)) return;
    let curva: [number, number][] = [];
    let x0 = luz.x - RAIO_GRADE;
    let x1 = luz.x + RAIO_GRADE;
    let y0 = luz.y - RAIO_GRADE;
    let y1 = luz.y + RAIO_GRADE;
    if (abraco) {
      curva = abraco.caminhos.flatMap((c) =>
        c.curvas.flatMap(([a, b, q, d]) =>
          Array.from({ length: 17 }, (_, i): [number, number] => [
            curvaEm(a.x + a.dx, b.x + b.dx, q.x + q.dx, d.x + d.dx, i / 16),
            curvaEm(a.y + a.dy, b.y + b.dy, q.y + q.dy, d.y + d.dy, i / 16),
          ]),
        ),
      );
      const xs = curva.map((p) => p[0]);
      const ys = curva.map((p) => p[1]);
      x0 = Math.min(x0, Math.min(...xs) - ABRACO);
      x1 = Math.max(x1, Math.max(...xs) + ABRACO);
      y0 = Math.min(y0, Math.min(...ys) - ABRACO);
      y1 = Math.max(y1, Math.max(...ys) + ABRACO);
    }
    // os pontos do fundo ficam em 14 + 28k, alinhados ao quadro
    const casa = (v: number) => Math.ceil((v - 14) / PASSO_GRADE) * PASSO_GRADE + 14;
    for (let y = casa(y0); y <= y1; y += PASSO_GRADE) {
      for (let x = casa(x0); x <= x1; x += PASSO_GRADE) {
        const g = forca ? grade(x, y, luz.x, luz.y) : { peso: 0, dx: 0, dy: 0 };
        let perto = 0;
        if (abraco) {
          let d = ABRACO;
          for (const [cx, cy] of curva) d = Math.min(d, Math.hypot(cx - x, cy - y));
          perto = (1 - d / ABRACO) * suave(abraco.progresso);
        }
        if (!g.peso && !perto) continue;
        const px = x + g.dx * forca;
        const py = y + g.dy * forca;
        // apaga o ponto do fundo e redesenha no lugar para onde ele cedeu
        ctx!.fillStyle = cores.fundo;
        circulo(x, y, 2.4);
        ctx!.fill();
        ctx!.fillStyle = cores.ponto;
        circulo(px, py, 1.6);
        ctx!.fill();
        if (perto) {
          ctx!.globalAlpha = 0.35 + 0.5 * perto;
          ctx!.fillStyle = abraco!.cor;
          circulo(px, py, 1.6 + 0.9 * perto);
        } else {
          // na borda do raio a luz some aos poucos
          ctx!.globalAlpha = forca * (0.75 + 0.25 * g.peso) * Math.min(1, Math.sqrt(g.peso) * 3);
          ctx!.fillStyle = cores.aceso;
          circulo(px, py, 1.6 + 1.1 * g.peso);
        }
        ctx!.fill();
        ctx!.globalAlpha = 1;
      }
    }
  }

  /** O ponto da curva mais perto do cursor, de qualquer letra. */
  function maisPerto() {
    if (!aqui) return null;
    let melhor: { x: number; y: number; d: number; cor: string } | null = null;
    for (const l of letras) {
      for (const p of l.pontos) {
        if (p.ancora) continue;
        const d = Math.hypot(p.x + p.dx - aqui.x, p.y + p.dy - aqui.y);
        if (d < (melhor?.d ?? PONTA_ALCANCE)) melhor = { x: p.x + p.dx, y: p.y + p.dy, d, cor: l.cor };
      }
    }
    return melhor;
  }

  function desenhar() {
    const k = canvas.width / area.l;
    ctx!.setTransform(k, 0, 0, k, -area.x * k, -area.y * k);
    ctx!.clearRect(area.x, area.y, area.l, area.a);
    ctx!.lineCap = 'round';
    ctx!.lineJoin = 'round';
    desenharGrade();

    const ponta = maisPerto();
    if (ponta && ponta.d > PONTA_ENCOSTA) {
      const meio = (aqui!.x + ponta.x) / 2;
      ctx!.globalAlpha = (1 - ponta.d / PONTA_ALCANCE) * 0.74;
      ctx!.strokeStyle = ponta.cor;
      const mm = Math.max(1, 0.5 / u);
      ctx!.lineWidth = 1.6 * mm;
      ctx!.setLineDash([4 * mm, 5 * mm]);
      ctx!.beginPath();
      ctx!.moveTo(aqui!.x, aqui!.y);
      ctx!.bezierCurveTo(meio, aqui!.y, meio, ponta.y, ponta.x, ponta.y);
      ctx!.stroke();
      ctx!.setLineDash([]);
      ctx!.globalAlpha = 1;
    }

    for (const l of letras) {
      ctx!.strokeStyle = l.cor;
      ctx!.lineWidth = l.largura;
      ctx!.beginPath();
      for (const c of l.caminhos) {
        const inicio = c.curvas[0][0];
        ctx!.moveTo(inicio.x + inicio.dx, inicio.y + inicio.dy);
        for (const [, b, q, d] of c.curvas) {
          ctx!.bezierCurveTo(b.x + b.dx, b.y + b.dy, q.x + q.dx, q.y + q.dy, d.x + d.dx, d.y + d.dy);
        }
        if (c.fechado) ctx!.closePath();
      }
      ctx!.stroke();
    }

    for (const l of letras) if (l.progresso > 0) desenharAlcas(l);

    for (const l of letras) {
      for (const o of l.portas) {
        circulo(o.ponto.x + o.ponto.dx, o.ponto.y + o.ponto.dy, o.r);
        ctx!.fillStyle = cores.fundo;
        ctx!.fill();
        ctx!.strokeStyle = l.cor;
        ctx!.lineWidth = o.largura;
        ctx!.stroke();
      }
    }
  }

  function desenharAlcas(l: Letra) {
    const alfa = suave(l.progresso);
    const m = Math.max(1, 0.5 / u); // na tela pequena, as alças não somem de tão miúdas
    const quadrado = (x: number, y: number, lado: number, cor: string, opacidade: number, giro: number) => {
      ctx!.save();
      ctx!.translate(x, y);
      ctx!.rotate(giro);
      ctx!.globalAlpha = alfa;
      ctx!.fillStyle = cores.fundo;
      ctx!.fillRect(-lado / 2, -lado / 2, lado, lado);
      ctx!.globalAlpha = alfa * opacidade;
      ctx!.strokeStyle = cor;
      ctx!.lineWidth = 1.4 * m;
      ctx!.strokeRect(-lado / 2, -lado / 2, lado, lado);
      ctx!.restore();
    };
    for (const h of l.pontos) {
      const a = h.ancora;
      if (!a) continue;
      ctx!.globalAlpha = alfa * 0.3;
      ctx!.strokeStyle = cores.texto;
      ctx!.lineWidth = m;
      ctx!.beginPath();
      ctx!.moveTo(a.x + a.dx, a.y + a.dy);
      ctx!.lineTo(h.x + h.dx, h.y + h.dy);
      ctx!.stroke();
      quadrado(h.x + h.dx, h.y + h.dy, 6 * m, l.cor, 1, Math.PI / 4);
    }
    for (const p of l.quadrados) quadrado(p.x + p.dx, p.y + p.dy, 8 * m, cores.texto, 0.85, 0);
    ctx!.globalAlpha = 1;
  }

  // ---- o laço ------------------------------------------------------------------------------------------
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
    let mexendo = false;

    aqui = null;
    if (cursor) {
      const r = canvas.getBoundingClientRect();
      aqui = {
        x: area.x + ((cursor.x - r.left) / r.width) * area.l,
        y: area.y + ((cursor.y - r.top) / r.height) * area.a,
      };
    }

    // a letra mais perto
    ativa = null;
    if (aqui) {
      let menor = LETRA_PERTO;
      for (const l of letras) {
        for (const [x, y] of l.casa) {
          const d = Math.hypot(x - aqui.x, y - aqui.y);
          if (d < menor) {
            menor = d;
            ativa = l;
          }
        }
      }
    }
    for (const l of letras) {
      const alvo = l === ativa ? 1 : 0;
      l.selo.classList.toggle('ligado', alvo === 1);
      if (l.progresso !== alvo) {
        l.progresso = alvo ? Math.min(1, l.progresso + dt / FADE) : Math.max(0, l.progresso - dt / FADE);
        mexendo = true;
      }
    }
    // a grade abraça a letra ativa e, ao sair dela, a última que ainda está apagando
    ativa ??= letras.find((l) => l.progresso > 0) ?? null;

    for (const p of todos) {
      let alvoX = 0;
      let alvoY = 0;
      if (aqui) {
        const a = p.ancora;
        [alvoX, alvoY] = a ? puxaoAlca(p.x, p.y, a.x, a.y, aqui.x, aqui.y) : puxao(p.x, p.y, aqui.x, aqui.y);
      }
      const omega = alvoX || alvoY ? OMEGA_IDA : OMEGA;
      [p.dx, p.vx] = mola(p.dx, p.vx, alvoX, dt, omega);
      [p.dy, p.vy] = mola(p.dy, p.vy, alvoY, dt, omega);
      if (Math.abs(p.dx - alvoX) > 0.05 || Math.abs(p.dy - alvoY) > 0.05 || Math.abs(p.vx) > 0.5 || Math.abs(p.vy) > 0.5) mexendo = true;
      else {
        p.dx = alvoX;
        p.dy = alvoY;
        p.vx = p.vy = 0;
      }
    }

    // a grade: só com o mouse sobre a tela da seção
    const rp = palco.getBoundingClientRect();
    const acesa =
      temGrade && !!cursor?.mouse && cursor.x >= rp.left && cursor.x <= rp.right && cursor.y >= rp.top && cursor.y <= rp.bottom;
    if (acesa) {
      if (!luz.acesa && !luz.forca) {
        luz.x = aqui!.x;
        luz.y = aqui!.y;
      }
      const segue = 1 - Math.exp(-dt / 0.09);
      luz.x += (aqui!.x - luz.x) * segue;
      luz.y += (aqui!.y - luz.y) * segue;
      if (Math.hypot(aqui!.x - luz.x, aqui!.y - luz.y) > 0.3) mexendo = true;
    }
    luz.acesa = acesa;
    const alvo = acesa ? 1 : 0;
    if (luz.forca !== alvo) {
      luz.forca = acesa ? Math.min(1, luz.forca + dt / 0.2) : Math.max(0, luz.forca - dt / 0.6);
      mexendo = true;
    }

    desenhar();
    // parado (no lugar, ou puxado sem o cursor andar), o laço dorme
    if (mexendo) quadro = requestAnimationFrame(tick);
    else rodando = false;
  }

  const mover = (x: number, y: number, mouse: boolean) => {
    cursor = { x, y, mouse };
    acordar();
  };
  const soltar = () => {
    if (!cursor) return;
    cursor = null;
    acordar();
  };
  addEventListener('pointermove', (e) => e.pointerType !== 'touch' && mover(e.clientX, e.clientY, e.pointerType === 'mouse'), { passive: true });
  document.documentElement.addEventListener('pointerleave', soltar);
  addEventListener('blur', soltar);
  // o dedo: ouvintes passivos, que não travam a rolagem
  const dedo = (e: TouchEvent) => e.touches[0] && mover(e.touches[0].clientX, e.touches[0].clientY, false);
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
  const olho = new ResizeObserver(medir);
  olho.observe(cena);
  olho.observe(palco);
  medir();
}

const svg = document.querySelector<SVGSVGElement>('#fim svg.nome-fim');
if (svg && !matchMedia('(prefers-reduced-motion: reduce)').matches) iniciar(svg);
