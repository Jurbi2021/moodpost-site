// `/blog/<endereco>/index.md`: o artigo em Markdown, para agentes de IA. O `moodpostId` não sai.
import type { APIRoute } from 'astro';
import { listarArtigos, enderecoDoArtigo, descricaoDoArtigo, type Artigo } from '../../../scripts/blog-colecao.ts';
import { montarMarkdownDoArtigo, imagemMarcada, semParar } from '../../../scripts/blog-md.ts';

export async function getStaticPaths() {
  return (await listarArtigos()).map((artigo) => ({ params: { slug: artigo.id }, props: { artigo } }));
}

export const GET: APIRoute = ({ props, site }) => {
  const { artigo } = props as { artigo: Artigo };
  const texto = semParar(
    `/blog/${artigo.id}/index.md saiu sem o texto`,
    () =>
      montarMarkdownDoArtigo({
        titulo: artigo.data.title,
        resumo: descricaoDoArtigo(artigo),
        endereco: enderecoDoArtigo(artigo),
        publicado: artigo.data.date,
        atualizado: artigo.data.updated,
        corpo: artigo.body ?? '',
        site: String(site),
        // no `astro dev` não há o fim do build para trocar a marca: fica o caminho como foi escrito
        imagem: import.meta.env.DEV ? (url) => url : imagemMarcada,
      }),
    () => `# ${artigo.data.title}\n\n- Endereço: ${enderecoDoArtigo(artigo)}\n`,
  );
  return new Response(texto, { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
};
