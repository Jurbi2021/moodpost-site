import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { esticar, imagensDeCompartilhamento, jpgDeCompartilhamento, versaoDaImagem } from './blog-compartilhar.ts';
import { corDoToken } from './blog-desenhos.ts';
import { aparenciaDaCategoria } from './blog-marca.ts';

const tokens = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
const contrato = JSON.parse(readFileSync(new URL('../../moodpost.json', import.meta.url), 'utf8')) as { categories: { id: string }[] };

async function ponto(jpg: Buffer, x: number, y: number) {
  const { data, info } = await sharp(jpg).raw().toBuffer({ resolveWithObject: true });
  const i = (y * info.width + x) * info.channels;
  return [data[i], data[i + 1], data[i + 2]];
}
const perto = (real: number[], hex: string) => real.every((c, i) => Math.abs(c - parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)) <= 6);

test('imagens: uma por categoria do contrato e por versão, inclusive de categoria sem desenho', () => {
  const nomes = imagensDeCompartilhamento([...contrato.categories, { id: 'receitas' }]).map((i) => i.nome);
  assert.equal(nomes.length, 13);
  assert.ok(nomes.includes('blog-novidades-0') && !nomes.includes('blog-novidades-1'));
  assert.ok(nomes.includes('blog-receitas-1'));
  assert.equal(versaoDaImagem('formatos', 3), 1);
  assert.equal(versaoDaImagem('novidades', 3), 0);
});

test('imagens: JPG de 1200 × 630 com a cor do token, também na categoria nova', async () => {
  for (const id of [...contrato.categories.map((c) => c.id), 'receitas']) {
    const jpg = await jpgDeCompartilhamento(id, 0, tokens);
    const meta = await sharp(jpg).metadata();
    assert.deepEqual([meta.format, meta.width, meta.height], ['jpeg', 1200, 630], id);
    assert.ok(perto(await ponto(jpg, 6, 6), corDoToken(tokens, aparenciaDaCategoria(id).cor)), id);
    assert.ok(perto(await ponto(jpg, 1193, 6), corDoToken(tokens, aparenciaDaCategoria(id).cor)), id);
  }
});

test('imagens: a linha que entrava pela borda chega à borda da imagem mais larga', async () => {
  assert.equal(esticar('<path d="M-10 178 C40 178 60 138 192 138"/>'), '<path d="M-160 178 L-10 178 C40 178 60 138 192 138"/>');
  // a onda que atravessa o desenho é esticada; o que não encosta na borda fica como está
  assert.match(esticar('<path d="M-20 210 C160 200 260 216 380 174 S560 184 680 160"/>'), /^<path transform="[^"]*scale\(1\.45 1\)[^"]*" d="M-20 210/);
  assert.equal(esticar('<path d="M320 210 C420 210 420 216 460 216"/>'), '<path d="M320 210 C420 210 420 216 460 216"/>');
  // em "gestao-de-perfis" a linha entra na altura 178 do desenho: 234 px na imagem, já na borda esquerda
  const jpg = await jpgDeCompartilhamento('gestao-de-perfis', 0, tokens);
  assert.ok(perto(await ponto(jpg, 4, 234), corDoToken(tokens, 'bg')));
});
