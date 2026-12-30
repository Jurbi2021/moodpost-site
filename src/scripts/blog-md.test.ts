import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filtrarMarkdown, trocarImagens, imagemMarcada, semImagensMarcadas, semParar } from './blog-md.ts';

const site = 'https://moodpost.com.br/';
const pagina = (...srcs: string[]) => `<article><div class="corpo">${srcs.map((s) => `<img src="${s}" alt="">`).join('')}</div></article><img src="/_astro/a.ZZZ_1.webp">`;

test('md: o filtro não mexe no que a página mostra', () => {
  const md = '# T\n\nÁ 😀 **n** `<b>` e [x](#ancora).\n\n| a |\n|---|\n| 1 |\n\n- item\n  - [y](https://y.com)';
  assert.equal(filtrarMarkdown(md, site), md);
});

const arquivos = (o: Record<string, string>) => ({ artigo: 'x', arquivos: new Map(Object.entries(o)) });
const trocar = (md: string, html: string, o: Record<string, string>) => {
  const avisos: string[] = [];
  return { texto: trocarImagens(md, html, site, arquivos(o), (a) => avisos.push(a)), avisos };
};

test('md: imagem marcada troca pelo arquivo de mesmo nome, e não pela ordem', () => {
  const md = `![b](${imagemMarcada('./b.png')}) ![a](${imagemMarcada('./a%20x.png')}) ![b](${imagemMarcada('./b.png')} "t")`;
  const r = trocar(md, pagina('/_astro/a%20x.H1_q.webp', '/_astro/b.H2_q.webp'), { 'x/b.png': '2', 'x/a x.png': '1' });
  assert.equal(r.texto, '![b](https://moodpost.com.br/_astro/b.H2_q.webp) ![a](https://moodpost.com.br/_astro/a%20x.H1_q.webp) ![b](https://moodpost.com.br/_astro/b.H2_q.webp "t")');
  assert.deepEqual(r.avisos, []);
});

test('md: o nome que o Vite juntou é achado pelo conteúdo, até de outro artigo', () => {
  const md = `![a](${imagemMarcada('./2-ab.jpg')})`;
  const r = trocar(md, pagina('/_astro/capa.H1_q.webp'), { 'x/2-ab.jpg': 'igual', 'outro/capa.jpg': 'igual', 'x/capa.jpg': 'outro' });
  assert.equal(r.texto, '![a](https://moodpost.com.br/_astro/capa.H1_q.webp)');
  assert.deepEqual(r.avisos, []);
});

test('md: sem arquivo ou na dúvida, fica só a descrição e o aviso diz qual foi', () => {
  const md = `antes ![um \\[a\\]](${imagemMarcada('./a.png')} "t \\" x") depois`;
  const some = trocar(md, pagina('/_astro/outra.H.webp'), { 'x/a.png': '1' });
  assert.equal(some.texto, 'antes um \\[a\\] depois');
  assert.deepEqual(some.avisos, ['/blog/x/index.md saiu sem a imagem ./a.png: ela não foi achada na página.']);
  const duas = trocar(md, pagina('/_astro/a.H1_q.webp', '/_astro/a.H2_q.webp'), { 'x/a.png': '1' });
  assert.match(duas.avisos[0], /há dúvida entre duas imagens/);
  // o mesmo nome em duas imagens diferentes do texto: nenhuma das duas é chutada
  const nomes = trocar(`![p](${imagemMarcada('./a.png')}) ![j](${imagemMarcada('./a.jpg')})`, pagina('/_astro/a.H1_q.webp'), { 'x/a.png': '1', 'x/a.jpg': '2' });
  assert.equal(nomes.texto, 'p j');
  assert.equal(nomes.avisos.length, 2);
  // fora do texto do artigo (capa, cartões) não conta
  assert.equal(trocar(md, pagina(), { 'x/a.png': '1' }).avisos.length, 1);
});

test('md: um erro ao montar avisa e usa a reserva', () => {
  const ditos: string[] = [];
  const log = console.log;
  console.log = (t: string) => void ditos.push(t);
  try {
    assert.equal(semParar('onde', () => {
      throw new Error('quebrou');
    }, () => 'reserva'), 'reserva');
  } finally {
    console.log = log;
  }
  assert.deepEqual(ditos, ['AVISO onde: quebrou']);
  assert.equal(semImagensMarcadas(`a ![b](${imagemMarcada('./c.png')}) d`), 'a b d');
});
