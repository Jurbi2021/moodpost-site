// As contas das listas do blog, sem Astro, para rodar nos testes: o tempo de leitura, qual versão do desenho cada
// artigo usa e quais categorias aparecem na fileira.

/** Minutos de leitura, a 200 palavras por minuto, com o mínimo de 1. Não conta código, texto alternativo nem endereço. */
export function tempoDeLeitura(markdown: string): number {
  const texto = markdown
    .replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, ' ')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/!\[[^\]]*\](\([^)]*\)|\[[^\]]*\])/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}\[[^\]]+\]:.*$/gm, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, ' ')
    .replace(/https?:\/\/[^\s>)]+/g, ' ')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, ' ');
  const palavras = texto.split(/\s+/).filter((p) => /[\p{L}\p{N}]/u.test(p)).length;
  return Math.max(1, Math.round(palavras / 200));
}

/**
 * A ordem de cada artigo dentro da categoria dele, pela data de publicação (0 é o mais antigo). O desenho da capa
 * alterna por ela, e assim um artigo novo não muda a capa dos anteriores.
 */
export function ordemNaCategoria(artigos: { id: string; categoria: string; data: Date }[]): Map<string, number> {
  const contagem = new Map<string, number>();
  const ordem = new Map<string, number>();
  for (const a of [...artigos].sort((x, y) => x.data.getTime() - y.data.getTime() || x.id.localeCompare(y.id))) {
    const n = contagem.get(a.categoria) ?? 0;
    ordem.set(a.id, n);
    contagem.set(a.categoria, n + 1);
  }
  return ordem;
}

/** A fileira só aparece quando duas categorias têm artigo, e mostra só as que têm, na ordem do contrato. */
export function categoriasDaFileira<T extends { id: string }>(doContrato: T[], comArtigo: string[]): T[] {
  const usadas = doContrato.filter((c) => comArtigo.includes(c.id));
  return usadas.length >= 2 ? usadas : [];
}

/** "Continue lendo": até três artigos, primeiro os da mesma categoria, depois os mais novos, sem o atual. */
export function continueLendo<T extends { id: string; categoria: string; data: Date }>(atual: T, todos: T[], quantos = 3): T[] {
  const outros = todos.filter((a) => a.id !== atual.id).sort((x, y) => y.data.getTime() - x.data.getTime() || x.id.localeCompare(y.id));
  return [...outros.filter((a) => a.categoria === atual.categoria), ...outros.filter((a) => a.categoria !== atual.categoria)].slice(0, quantos);
}
