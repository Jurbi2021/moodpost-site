import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { desenhar, corDoToken, clarear, versoesDoDesenho } from './blog-desenhos.ts';
import { aparenciaDaCategoria } from './blog-marca.ts';

const tokens = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
const contrato = JSON.parse(readFileSync(new URL('../../moodpost.json', import.meta.url), 'utf8')) as { categories: { id: string }[] };
const fundo = corDoToken(tokens, 'bg');

test('toda categoria do moodpost.json tem cor nos tokens e desenho, sem marcador sobrando', () => {
  for (const { id } of contrato.categories) {
    const a = aparenciaDaCategoria(id);
    assert.ok(a.frase, `${id} sem frase`);
    const cor = corDoToken(tokens, a.cor);
    for (let versao = 0; versao < versoesDoDesenho(a.desenho); versao++) {
      for (const faixa of [false, true]) {
        const svg = desenhar(a.desenho, { versao, cor, fundo, id: 'x', faixa });
        assert.doesNotMatch(svg, /\{[a-z]+\}|var\(/, `${id} ${versao}`);
        assert.ok(svg.includes(cor) || svg.includes(clarear(cor)) || svg.includes(fundo), id);
      }
    }
  }
});

test('só Novidades tem um desenho; as outras têm dois', () => {
  for (const { id } of contrato.categories) {
    assert.equal(versoesDoDesenho(aparenciaDaCategoria(id).desenho), id === 'novidades' ? 1 : 2, id);
  }
});

test('categoria sem desenho no site usa o accent e o desenho de Ideias de post', () => {
  for (const id of ['receitas', 'constructor', '__proto__']) {
    assert.deepEqual(aparenciaDaCategoria(id), { cor: 'accent', desenho: 'ideias-de-post' });
  }
});

test('a cor clara é a da tela aprovada', () => {
  assert.equal(clarear('#A98BFF'), '#CDBCFF');
  assert.equal(clarear('#EE7FE0'), '#F5B5ED');
  assert.equal(clarear('#F7B144'), '#FAD293');
  assert.equal(clarear('#3CD3CB'), '#8EE5E1');
});

test('na faixa, a linha que entrava pela borda começa numa porta', () => {
  const o = { cor: corDoToken(tokens, 'type-image'), fundo, id: 'x' };
  assert.match(desenhar('formatos', o), /d="M-10 408/);
  const faixa = desenhar('formatos', { ...o, faixa: true });
  assert.match(faixa, /d="M18 408/);
  assert.match(faixa, /<circle cx="18" cy="408" r="11" fill="#A98BFF" stroke="#0C0C0E" stroke-width="7">/);
});
