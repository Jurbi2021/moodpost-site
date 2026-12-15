import { test } from 'node:test';
import assert from 'node:assert/strict';
import { corpoDaPagina, paraHtml } from './markdown-simples.ts';
import { readFileSync } from 'node:fs';

test('a nota do rascunho fica de fora', () => {
  assert.equal(corpoDaPagina('# A\n\nnota\n\n---\n\n## B\n'), '\n## B\n');
  assert.equal(corpoDaPagina('sem divisor'), 'sem divisor');
});

test('títulos, parágrafos, listas e ênfase', () => {
  const { titulo, html } = paraHtml('## Política\n\nÚltima atualização: hoje.\n\nUm **forte** e `_ga`.\n\n### Cookies\n\n- um\n- dois\n');
  assert.equal(titulo, 'Política');
  assert.match(html, /<h1>Política<\/h1>/);
  assert.match(html, /<p class="atualizacao">Última atualização: hoje\.<\/p>/);
  assert.match(html, /<strong>forte<\/strong> e <code>_ga<\/code>/);
  assert.match(html, /<h2>Cookies<\/h2>/);
  assert.match(html, /<ul><li>um<\/li><li>dois<\/li><\/ul>/);
});

test('o HTML do .md é escapado', () => {
  assert.match(paraHtml('<script>x</script>').html, /&lt;script&gt;/);
});

test('o rascunho de verdade vira uma página com título e sem a nota', () => {
  const md = readFileSync(new URL('../../docs/privacidade.md', import.meta.url), 'utf8');
  const { titulo, html } = paraHtml(corpoDaPagina(md));
  assert.equal(titulo, 'Política de privacidade do site');
  assert.doesNotMatch(html, /Rascunho de 15/);
  assert.match(html, /href="mailto:suporte@moodpost\.com\.br"/);
  assert.match(html, /href="https:\/\/app\.moodpost\.com\.br\/privacidade"/);
});
