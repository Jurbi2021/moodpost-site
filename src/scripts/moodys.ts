// Liga todos os Moodys da página ao motor (piscar e olhar). Sem movimento reduzido, nada roda:
// cada Moody fica na pose final da sua seção, como o HTML o desenhou.
import { registrar } from './moody.ts';

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for (const svg of document.querySelectorAll<SVGSVGElement>('svg[data-moody-svg]')) registrar(svg);
}
