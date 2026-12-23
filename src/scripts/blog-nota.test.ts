import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contarNotas, semNotas, empurroes } from './blog-nota.ts';
import { descricaoDoTexto } from './blog-seo.ts';

test('nota: conta o parágrafo que começa com "No Moodpost:", em negrito ou não', () => {
  const md = ['No Moodpost: a.', '**No Moodpost:** b.', '**No Moodpost**: c.', '## Título\n*No Moodpost:* d.'].join('\n\n');
  assert.equal(contarNotas(md), 4);
});

test('nota: não conta lista, citação, código, meio de frase nem outra escrita', () => {
  const md = [
    '- No Moodpost: item.',
    '> No Moodpost: citação.',
    '```\nNo Moodpost: código.\n```',
    'Aqui, No Moodpost: no meio.',
    'No Moodpost é assim.',
    'Um parágrafo\nNo Moodpost: na segunda linha.',
  ].join('\n\n');
  assert.equal(contarNotas(md), 0);
});

test('nota: não entra como começo da descrição automática', () => {
  const md = '**No Moodpost:** não é o começo.\n\nO começo é este.';
  assert.equal(semNotas(md), 'O começo é este.');
  assert.equal(descricaoDoTexto(md), 'O começo é este.');
});

test('nota: a segunda só desce quando encostaria na de cima', () => {
  assert.deepEqual(empurroes([{ topo: 0, altura: 100 }, { topo: 300, altura: 100 }]), [0, 0]);
  assert.deepEqual(empurroes([{ topo: 0, altura: 200 }, { topo: 80, altura: 100 }]), [0, 136]);
  // três seguidas no mesmo parágrafo: uma embaixo da outra
  assert.deepEqual(empurroes([{ topo: 0, altura: 50 }, { topo: 0, altura: 50 }, { topo: 0, altura: 50 }]), [0, 66, 132]);
});
