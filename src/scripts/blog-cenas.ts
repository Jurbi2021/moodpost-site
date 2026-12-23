// O desenho da etiqueta de uma categoria, com as cores dos tokens. Categoria sem desenho não ganha nenhum: a
// etiqueta só acende a borda (docs/blog-visual.md, "As categorias").
import { CENAS } from './blog-cenas-arte.ts';
import { corDoToken, clarear } from './blog-desenhos.ts';

export function cenaDaCategoria(id: string, tokens: string): { largura: number; miolo: string } | null {
  if (!Object.hasOwn(CENAS, id)) return null;
  const { largura, miolo } = CENAS[id];
  const cor = (_: string, claro: string | undefined, nome: string) => (claro ? clarear(corDoToken(tokens, nome)) : corDoToken(tokens, nome));
  // o último pedaço começa até 460 ms depois do primeiro (docs/movimento.md), mesmo onde o desenho passa disso
  const atraso = (_: string, ms: string) => `--d: ${Math.min(Number(ms), 460)}ms`;
  return { largura, miolo: miolo.replace(/\{(claro:)?([a-z0-9-]+)\}/g, cor).replace(/--d: (\d+)ms/g, atraso) };
}
