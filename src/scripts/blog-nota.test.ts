import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contarNotas, semNotas, empurroes, hastNota, maiusculaNoComeco } from './blog-nota.ts';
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

test('nota: a vírgula vale como os dois pontos, com ou sem negrito e itálico, e conta e some da descrição', () => {
  const md = ['No Moodpost, a.', '**No Moodpost,** b.', '**No Moodpost**, c.', '*No Moodpost,* d.', '_No Moodpost_, e.'].join('\n\n');
  assert.equal(contarNotas(md), 5);
  assert.equal(semNotas(`${md}\n\nO começo é este.`), 'O começo é este.');
  assert.equal(descricaoDoTexto('No Moodpost, o planejamento fica junto.\n\nO começo é este.'), 'O começo é este.');
});

test('nota: "No Moodpost você" sem pontuação continua parágrafo comum', () => {
  assert.equal(contarNotas('No Moodpost você agenda.\n\n**No Moodpost** você agenda.'), 0);
});

// ---- o plugin de HAST, com uma árvore pequena ----
type No = { type: string; value?: string; tagName?: string; properties?: Record<string, unknown>; children?: No[] };
const t = (value: string): No => ({ type: 'text', value });
const e = (tagName: string, children: No[]): No => ({ type: 'element', tagName, properties: {}, children });
const todoTexto = (n: No): string => (n.type === 'text' ? n.value! : (n.children ?? []).map(todoTexto).join(''));

function rodar(paragrafos: No[]) {
  const raiz = { children: paragrafos as unknown[] };
  const lista = () => raiz.children as No[];
  hastNota.after(raiz, {
    textContent: (n) => todoTexto(n as No),
    removeNode: (n) => void raiz.children.splice(lista().indexOf(n as No), 1),
    replaceNode: (n, novo) => void lista().splice(lista().indexOf(n as No), 1, novo as No),
    wrapNode: (n, pai) => {
      (pai as No).children = [...((n as No) ? [n as No] : []), ...((pai as No).children ?? [])];
      lista().splice(lista().indexOf(n as No), 1, pai as No);
    },
  });
  return raiz.children as No[];
}
/** o HTML-ish do texto da nota (`nota-texto`) na árvore */
function textoDaNota(no: No): No {
  const achar = (n: No): No | undefined =>
    (n.properties?.className as string[] | undefined)?.includes('nota-texto') ? n : (n.children ?? []).map(achar).find(Boolean);
  return achar(no)!;
}
const marcar = (n: No): string =>
  n.type === 'text' ? n.value! : `<${n.tagName}>${(n.children ?? []).map(marcar).join('')}</${n.tagName}>`;

test('nota: com vírgula, o começo sai e a primeira letra vira maiúscula, com acento', () => {
  const [, nota] = rodar([e('p', [t('Antes.')]), e('p', [t('No Moodpost, é o jeito de planejar.')])]).flatMap((n) => (n.tagName === 'div' ? n.children! : [n]));
  assert.equal(nota.tagName, 'aside');
  assert.equal(todoTexto(textoDaNota(nota)), 'É o jeito de planejar.');
});

test('nota: com dois pontos, a maiúscula também vale', () => {
  const [, nota] = rodar([e('p', [t('Antes.')]), e('p', [t('No Moodpost: o planejamento.')])]).flatMap((n) => (n.tagName === 'div' ? n.children! : [n]));
  assert.equal(todoTexto(textoDaNota(nota)), 'O planejamento.');
});

test('nota: o começo em negrito, a maiúscula dentro de negrito, itálico e link, e o resto fica', () => {
  const nota = (filhos: No[]) => rodar([e('p', [t('Antes.')]), e('p', filhos)]).flatMap((n) => (n.tagName === 'div' ? n.children! : [n])).find((n) => n.tagName === 'aside')!;
  assert.equal(marcar(textoDaNota(nota([e('strong', [t('No Moodpost,')]), t(' o '), e('a', [t('canvas')]), t(' guarda.')]))), '<p>O <a>canvas</a> guarda.</p>');
  for (const [filhos, esperado] of [
    [[t('No Moodpost, '), e('strong', [t('é rápido')]), t(' e fácil.')], '<p><strong>É rápido</strong> e fácil.</p>'],
    [[t('No Moodpost, '), e('em', [t('á vista')]), t('.')], '<p><em>Á vista</em>.</p>'],
    [[t('No Moodpost, '), e('a', [t('ótimo')]), t(' mesmo.')], '<p><a>Ótimo</a> mesmo.</p>'],
  ] as [No[], string][]) {
    assert.equal(marcar(textoDaNota(nota(filhos))), esperado);
  }
});

test('nota: a maiúscula só vale quando o texto começa por uma letra, e nunca dentro de código', () => {
  assert.equal(marcar(e('p', maiusculaNoComeco([t('3 passos.')]))), '<p>3 passos.</p>');
  assert.equal(marcar(e('p', maiusculaNoComeco([t('"aspas" antes.')]))), '<p>"aspas" antes.</p>');
  assert.equal(marcar(e('p', maiusculaNoComeco([e('code', [t('npm run')]), t(' roda.')]))), '<p><code>npm run</code> roda.</p>');
  assert.equal(marcar(e('p', maiusculaNoComeco([e('strong', [e('code', [t('abc')])]), t(' x.')]))), '<p><strong><code>abc</code></strong> x.</p>');
  assert.equal(marcar(e('p', maiusculaNoComeco([t('ñandu e ça.')]))), '<p>Ñandu e ça.</p>');
  assert.equal(marcar(e('p', maiusculaNoComeco([t('já maiúscula? É.')]))), '<p>Já maiúscula? É.</p>');
});

test('nota: "No Moodpost você" fica como parágrafo comum no plugin', () => {
  const saida = rodar([e('p', [t('Antes.')]), e('p', [t('No Moodpost você agenda.')])]);
  assert.deepEqual(saida.map((n) => n.tagName), ['p', 'p']);
});

test('nota: o negrito dentro da nota continua dentro dela, e a citação não vira nota', () => {
  const saida = rodar([e('p', [t('Antes.')]), e('p', [t('No Moodpost, o '), e('strong', [t('Mix')]), t(' junta.')]), e('blockquote', [e('p', [t('No Moodpost, citação.')])])]);
  const nota = saida.flatMap((n) => (n.tagName === 'div' ? n.children! : [n])).find((n) => n.tagName === 'aside')!;
  assert.equal(marcar(textoDaNota(nota)), '<p>O <strong>Mix</strong> junta.</p>');
  assert.ok(saida.some((n) => n.tagName === 'blockquote'));
  assert.equal(saida.filter((n) => n.tagName === 'aside').length, 0);
});
