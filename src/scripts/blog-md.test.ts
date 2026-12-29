import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filtrarMarkdown, trocarImagens, imagemMarcada } from './blog-md.ts';

const site = 'https://moodpost.com.br/';
const pagina = (...srcs: string[]) => `<article><div class="corpo">${srcs.map((s) => `<img src="${s}" alt="">`).join('')}</div></article><img src="/_astro/a.ZZZ_1.webp">`;

test('md: o filtro não mexe no que a página mostra', () => {
  const md = '# T\n\nÁ 😀 **n** `<b>` e [x](#ancora).\n\n| a |\n|---|\n| 1 |\n\n- item\n  - [y](https://y.com)';
  assert.equal(filtrarMarkdown(md, site), md);
});

test('md: imagem marcada troca pelo arquivo de mesmo nome, e não pela ordem', () => {
  const md = `![b](${imagemMarcada('./b.png')}) ![a](${imagemMarcada('./a%20x.png')}) ![b](${imagemMarcada('./b.png')} "t")`;
  const out = trocarImagens(md, pagina('/_astro/a%20x.H1_q.webp', '/_astro/b.H2_q.webp'), site, 'x');
  assert.equal(out, '![b](https://moodpost.com.br/_astro/b.H2_q.webp) ![a](https://moodpost.com.br/_astro/a%20x.H1_q.webp) ![b](https://moodpost.com.br/_astro/b.H2_q.webp "t")');
});

test('md: imagem sem arquivo na página, ou com o nome em dois, para o build com o motivo', () => {
  const md = `![a](${imagemMarcada('./a.png')})`;
  assert.throws(() => trocarImagens(md, pagina('/_astro/outra.H.webp'), site, '/blog/x/index.md'), /\/blog\/x\/index\.md: a imagem \.\/a\.png não apareceu na página/);
  assert.throws(() => trocarImagens(md, pagina('/_astro/a.H1_q.webp', '/_astro/a.H2_q.webp'), site, 'x'), /duas imagens chamadas "a"/);
  // fora do texto do artigo (capa, cartões) não conta
  assert.throws(() => trocarImagens(md, pagina(), site, 'x'), /não apareceu/);
});
