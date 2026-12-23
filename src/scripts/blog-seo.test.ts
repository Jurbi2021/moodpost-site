import { test } from 'node:test';
import assert from 'node:assert/strict';
import { descricaoDoTexto, montarBlogPosting, montarRss } from './blog-seo.ts';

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
