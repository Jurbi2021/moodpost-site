import { test } from 'node:test';
import assert from 'node:assert/strict';
import { descricaoDoTexto, montarBlogPosting, montarJsonLdDoSite, montarRss } from './blog-seo.ts';
import { BLOG, tituloNoBlog } from './blog-marca.ts';

test('a descrição de reserva é o começo do texto, limpo da marcação', () => {
  const d = descricaoDoTexto('# Título\n\nO **Moodpost** é um [agendador](https://x.com) de posts. ![img](./a.png)\n\n- item\n\n```js\ncodigo()\n```\n');
  assert.equal(d, 'Título O Moodpost é um agendador de posts. item');
  const longa = descricaoDoTexto('palavra '.repeat(80));
  assert.ok(longa.length <= 156, String(longa.length));
  assert.match(longa, /palavra…$/);
  assert.equal(descricaoDoTexto(''), '');
  assert.doesNotMatch(descricaoDoTexto('<script>alert(1)</script> texto'), /</);
});

test('o JSON-LD leva as duas datas e não deixa um título fechar o <script>', () => {
  const texto = montarBlogPosting({
    titulo: 'Um </script><script>alert(1)</script> & "título"',
    descricao: 'd',
    endereco: 'https://moodpost.com.br/blog/a/',
    imagem: 'https://moodpost.com.br/og.png',
    publicado: new Date('2026-12-20T15:00:00Z'),
    atualizado: new Date('2026-12-21T15:00:00Z'),
    site: 'https://moodpost.com.br/',
    autor: { nome: 'Jürgen', url: 'https://www.linkedin.com/in/jurgen-bergallo/' },
  });
  assert.doesNotMatch(texto, /[<>&]/);
  const j = JSON.parse(texto);
  assert.equal(j['@type'], 'BlogPosting');
  assert.deepEqual(j.author, { '@type': 'Person', name: 'Jürgen', url: 'https://www.linkedin.com/in/jurgen-bergallo/' });
  assert.equal(j.publisher.name, 'Moodpost');
  assert.equal(j.publisher['@id'], 'https://moodpost.com.br/#organization');
  assert.equal(j.publisher.logo.url, 'https://moodpost.com.br/apple-touch-icon.png');
  assert.equal(j.headline, 'Um </script><script>alert(1)</script> & "título"');
  assert.equal(j.datePublished, '2026-12-20T15:00:00.000Z');
  assert.equal(j.dateModified, '2026-12-21T15:00:00.000Z');
  assert.equal(j.mainEntityOfPage['@id'], 'https://moodpost.com.br/blog/a/');
});

test('sem atualização, dateModified é a data de publicação', () => {
  const j = JSON.parse(
    montarBlogPosting({ titulo: 't', descricao: 'd', endereco: 'https://x.com/a/', imagem: 'https://x.com/i.png', publicado: new Date('2026-01-01T00:00:00Z'), site: 'https://x.com/', autor: { nome: 'A', url: 'https://x.com/a' } }),
  );
  assert.equal(j.dateModified, j.datePublished);
});

test('o RSS escapa o XML, ordena do mais novo e funciona sem artigos', () => {
  const blog = { titulo: 'Blog & cia', descricao: 'd', endereco: 'https://x.com/blog/', feed: 'https://x.com/blog/rss.xml' };
  const xml = montarRss(blog, [
    { titulo: 'Velho <b>', descricao: 'a "b"', endereco: 'https://x.com/blog/velho/', data: new Date('2026-01-01T12:00:00Z') },
    { titulo: 'Novo', descricao: 'c', endereco: 'https://x.com/blog/novo/', data: new Date('2026-02-01T12:00:00Z') },
  ]);
  assert.match(xml, /<title>Blog &amp; cia<\/title>/);
  assert.match(xml, /Velho &lt;b&gt;/);
  assert.ok(xml.indexOf('Novo') < xml.indexOf('Velho'));
  assert.match(xml, /<pubDate>Sun, 01 Feb 2026 12:00:00 GMT<\/pubDate>/);
  assert.match(xml, /<atom:link href="https:\/\/x.com\/blog\/rss.xml"/);
  const vazio = montarRss(blog, []);
  assert.doesNotMatch(vazio, /<item>|lastBuildDate/);
  assert.match(vazio, /<\/channel>\s*<\/rss>/);
});

