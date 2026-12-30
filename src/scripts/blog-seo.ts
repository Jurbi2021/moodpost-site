// O SEO do blog: a descrição de reserva, o JSON-LD (BlogPosting) e o rss.xml. Sem biblioteca, como o sitemap.
import { semNotas } from './blog-nota.ts';
import { SITE } from './blog-marca.ts';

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

/** O `llms.txt` (llmstxt.org): `# nome`, `> resumo` e uma seção com um link por artigo. */
export function montarLlmsTxt(site: { nome: string; resumo: string; blog: string }, itens: { titulo: string; descricao: string; endereco: string }[]): string {
  const emUmaLinha = (t: string) => t.replace(/\s+/g, ' ').trim().replace(/</g, '\\<');
  const linhas = itens.map((i) => `- [${emUmaLinha(i.titulo).replace(/[[\]]/g, '\\$&')}](${i.endereco}): ${emUmaLinha(i.descricao)}`);
  return `# ${site.nome}\n\n> ${site.resumo}\n${linhas.length ? `\n## Blog ${site.blog}\n\n${linhas.join('\n')}\n` : ''}`;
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
    // o mesmo @id da Organization da página inicial, com o nome e o logo que os rich results pedem
    publisher: organizacao(d.site),
  });
  return paraScript(json);
}

/** Um texto JSON dentro de `<script type="application/ld+json">`: `<`, `>` e `&` viram escapes de JSON, e um `</script>` não fecha a tag. */
const paraScript = (json: string) =>
  json.replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

/** A Organization do Moodpost. Sem `sameAs` no `publisher` do artigo, onde só o nome, o endereço e o logo importam. */
function organizacao(site: string, perfis?: readonly string[]) {
  return {
    '@type': 'Organization',
    '@id': new URL('/#organization', site).href,
    name: SITE.nome,
    url: new URL('/', site).href,
    logo: { '@type': 'ImageObject', url: new URL(SITE.logo, site).href },
    ...(perfis ? { sameAs: [...perfis] } : {}),
  };
}

/**
 * O JSON-LD da página inicial do site: o `WebSite` (o nome que o Google mostra) e a `Organization`, num grafo só.
 * Os `@id` são os que o `publisher` dos artigos repete.
 */
export function montarJsonLdDoSite(site: string, perfis: readonly string[]): string {
  return paraScript(
    JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': new URL('/#website', site).href,
          url: new URL('/', site).href,
          name: SITE.nome,
          inLanguage: 'pt-BR',
          publisher: { '@id': new URL('/#organization', site).href },
        },
        organizacao(site, perfis),
      ],
    }),
  );
}

export interface ItemDoRss {
  titulo: string;
  descricao: string;
  endereco: string;
  data: Date;
  atualizado?: Date;
}

export function montarRss(blog: { titulo: string; descricao: string; endereco: string; feed: string; hub?: string }, itens: ItemDoRss[]): string {
  const ordenados = [...itens].sort((a, b) => b.data.getTime() - a.data.getTime());
  // a novidade mais recente, publicação ou atualização: é o que um leitor do feed (e o hub) olha para saber se mudou
  const tempos = itens.map((i) => (i.atualizado ?? i.data).getTime()).concat(itens.map((i) => i.data.getTime()));
  const ultimo = tempos.length ? new Date(Math.max(...tempos)) : undefined;
  const linhas = ordenados.map(
    (i) =>
      `    <item>\n      <title>${escaparXml(i.titulo)}</title>\n      <link>${escaparXml(i.endereco)}</link>\n      <guid isPermaLink="true">${escaparXml(i.endereco)}</guid>\n      <pubDate>${i.data.toUTCString()}</pubDate>\n${i.atualizado ? `      <atom:updated>${i.atualizado.toISOString()}</atom:updated>\n` : ''}      <description>${escaparXml(i.descricao)}</description>\n    </item>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${escaparXml(blog.titulo)}</title>\n    <link>${escaparXml(blog.endereco)}</link>\n    <description>${escaparXml(blog.descricao)}</description>\n    <language>pt-BR</language>\n${ultimo ? `    <lastBuildDate>${ultimo.toUTCString()}</lastBuildDate>\n` : ''}    <atom:link href="${escaparXml(blog.feed)}" rel="self" type="application/rss+xml" />\n${blog.hub ? `    <atom:link rel="hub" href="${escaparXml(blog.hub)}" />\n` : ''}${linhas.join('\n')}${linhas.length ? '\n' : ''}  </channel>\n</rss>\n`;
}
