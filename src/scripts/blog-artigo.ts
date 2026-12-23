// Os dois movimentos da página do artigo (docs/movimento.md, "O blog", itens 3 e 5). Sem este script, o índice e
// as notas ficam à vista, parados: ele só esconde o começo de uma nota que vai mesmo animar.
import { linhaDeLeitura, estadoDoIndice, quantoLido } from './blog-leitura.ts';

const corpo = document.querySelector<HTMLElement>('.corpo');
const itens = [...document.querySelectorAll<HTMLElement>('.indice li')];
const progresso = document.querySelector<HTMLElement>('.progresso');

// ---- o índice avança com a leitura, sem atraso ----
if (corpo && itens.length > 0) {
  const titulos = itens.map((li) => document.getElementById(decodeURIComponent(li.querySelector('a')!.hash.slice(1))));
  let pedido = false;
  const atualizar = () => {
    pedido = false;
    const fim = corpo.getBoundingClientRect().bottom + scrollY;
    const topos = titulos.map((t) => (t ? t.getBoundingClientRect().top + scrollY : Infinity));
    const { atual, cheios } = estadoDoIndice(topos, linhaDeLeitura(scrollY, innerHeight, fim));
    itens.forEach((li, i) => {
      li.classList.toggle('lido', i <= atual);
      li.classList.toggle('atual', i === atual);
      li.style.setProperty('--cheio', String(cheios[i] ?? 0));
    });
    progresso?.style.setProperty('--lido', String(quantoLido(scrollY, innerHeight, fim)));
  };
  const pedir = () => {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(atualizar);
  };
  progresso?.classList.add('ligado');
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  new ResizeObserver(pedir).observe(corpo);
  atualizar();
}

// ---- a nota chega ligada, uma vez só ----
if (matchMedia('(prefers-reduced-motion: no-preference)').matches && 'IntersectionObserver' in window) {
  const olho = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        e.target.classList.replace('espera', 'chega');
        olho.unobserve(e.target);
      }
    },
    { threshold: 0.4 },
  );
  // só as que ainda não apareceram na tela
  for (const nota of document.querySelectorAll('.corpo .nota')) {
    if (nota.getBoundingClientRect().top <= innerHeight) continue;
    nota.classList.add('espera');
    olho.observe(nota);
  }
}