test('um artigo antigo atualizado muda o lastBuildDate e não muda de lugar; sem updated, o item sai como antes', () => {
  const blog = { titulo: 't', descricao: 'd', endereco: 'https://x.com/blog/', feed: 'https://x.com/blog/rss.xml' };
  const velho = { titulo: 'Velho', descricao: 'a', endereco: 'https://x.com/blog/velho/', data: new Date('2026-01-01T12:00:00Z') };
  const novo = { titulo: 'Novo', descricao: 'b', endereco: 'https://x.com/blog/novo/', data: new Date('2026-02-01T12:00:00Z') };
  const antes = montarRss(blog, [velho, novo]);
  assert.match(antes, /<lastBuildDate>Sun, 01 Feb 2026 12:00:00 GMT<\/lastBuildDate>/);
  assert.doesNotMatch(antes, /atom:updated/);

  const depois = montarRss(blog, [{ ...velho, atualizado: new Date('2026-03-05T09:47:17-03:00') }, novo]);
  assert.match(depois, /<lastBuildDate>Thu, 05 Mar 2026 12:47:17 GMT<\/lastBuildDate>/);
  assert.match(depois, /<pubDate>Thu, 01 Jan 2026 12:00:00 GMT<\/pubDate>\n      <atom:updated>2026-03-05T12:47:17\.000Z<\/atom:updated>/);
  assert.equal(depois.match(/atom:updated>/g)?.length, 2, 'só o item atualizado');
  // a ordem, o guid e o pubDate não mudam: tirando a linha nova e o lastBuildDate, o feed é o mesmo
  const semNovidade = (x: string) => x.replace(/ *<atom:updated>.*\n/, '').replace(/<lastBuildDate>.*<\/lastBuildDate>/, '');
  assert.equal(semNovidade(depois), semNovidade(antes));
});

test('o fim do título dos artigos e das categorias é o nome do blog', () => {
  assert.equal(tituloNoBlog('Cinco formatos de post'), 'Cinco formatos de post | Entre nós');
  assert.ok(!tituloNoBlog('x').includes('Moodpost'));
});

test('o JSON-LD da página inicial tem o WebSite e a Organization, com os mesmos @id do publisher do artigo', () => {
  const perfis = BLOG.redes.map((r) => r.url);
  const texto = montarJsonLdDoSite('https://moodpost.com.br/', perfis);
  assert.doesNotMatch(texto, /[<>&]/);
  const j = JSON.parse(texto);
  assert.equal(j['@context'], 'https://schema.org');
  const [site, org] = j['@graph'];
  assert.equal(site['@type'], 'WebSite');
  assert.equal(site['@id'], 'https://moodpost.com.br/#website');
  assert.equal(site.name, 'Moodpost');
  assert.equal(site.url, 'https://moodpost.com.br/');
  assert.deepEqual(site.publisher, { '@id': 'https://moodpost.com.br/#organization' });
  assert.equal(org['@type'], 'Organization');
  assert.equal(org['@id'], 'https://moodpost.com.br/#organization');
  assert.equal(org.name, 'Moodpost');
  assert.equal(org.url, 'https://moodpost.com.br/');
  assert.equal(org.logo.url, 'https://moodpost.com.br/apple-touch-icon.png');
  assert.deepEqual(org.sameAs, perfis);
  assert.equal(perfis.length, 3);
  const artigo = JSON.parse(
    montarBlogPosting({ titulo: 't', descricao: 'd', endereco: 'https://moodpost.com.br/blog/a/', imagem: 'https://moodpost.com.br/i.png', publicado: new Date('2026-01-01T00:00:00Z'), site: 'https://moodpost.com.br/', autor: { nome: 'A', url: 'https://x.com/a' } }),
  );
  assert.equal(artigo.publisher['@id'], org['@id']);
  assert.equal(artigo.publisher.name, org.name);
  assert.deepEqual(artigo.publisher.logo, org.logo);
});
