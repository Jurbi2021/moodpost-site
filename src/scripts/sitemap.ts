// O `sitemap.xml`: só as páginas que o Google deve indexar (a 404 fica de fora). Sem `lastmod` inventado: só os
// artigos do blog levam `lastmod` (a data de atualização, ou a de publicação).

export const PAGINAS_NO_SITEMAP = ['/', '/privacidade/'] as const;

export type EntradaDoSitemap = string | { caminho: string; lastmod?: Date };

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function montarSitemap(site: string, entradas: readonly EntradaDoSitemap[] = PAGINAS_NO_SITEMAP): string {
  const urls = entradas
    .map((e) => {
      const { caminho, lastmod } = typeof e === 'string' ? { caminho: e, lastmod: undefined } : e;
      const mod = lastmod ? `<lastmod>${lastmod.toISOString()}</lastmod>` : '';
      return `  <url><loc>${escapar(new URL(caminho, site).href)}</loc>${mod}</url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
