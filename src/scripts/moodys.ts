// Liga todos os Moodys da página ao motor (piscar e olhar). Sem movimento reduzido, nada roda:
// cada Moody fica na pose final da sua seção, como o HTML o desenhou.
import { Moody, obterMoody, registrar } from './moody.ts';
import { composicaoCelular } from './modo.ts';

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for (const svg of document.querySelectorAll<SVGSVGElement>('svg[data-moody-svg]')) registrar(svg);
}

// No celular, sem a câmera (movimento reduzido ou celular deitado), o Moody do Post já está no canto de baixo
// e contente, como depois do passeio (tela 8); o HTML guarda a pose do desktop (com a mão na porta)
if (composicaoCelular() && !document.documentElement.classList.contains('camera')) {
  const svg = document.querySelector<SVGSVGElement>('#post svg[data-moody-svg]');
  if (svg) (obterMoody(svg) ?? new Moody(svg)).ficarEntre('contente', 'contente', 0);
}
