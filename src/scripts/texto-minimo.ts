// O texto do celular nunca fica menor que 12 px (pedido do Jurgen, depois do teste no Samsung, 15/12/2026).
// Os tamanhos do desenho valem `N * var(--u)`, e `--u` encolhe abaixo de 390 px de largura (a 360 px, 12
// vira 11,1 px); alguns textos do desenho já são menores que 12 (11,5; 11; 10,5). Aqui, em cada elemento
// com texto cujo tamanho calculado fica abaixo de 12 px, o tamanho passa a ser 12 px. Roda no carregamento,
// quando a largura muda e quando as fontes chegam; não mexe no desktop. O texto ampliado do navegador
// (Samsung Internet) já chega nos tamanhos calculados, então não é rebaixado.
import { composicaoCelular } from './modo.ts';

const MINIMO = 12;

function aplicar() {
  const cenas = document.querySelectorAll<HTMLElement>('.cena');
  const alvos: HTMLElement[] = [];
  for (const cena of cenas) {
    for (const el of cena.querySelectorAll<HTMLElement>('*')) {
      if (el instanceof SVGElement) continue;
      // só os elementos que têm texto próprio
      if (![...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim())) continue;
      alvos.push(el);
    }
  }
  // primeiro devolve o que já foi mexido (a largura pode ter mudado), depois mede, depois escreve
  for (const el of alvos) {
    if (el.dataset.fs0 === undefined) continue;
    el.style.fontSize = el.dataset.fs0;
    delete el.dataset.fs0;
  }
  const abaixo = alvos.filter((el) => parseFloat(getComputedStyle(el).fontSize) < MINIMO - 0.01);
  for (const el of abaixo) {
    el.dataset.fs0 = el.style.fontSize;
    el.style.fontSize = `${MINIMO}px`;
  }
}

if (composicaoCelular()) {
  aplicar();
  document.fonts?.ready.then(aplicar);
  let tempo = 0;
  addEventListener('resize', () => {
    clearTimeout(tempo);
    tempo = window.setTimeout(aplicar, 150);
  });
}
