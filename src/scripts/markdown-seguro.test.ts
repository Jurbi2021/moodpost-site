import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosDoMarkdown, ehImagemLocalPermitida, ehLinkPermitido } from './markdown-seguro.ts';

test('link: só http, https, âncora e caminho do site', () => {
  for (const ok of ['https://example.com/a?b=1#c', 'http://example.com', 'HTTPS://EXAMPLE.COM', '#topo', '/blog/', '/privacidade/#x']) {
    assert.equal(ehLinkPermitido(ok), true, ok);
  }
  for (const ruim of [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'java\tscript:alert(1)',
    ' javascript:alert(1)',
    '\u0001javascript:alert(1)',
    'data:text/html,<script>',
    'vbscript:x',
    'mailto:a@b.c',
    'tel:123',
    '//evil.example/x',
    '/\\evil.example',
    'ftp://example.com',
    'pagina.html',
    './relativo/',
    '../acima/',
    '',
    'https://',
  ]) {
    assert.equal(ehLinkPermitido(ruim), false, JSON.stringify(ruim));
  }
});

test('imagem: só relativa à pasta do artigo', () => {
  for (const ok of ['./2-ab12cd34.webp', 'capa.png', './foto%20boa.png', './sub/x.png']) assert.equal(ehImagemLocalPermitida(ok), true, ok);
  for (const ruim of ['https://x.com/a.png', 'http://x.com/a.png', '//x.com/a.png', '/etc/a.png', '../x.png', './../x.png', 'a/../../x.png', 'data:image/png;base64,AAAA', 'javascript:x', '', '.\\x.png']) {
    assert.equal(ehImagemLocalPermitida(ruim), false, ruim);
  }
});

test('o aviso do Markdown acha HTML cru, links proibidos, imagens fora da pasta e sem texto alternativo', () => {
  const a = avisosDoMarkdown(
    [
      'Texto com <b>html</b> e [ruim](javascript:x) e [bom](https://example.com).',
      '![](./a.png) ![com alt](./b.png) ![remota](https://x.com/c.png) ![ref][r]',
      '[r]: javascript:y',
    ].join('\n'),
  );
  assert.equal(a.html, true);
  assert.deepEqual(a.links, ['javascript:x', 'javascript:y']);
  assert.deepEqual(a.imagensRemotas, ['https://x.com/c.png']);
  assert.deepEqual(a.imagensLocais, ['./a.png', './b.png']);
  assert.equal(a.imagensSemAlt, 1);
  assert.equal(a.imagensPorReferencia, 1);
});

test('código não conta: <tag> e URLs dentro de código são só texto', () => {
  const a = avisosDoMarkdown('Use `<script>` assim.\n\n```html\n<script>x</script>\n[a](javascript:b)\n```\n');
  assert.equal(a.html, false);
  assert.deepEqual(a.links, []);
});
