// Lê os artigos da coleção, do mais novo para o mais antigo. Só roda no build do Astro (usa `astro:content`).
import { getCollection, type CollectionEntry } from 'astro:content';
import contrato from './../../moodpost.json' with { type: 'json' };
import { descricaoDoTexto } from './blog-seo.ts';
import { ordemNaCategoria } from './blog-lista.ts';

export type Artigo = CollectionEntry<'blog'>;

export async function listarArtigos(): Promise<Artigo[]> {
  const todos = await getCollection('blog');
  const ids = new Map<string, string>();
  for (const a of todos) {
    const id = a.data.moodpostId;
    if (!id) continue;
    const outro = ids.get(id);
    if (outro) throw new Error(`O moodpostId "${id}" está em dois artigos: "${outro}" e "${a.id}". O artigo ficaria ambíguo.`);
    ids.set(id, a.id);
  }
  return todos.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export const enderecoDoBlog = contrato.blogUrl;
export const enderecoDoArtigo = (a: Artigo) => new URL(`${a.id}/`, contrato.blogUrl).href;
export const descricaoDoArtigo = (a: Artigo) => a.data.description ?? descricaoDoTexto(a.body ?? '');
export const nomeDaCategoria = (id: string) => contrato.categories.find((c) => c.id === id)?.name ?? id;
export const categorias = contrato.categories;

/** O que uma lista precisa para desenhar cada artigo: a versão do desenho da capa. */
export function versoesDasCapas(artigos: Artigo[]): Map<string, number> {
  return ordemNaCategoria(artigos.map((a) => ({ id: a.id, categoria: a.data.category, data: a.data.date })));
}
