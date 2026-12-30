// `/llms.txt`, pelo formato de llmstxt.org: o nome do site, o resumo que a página inicial já diz e os artigos do
// blog, com o link para o `.md` de cada um. Sem artigo, a seção do blog não aparece.
import type { APIRoute } from 'astro';
import { listarArtigos, enderecoDoArtigo, descricaoDoArtigo } from '../scripts/blog-colecao.ts';
import { montarLlmsTxt } from '../scripts/blog-seo.ts';
import { semParar } from '../scripts/blog-md.ts';
import { BLOG, SITE } from '../scripts/blog-marca.ts';

export const GET: APIRoute = async () => {
  const artigos = await listarArtigos();
  const site = { nome: SITE.nome, resumo: SITE.descricao, blog: BLOG.nome };
  // o artigo que der erro fica fora da lista, e os outros continuam
  const itens = artigos.flatMap((a) =>
    semParar(
      `/llms.txt saiu sem o artigo ${a.id}`,
      () => [{ titulo: a.data.title, descricao: descricaoDoArtigo(a), endereco: `${enderecoDoArtigo(a)}index.md` }],
      () => [],
    ),
  );
  const texto = semParar('/llms.txt saiu sem os artigos', () => montarLlmsTxt(site, itens), () => montarLlmsTxt(site, []));
  return new Response(texto, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
