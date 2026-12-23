import type { APIRoute } from 'astro';
import { listarArtigos, enderecoDoArtigo, enderecoDoBlog, descricaoDoArtigo } from '../../scripts/blog-colecao.ts';
import { montarRss } from '../../scripts/blog-seo.ts';
import { BLOG } from '../../scripts/blog-marca.ts';

export const GET: APIRoute = async () => {
  const artigos = await listarArtigos();
  const xml = montarRss(
    {
      titulo: BLOG.nomeDoRss,
      descricao: BLOG.descricao,
      endereco: enderecoDoBlog,
      feed: new URL('rss.xml', enderecoDoBlog).href,
    },
    artigos.map((a) => ({ titulo: a.data.title, descricao: descricaoDoArtigo(a), endereco: enderecoDoArtigo(a), data: a.data.date })),
  );
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
};
