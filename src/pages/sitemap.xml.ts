import type { APIRoute } from 'astro';
import { montarSitemap, PAGINAS_NO_SITEMAP, type EntradaDoSitemap } from '../scripts/sitemap.ts';
import { listarArtigos } from '../scripts/blog-colecao.ts';

export const GET: APIRoute = async ({ site }) => {
  const artigos = await listarArtigos();
  // O blog só entra no sitemap quando tem artigo (a /blog/ vazia é `noindex`).
  const blog: EntradaDoSitemap[] = artigos.length
    ? [
        { caminho: '/blog/', lastmod: artigos[0].data.updated ?? artigos[0].data.date },
        ...artigos.map((a) => ({ caminho: `/blog/${a.id}/`, lastmod: a.data.updated ?? a.data.date })),
      ]
    : [];
  return new Response(montarSitemap(String(site), [...PAGINAS_NO_SITEMAP, ...blog]), {
    headers: { 'content-type': 'application/xml; charset=utf-8' },
  });
};
