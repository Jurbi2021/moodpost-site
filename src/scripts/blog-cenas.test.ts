import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cenaDaCategoria } from './blog-cenas.ts';

const tokens = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
const contrato = JSON.parse(readFileSync(new URL('../../moodpost.json', import.meta.url), 'utf8'));

test('etiquetas: "Todos" e cada categoria do contrato têm o seu desenho, sem marcador sobrando', () => {
  for (const id of ['todos', ...contrato.categories.map((c: { id: string }) => c.id)]) {
    const cena = cenaDaCategoria(id, tokens);
    assert.ok(cena, id);
    assert.ok(cena.largura >= 100 && cena.largura <= 150, id);
    assert.doesNotMatch(cena.miolo, /\{[a-z]/, id);
  }
  assert.equal(cenaDaCategoria('categoria-nova', tokens), null);
  assert.equal(cenaDaCategoria('constructor', tokens), null);
});

test('etiquetas: o último pedaço começa até 460 ms depois do primeiro', () => {
  for (const c of contrato.categories) {
    const atrasos = [...cenaDaCategoria(c.id, tokens)!.miolo.matchAll(/--d: (\d+)ms/g)].map((m) => Number(m[1]));
    assert.ok(atrasos.length > 0 && Math.max(...atrasos) - Math.min(...atrasos) <= 460, c.id);
  }
});
