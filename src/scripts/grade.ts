// A grade que acende em volta do cursor (docs/movimento.md, item 6), em todas as seções com o fundo
// de pontos (no fim, quem faz a grade é nome.ts). Uma janela de 170 px de raio segue o cursor com atraso; a grade clara fica parada dentro
// dela (a janela e a grade andam em sentidos contrários), então só se move `transform`. A cor dos
// pontos acesos vem de `--luz-cor` da seção. Só com mouse, e sem movimento reduzido.
// Um laço de requestAnimationFrame para todas as seções, que só roda enquanto o cursor está numa.

import { composicaoCelular } from './modo.ts';

const RAIO = 170;

// no celular (a composição vertical) a grade fica parada, mesmo com mouse (docs/movimento.md, "No celular")
if (
  !composicaoCelular() &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches &&
  matchMedia('(hover: hover) and (pointer: fine)').matches
) {
  iniciar();
}

interface Palco {
  cena: HTMLElement;
  luz: HTMLElement;
  grade: HTMLElement;
  dentro: boolean;
  x: number; // posição da janela, em pixels do desenho
  y: number;
  snap: boolean;
}

function iniciar() {
  const palcos: Palco[] = [];
  for (const cena of document.querySelectorAll<HTMLElement>('.secao:not(#fim) .cena')) {
    const luz = document.createElement('div');
    luz.className = 'luz';
    luz.setAttribute('aria-hidden', 'true');
    const grade = document.createElement('div');
    grade.className = 'luz-grade';
    luz.append(grade);
    cena.prepend(luz);
    const p: Palco = { cena, luz, grade, dentro: false, x: 0, y: 0, snap: false };
    palcos.push(p);
    // no palco, e não no quadro: em tela larga os pontos acendem também nas faixas dos lados
    const palco = cena.parentElement!;
    palco.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      p.dentro = true;
      p.snap = true;
      p.luz.classList.add('ligada');
      acordar();
    });
    palco.addEventListener('pointerleave', () => {
      p.dentro = false;
      p.luz.classList.remove('ligada');
    });
  }

  let clientX = 0;
  let clientY = 0;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    clientX = e.clientX;
    clientY = e.clientY;
    acordar();
  });

  let rodando = false;
  let quadro = 0;
  let ultimo = 0;
  function acordar() {
    if (rodando || document.hidden || !palcos.some((p) => p.dentro)) return;
    rodando = true;
    ultimo = performance.now();
    quadro = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      rodando = false;
      cancelAnimationFrame(quadro);
    } else acordar();
  });

  function tick(agora: number) {
    if (!rodando) return;
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    const ativos = palcos.filter((p) => p.dentro);
    if (ativos.length === 0) {
      rodando = false;
      return;
    }
    // lê primeiro, escreve depois
    const alvos = ativos.map((p) => {
      const r = p.cena.getBoundingClientRect();
      const u = r.width / 1440;
      return { u, x: (clientX - r.left) / u, y: (clientY - r.top) / u };
    });
    const k = 1 - Math.exp(-dt / 0.09);
    ativos.forEach((p, i) => {
      const a = alvos[i];
      if (p.snap) {
        p.x = a.x;
        p.y = a.y;
        p.snap = false;
      } else {
        p.x += (a.x - p.x) * k;
        p.y += (a.y - p.y) * k;
      }
      const lx = (p.x - RAIO) * a.u;
      const ly = (p.y - RAIO) * a.u;
      p.luz.style.transform = `translate(${lx.toFixed(2)}px, ${ly.toFixed(2)}px)`;
      p.grade.style.transform = `translate(${(-lx).toFixed(2)}px, ${(-ly).toFixed(2)}px)`;
    });
    quadro = requestAnimationFrame(tick);
  }
}
