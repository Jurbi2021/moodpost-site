// O `sitemap.xml`: só as páginas que o Google deve indexar (a 404 fica de fora). Sem `lastmod` inventado.

export const PAGINAS_NO_SITEMAP = ['/', '/privacidade/'] as const;

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function montarSitemap(site: string, caminhos: readonly string[] = PAGINAS_NO_SITEMAP): string {
  const urls = caminhos.map((c) => `  <url><loc>${escapar(new URL(c, site).href)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
