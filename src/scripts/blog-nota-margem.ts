// Com as notas na margem (quem decide é o CSS, antes da primeira pintura), este script só empurra uma nota para
// baixo quando ela encostaria na de cima, e mede de novo quando o texto muda de altura ou a janela, de tamanho.
import { empurroes } from './blog-nota.ts';

const corpo = document.querySelector<HTMLElement>('.corpo');
const notas = [...(corpo?.querySelectorAll<HTMLElement>('.com-nota > .nota') ?? [])];

if (corpo && notas.length > 0) {
  const arrumar = () => {
    for (const n of notas) n.style.removeProperty('--desce');
    corpo.style.removeProperty('padding-bottom');
    if (getComputedStyle(notas[0]).position !== 'absolute') return;
    const base = corpo.getBoundingClientRect();
    const medidas = notas.map((n) => ({ topo: n.parentElement!.getBoundingClientRect().top - base.top, altura: n.offsetHeight }));
    const desce = empurroes(medidas);
    notas.forEach((n, i) => desce[i] > 0 && n.style.setProperty('--desce', `${desce[i]}px`));
    // a última nota não passa por cima do "Continue lendo"
    const sobra = Math.max(...medidas.map((m, i) => m.topo + desce[i] + m.altura)) - base.height;
    if (sobra > 0) corpo.style.paddingBottom = `${Math.ceil(sobra)}px`;
  };
  arrumar();
  new ResizeObserver(arrumar).observe(corpo);
  document.fonts?.ready.then(arrumar);
  addEventListener('resize', arrumar);
  addEventListener('load', arrumar);
}
