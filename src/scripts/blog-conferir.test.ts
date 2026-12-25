// A conferência dos artigos e dos redirecionamentos, em pastas temporárias.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { conferirBlog, separarFrontMatter } from './blog-conferir.ts';
import type { Contrato } from './blog-regras.ts';

const contrato: Contrato = {
  version: 1,
  articlesDir: 'blog',
  redirectsFile: 'redirects.json',
  blogUrl: 'https://moodpost.com.br/blog/',
  reserved: ['404', 'rss.xml'],
  categories: [{ id: 'novidades', name: 'Novidades' }],
};
const artigo = (extra = '') => `---\ntitle: Um artigo\ndate: 2026-12-20\ncategory: novidades\n${extra}---\nTexto.\n`;

const SEM_ARQUIVO = Symbol('sem arquivo');

function montar(artigos: Record<string, string>, redirects: unknown = {}) {
  const raiz = mkdtempSync(join(tmpdir(), 'moodpost-conferir-'));
  for (const [nome, md] of Object.entries(artigos)) {
    mkdirSync(join(raiz, 'blog', nome), { recursive: true });
    writeFileSync(join(raiz, 'blog', nome, 'index.md'), md);
  }
  if (redirects !== SEM_ARQUIVO) writeFileSync(join(raiz, 'redirects.json'), typeof redirects === 'string' ? redirects : JSON.stringify(redirects));
  return raiz;
}
const rodar = (raiz: string) => conferirBlog(raiz, contrato);

test('o front matter é separado do texto', () => {
  assert.deepEqual(separarFrontMatter('---\na: 1\n---\nTexto'), { frontMatter: 'a: 1', corpo: 'Texto' });
  assert.equal(separarFrontMatter('sem front matter'), null);
});

test('redirecionamento certo: o antigo não tem artigo, o destino existe e não há corrente', () => {
  const raiz = montar({ novo: artigo() }, { antigo: 'novo', velho: 'novo' });
  const r = rodar(raiz);
  assert.deepEqual(r.erros, []);
  rmSync(raiz, { recursive: true });
});

test('o arquivo de redirecionamentos vazio passa, e sem artigo nenhum também', () => {
  assert.deepEqual(rodar(montar({}, {})).erros, []);
});

test('erro: o destino não existe', () => {
  const r = rodar(montar({ novo: artigo() }, { antigo: 'sumiu' }));
  assert.equal(r.erros.length, 1);
  assert.match(r.erros[0], /que não existe/);
});

test('erro: o endereço antigo ainda tem artigo', () => {
  const r = rodar(montar({ novo: artigo(), antigo: artigo() }, { antigo: 'novo' }));
  assert.equal(r.erros.length, 1);
  assert.match(r.erros[0], /ainda tem artigo/);
});

test('erro: corrente', () => {
  const r = rodar(montar({ novo: artigo() }, { a: 'b', b: 'novo' }));
  assert.match(r.erros.join('\n'), /corrente/);
});

test('erro: o arquivo não existe, não é JSON ou não é um objeto', () => {
  assert.match(rodar(montar({}, SEM_ARQUIVO)).erros.join(), /não existe/);
  assert.match(rodar(montar({}, '{ quebrado')).erros.join(), /JSON válido/);
  assert.match(rodar(montar({}, '[]')).erros.join(), /objeto/);
});

test('o contrato errado é erro e para tudo', () => {
  const r = conferirBlog(montar({}), { ...contrato, redirectsFile: '' });
  assert.match(r.erros.join(), /redirectsFile/);
});

test('um artigo com campo errado não esconde os erros dos redirecionamentos', () => {
  const r = rodar(montar({ ruim: artigo('categoria-errada: 1\n') }, { antigo: 'sumiu' }));
  assert.ok(r.erros.some((e) => /campo desconhecido/.test(e)));
  assert.ok(r.erros.some((e) => /que não existe/.test(e)));
});

test('título, descrição e coverAlt longos são aviso, e não erro', () => {
  const longo = (n: number) => 'x'.repeat(n);
  const md = `---\ntitle: ${longo(250)}\ndescription: ${longo(320)}\ndate: 2026-12-20\ncategory: novidades\ncover: ./capa.png\ncoverAlt: ${longo(320)}\n---\nTexto.\n`;
  const raiz = montar({ longo: md });
  writeFileSync(join(raiz, 'blog', 'longo', 'capa.png'), 'x');
  const r = rodar(raiz);
  assert.deepEqual(r.erros, []);
  assert.equal(r.avisos.length, 3);
  assert.match(r.avisos.join('\n'), /"title" tem 250 caracteres, e o recomendado é até 200/);
  assert.match(r.avisos.join('\n'), /"description" tem 320 caracteres, e o recomendado é até 300/);
  assert.match(r.avisos.join('\n'), /"coverAlt" tem 320 caracteres, e o recomendado é até 300/);
});

test('aviso: mais de duas notas "No Moodpost" no mesmo artigo, sem erro', () => {
  const nota = '\nNo Moodpost: uma nota.\n';
  const duas = montar({ duas: artigo() + nota + nota });
  assert.deepEqual(rodar(duas).avisos, []);
  const r = rodar(montar({ tres: artigo() + nota + nota + nota }));
  assert.deepEqual(r.erros, []);
  assert.equal(r.avisos.length, 1);
  assert.match(r.avisos[0], /3 notas "No Moodpost"/);
});

test('seoTitle: até 50 caracteres passa, acima é só aviso, e vazio é erro', () => {
  const com = (v: string) => rodar(montar({ a: artigo(`seoTitle: ${v}\n`) }));
  assert.deepEqual(com('"Planejar posts"').avisos, []);
  assert.deepEqual(com(`"${'x'.repeat(50)}"`).erros, []);
  const longo = com(`"${'x'.repeat(51)}"`);
  assert.deepEqual(longo.erros, []);
  assert.equal(longo.avisos.length, 1);
  assert.match(longo.avisos[0], /"seoTitle" tem 51 caracteres, e o recomendado é até 50/);
  const vazio = com('""');
  assert.equal(vazio.erros.length, 1);
  assert.match(vazio.erros[0], /"seoTitle"/);
});

test('a nota com vírgula conta para o aviso de mais de duas', () => {
  const nota = '\nNo Moodpost, uma nota.\n';
  assert.equal(rodar(montar({ a: artigo() + nota + nota + nota })).avisos.length, 1);
});
