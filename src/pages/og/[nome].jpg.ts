// `/og/blog-<categoria>-<versao>.jpg`: a imagem de compartilhamento de quem não tem capa, gerada em todo build.
import type { APIRoute } from 'astro';
import tokens from '../../styles/tokens.css?raw';
import { categorias } from '../../scripts/blog-colecao.ts';
import { imagensDeCompartilhamento, jpgDeCompartilhamento } from '../../scripts/blog-compartilhar.ts';

export function getStaticPaths() {
  return imagensDeCompartilhamento(categorias).map(({ nome, categoria, versao }) => ({ params: { nome }, props: { categoria, versao } }));
}

export const GET: APIRoute = async ({ props }) => {
  const jpg = await jpgDeCompartilhamento(props.categoria as string, props.versao as number, tokens);
  return new Response(new Uint8Array(jpg), { headers: { 'content-type': 'image/jpeg' } });
};
