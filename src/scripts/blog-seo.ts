// O SEO do blog: a descrição de reserva, o JSON-LD (BlogPosting) e o rss.xml. Sem biblioteca, como o sitemap.
import { semNotas } from './blog-nota.ts';

const escaparXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** O começo do texto, sem a marcação do Markdown, para quando o artigo não tem `description`. */
export function descricaoDoTexto(markdown: string, max = 155): string {
  const limpo = semNotas(markdown)
    .replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}\[[^\]]+\]:.*$/gm, ' ')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (limpo.length <= max) return limpo;
  const corte = limpo.slice(0, max + 1);
  const ultimoEspaco = corte.lastIndexOf(' ');
  return `${(ultimoEspaco > max * 0.6 ? corte.slice(0, ultimoEspaco) : corte.slice(0, max)).replace(/[\s,.;:!?-]+$/, '')}…`;
}

export interface DadosDoJsonLd {
  titulo: string;
  descricao: string;
  endereco: string;
  imagem: string;
  publicado: Date;
  atualizado?: Date;
  site: string;
  autor: { nome: string; url: string };
}

/** O JSON-LD do artigo, já como texto seguro para ir dentro de um `<script type="application/ld+json">`. */
export function montarBlogPosting(d: DadosDoJsonLd): string {
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: d.titulo,
    description: d.descricao,
    image: [d.imagem],
    datePublished: d.publicado.toISOString(),
    dateModified: (d.atualizado ?? d.publicado).toISOString(),
    mainEntityOfPage: { '@type': 'WebPage', '@id': d.endereco },
    inLanguage: 'pt-BR',
    author: { '@type': 'Person', name: d.autor.nome, url: d.autor.url },
    publisher: {
      '@type': 'Organization',
      name: 'Moodpost',
      url: d.site,
      logo: { '@type': 'ImageObject', url: new URL('/apple-touch-icon.png', d.site).href },
    },
  });
  // Um título com `</script>` não pode fechar a tag: `<`, `>` e `&` viram escapes de JSON.
  return json.replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export interface ItemDoRss {
  titulo: string;
  descricao: string;
  endereco: string;
  data: Date;
}

export function montarRss(blog: { titulo: string; descricao: string; endereco: string; feed: string }, itens: ItemDoRss[]): string {
  const ordenados = [...itens].sort((a, b) => b.data.getTime() - a.data.getTime());
  const ultimo = ordenados[0]?.data;
  const linhas = ordenados.map(
    (i) =>
      `    <item>\n      <title>${escaparXml(i.titulo)}</title>\n      <link>${escaparXml(i.endereco)}</link>\n      <guid isPermaLink="true">${escaparXml(i.endereco)}</guid>\n      <pubDate>${i.data.toUTCString()}</pubDate>\n      <description>${escaparXml(i.descricao)}</description>\n    </item>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${escaparXml(blog.titulo)}</title>\n    <link>${escaparXml(blog.endereco)}</link>\n    <description>${escaparXml(blog.descricao)}</description>\n    <language>pt-BR</language>\n${ultimo ? `    <lastBuildDate>${ultimo.toUTCString()}</lastBuildDate>\n` : ''}    <atom:link href="${escaparXml(blog.feed)}" rel="self" type="application/rss+xml" />\n${linhas.join('\n')}${linhas.length ? '\n' : ''}  </channel>\n</rss>\n`;
}
