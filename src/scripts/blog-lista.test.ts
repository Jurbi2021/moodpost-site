import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tempoDeLeitura, ordemNaCategoria, categoriasDaFileira, continueLendo } from './blog-lista.ts';

const palavras = (n: number) => Array.from({ length: n }, () => 'palavra').join(' ');

test('o tempo de leitura arredonda a 200 palavras por minuto, com o mínimo de 1', () => {
  assert.equal(tempoDeLeitura(''), 1);
  assert.equal(tempoDeLeitura(palavras(60)), 1);
  assert.equal(tempoDeLeitura(palavras(299)), 1);
  assert.equal(tempoDeLeitura(palavras(300)), 2);
  assert.equal(tempoDeLeitura(palavras(1000)), 5);
});

test('o tempo de leitura não conta código, texto alternativo, endereço nem marcadores', () => {
  const base = palavras(290);
  const extra = `\n\n\`\`\`\n${palavras(500)}\n\`\`\`\n\n![${palavras(500)}](./a.webp) \`${palavras(500)}\`\n\n` +
    `[dois três](https://exemplo.com/${'a/'.repeat(50)}) <https://exemplo.com/um> https://exemplo.com/dois\n\n${'1. \n'.repeat(3)}${'- \n'.repeat(20)}`;
  assert.equal(tempoDeLeitura(base + extra), 1);
  // o texto do link conta
  assert.equal(tempoDeLeitura(`${base} [${palavras(10)}](https://exemplo.com)`), 2);
});

test('a versão da capa alterna dentro da categoria, do mais antigo para o mais novo', () => {
  const a = (id: string, categoria: string, dia: number) => ({ id, categoria, data: new Date(Date.UTC(2026, 11, dia)) });
  const ordem = ordemNaCategoria([a('c', 'formatos', 3), a('a', 'formatos', 1), a('x', 'novidades', 2), a('b', 'formatos', 2)]);
  assert.deepEqual([...ordem].sort(), [['a', 0], ['b', 1], ['c', 2], ['x', 0]]);
});

test('a fileira de categorias pede duas com artigo, na ordem do contrato', () => {
  const contrato = [{ id: 'tendencias' }, { id: 'formatos' }, { id: 'novidades' }];
  assert.deepEqual(categoriasDaFileira(contrato, []), []);
  assert.deepEqual(categoriasDaFileira(contrato, ['formatos', 'formatos']), []);
  assert.deepEqual(categoriasDaFileira(contrato, ['novidades', 'tendencias']).map((c) => c.id), ['tendencias', 'novidades']);
});

test('continue lendo: três, primeiro da mesma categoria, depois os mais novos, sem o atual', () => {
  const a = (id: string, categoria: string, dia: number) => ({ id, categoria, data: new Date(Date.UTC(2026, 11, dia)) });
  const todos = [a('atual', 'formatos', 10), a('velho-formato', 'formatos', 1), a('novo', 'novidades', 20), a('meio', 'tendencias', 15), a('antigo', 'ferramentas', 2)];
  assert.deepEqual(continueLendo(todos[0], todos).map((x) => x.id), ['velho-formato', 'novo', 'meio']);
  assert.deepEqual(continueLendo(todos[0], [todos[0]]), []);
});
