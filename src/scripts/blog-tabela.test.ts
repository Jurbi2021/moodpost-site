import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markdownToHtml } from 'satteri';
import { hastTabela } from './blog-tabela.ts';

const html = (md: string) => markdownToHtml(md, { hastPlugins: [hastTabela] }).html as string;
const semPlugin = (md: string) => markdownToHtml(md).html as string;
const TABELA = '| a | b | c |\n|:--|:-:|--:|\n| 1 | 2 | 3 |\n';
const vezes = (texto: string, parte: string) => texto.split(parte).length - 1;

test('tabela: cada uma ganha a caixa uma vez só', () => {
  const uma = html(TABELA);
  assert.equal(vezes(uma, 'class="tabela"'), 1);
  assert.match(uma, /<div class="tabela" role="region" aria-label="Tabela" tabindex="0">\s*<table>/);
  assert.match(uma, /<\/table>\s*<\/div>/);
  const duas = html(`${TABELA}\nUm texto.\n\n${TABELA}\n> ${TABELA.trim().replace(/\n/g, '\n> ')}`);
  assert.equal(vezes(duas, 'class="tabela"'), 3);
  assert.equal(vezes(duas, '<table>'), 3);
});

test('tabela: o alinhamento das colunas continua no cabeçalho e nas células', () => {
  const h = html(TABELA);
  for (const lado of ['left', 'center', 'right']) assert.equal(vezes(h, `text-align: ${lado}`), 2, lado);
});

test('tabela: um artigo sem tabela sai igual ao de hoje', () => {
  const md = '## Título\n\nTexto com **negrito** e [link](/blog/).\n\n- item\n\n> citação\n\n```\n| a | b |\n```\n';
  assert.equal(html(md), semPlugin(md));
});
