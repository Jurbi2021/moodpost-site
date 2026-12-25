import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { z } from 'astro/zod';
import { camposLongosDemais, formatarAtualizacao, criarEsquema, errosDoContrato, erroDeEndereco, formatarData, LIMITES_DE_TAMANHO, normalizarData, type Contrato } from './blog-regras.ts';

const contrato: Contrato = {
  version: 1,
  articlesDir: 'src/content/blog',
  redirectsFile: 'src/data/blog-redirects.json',
  blogUrl: 'https://moodpost.com.br/blog/',
  reserved: ['rss.xml', 'page', 'index'],
  categories: [{ id: 'novidades', name: 'Novidades' }],
};
const esquema = criarEsquema(z, contrato, z.string());
const base = { title: 'Um título', date: '2026-12-20', category: 'novidades' };

test('o contrato certo não tem erro, e o errado diz qual', () => {
  assert.deepEqual(errosDoContrato(contrato), []);
  assert.match(errosDoContrato({ ...contrato, version: 2 }).join(), /version/);
  assert.match(errosDoContrato({ ...contrato, blogUrl: 'http://x.com/blog' }).join(), /blogUrl/);
  assert.match(errosDoContrato({ ...contrato, categories: [] }).join(), /categories/);
  assert.match(errosDoContrato({ ...contrato, categories: [{ id: 'A b', name: 'x' }] }).join(), /categoria/);
  assert.match(errosDoContrato({ ...contrato, categories: [{ id: 'a', name: 'A' }, { id: 'a', name: 'B' }] }).join(), /repetida/);
  assert.match(errosDoContrato({ ...contrato, articlesDir: '../fora' }).join(), /articlesDir/);
  assert.match(errosDoContrato(null).join(), /objeto/);
  assert.match(errosDoContrato({ ...contrato, redirectsFile: undefined }).join(), /redirectsFile/);
  assert.match(errosDoContrato({ ...contrato, redirectsFile: '/abs/r.json' }).join(), /redirectsFile/);
  assert.match(errosDoContrato({ ...contrato, redirectsFile: '../r.json' }).join(), /redirectsFile/);
  assert.match(errosDoContrato({ ...contrato, redirectsFile: 'r.txt' }).join(), /redirectsFile/);
});

test('o endereço é o nome da pasta: minúsculas, números e hífen, fora dos reservados', () => {
  for (const ok of ['a', 'meu-primeiro-artigo', '2026-balanco', 'v2']) assert.equal(erroDeEndereco(ok, contrato), null, ok);
  for (const ruim of ['Maiuscula', 'com espaço', 'acentuação', 'sub/pasta', '-comeca', 'termina-', 'dois--hifens', 'ponto.final', '']) {
    assert.notEqual(erroDeEndereco(ruim, contrato), null, ruim);
  }
  assert.match(erroDeEndereco('rss.xml', contrato) ?? '', /reservado|inválido/);
  assert.match(erroDeEndereco('page', contrato) ?? '', /reservado/);
  assert.match(erroDeEndereco('a'.repeat(101), contrato) ?? '', /100/);
});

test('a data: só o dia vale como meio-dia em São Paulo; com hora, o fuso é obrigatório', () => {
  assert.equal((normalizarData('2026-12-20') as Date).toISOString(), '2026-12-20T15:00:00.000Z');
  assert.equal((normalizarData(new Date('2026-12-20T00:00:00Z')) as Date).toISOString(), '2026-12-20T15:00:00.000Z');
  assert.equal((normalizarData('2026-12-20T14:30:00-03:00') as Date).toISOString(), '2026-12-20T17:30:00.000Z');
  assert.equal((normalizarData('2026-12-20T14:30:00Z') as Date).toISOString(), '2026-12-20T14:30:00.000Z');
  assert.equal(normalizarData('2026-12-20T14:30:00'), '2026-12-20T14:30:00', 'sem fuso é ambíguo');
  assert.equal(normalizarData('2026-02-31'), '2026-02-31', 'dia que não existe');
  assert.equal(normalizarData('ontem'), 'ontem');
  assert.equal(normalizarData(5), 5);
});

test('a data aparece no dia certo (no fuso de São Paulo)', () => {
  assert.equal(formatarData(normalizarData('2026-12-01') as Date), '1 de dezembro de 2026');
  assert.equal(formatarData(new Date('2026-12-21T02:30:00Z')), '20 de dezembro de 2026');
});

test('o esquema aceita o artigo mínimo e o completo', () => {
  assert.equal(esquema.safeParse(base).success, true);
  const cheio = esquema.safeParse({
    ...base,
    description: 'd',
    updated: '2026-12-21T10:00:00-03:00',
    cover: './capa.png',
    coverAlt: 'Uma capa',
    moodpostId: 'abc',
  });
  assert.equal(cheio.success, true);
});

test('só cover sem coverAlt passa; só coverAlt sem cover é erro', () => {
  assert.equal(esquema.safeParse({ ...base, cover: './capa.png' }).success, true);
  const r = esquema.safeParse({ ...base, coverAlt: 'x' });
  assert.equal(r.success, false);
  assert.match(JSON.stringify(r.error?.issues), /coverAlt/);
});

test('campo desconhecido, categoria fora do contrato, título vazio e datas erradas são erro', () => {
  assert.equal(esquema.safeParse({ ...base, extra: 1 }).success, false);
  assert.equal(esquema.safeParse({ ...base, category: 'outra' }).success, false);
  assert.equal(esquema.safeParse({ ...base, title: '  ' }).success, false);
  assert.equal(esquema.safeParse({ ...base, date: undefined }).success, false);
  assert.equal(esquema.safeParse({ ...base, date: 'ontem' }).success, false);
  assert.equal(esquema.safeParse({ ...base, updated: '2026-12-19' }).success, false, 'updated antes de date');
  assert.equal(esquema.safeParse({ ...base, updated: '2026-12-20' }).success, true, 'updated no mesmo dia');
});

test('o moodpost.json do site: as seis categorias finais, o 404 reservado e o arquivo de redirecionamentos', async () => {
  const { readFileSync } = await import('node:fs');
  const real = JSON.parse(readFileSync(new URL('../../moodpost.json', import.meta.url), 'utf8')) as Contrato;
  assert.deepEqual(errosDoContrato(real), []);
  assert.deepEqual(real.categories, [
    { id: 'tendencias', name: 'Tendências' },
    { id: 'ideias-de-post', name: 'Ideias de post' },
    { id: 'formatos', name: 'Formatos' },
    { id: 'gestao-de-perfis', name: 'Gestão de perfis' },
    { id: 'ferramentas', name: 'Ferramentas' },
    { id: 'novidades', name: 'Novidades' },
  ]);
  assert.ok(real.reserved.includes('404'), 'o endereço 404 é da página de erro do blog');
  assert.equal(real.redirectsFile, 'src/data/blog-redirects.json');
});

test('tamanho de título, descrição e coverAlt não é erro do esquema (resumo longo não derruba o build)', () => {
  const longo = (n: number) => 'x'.repeat(n);
  const r = esquema.safeParse({
    ...base,
    title: longo(250),
    description: longo(320),
    cover: './capa.png',
    coverAlt: longo(320),
  });
  assert.equal(r.success, true);
  assert.equal(esquema.safeParse({ ...base, title: longo(5000) }).success, true);
});

test('os campos acima do recomendado viram aviso, com o tamanho de cada um', () => {
  assert.deepEqual(LIMITES_DE_TAMANHO, { title: 200, seoTitle: 50, description: 300, coverAlt: 300 });
  assert.deepEqual(camposLongosDemais({ title: 'a'.repeat(200), description: 'b'.repeat(300), coverAlt: 'c'.repeat(300) }), [], 'no limite não avisa');
  assert.deepEqual(camposLongosDemais({ title: 'a'.repeat(201), description: 'b'.repeat(320), coverAlt: 'c'.repeat(301) }), [
    { campo: 'title', tamanho: 201, limite: 200 },
    { campo: 'description', tamanho: 320, limite: 300 },
    { campo: 'coverAlt', tamanho: 301, limite: 300 },
  ]);
  assert.deepEqual(camposLongosDemais({ title: 5, description: null }), []);
  assert.deepEqual(camposLongosDemais(null), []);
});

test('o "Atualizado em" só leva o ano quando é outro ano, pelo calendário de São Paulo', () => {
  const d = (s: string) => new Date(s);
  assert.equal(formatarAtualizacao(d('2027-01-11T12:00:00-03:00'), d('2027-01-04T12:00:00-03:00')), '11 de janeiro');
  assert.equal(formatarAtualizacao(d('2027-01-02T12:00:00-03:00'), d('2026-12-30T12:00:00-03:00')), '2 de janeiro de 2027');
  // 31/12 às 23h em São Paulo já é 2027 em UTC
  assert.equal(formatarAtualizacao(d('2026-12-31T23:00:00-03:00'), d('2026-12-20T12:00:00-03:00')), '31 de dezembro');
});

test('o contrato: "optionalFields" é opcional, e só vale como lista de textos', () => {
  const sem: Contrato = { ...contrato };
  assert.deepEqual(errosDoContrato(sem), [], 'um contrato sem a chave continua válido');
  assert.deepEqual(errosDoContrato({ ...sem, optionalFields: ['seoTitle'] }), []);
  assert.deepEqual(errosDoContrato({ ...sem, optionalFields: [] }), []);
  for (const ruim of ['seoTitle', { seoTitle: true }, [1], ['seoTitle', null], null]) {
    assert.match(errosDoContrato({ ...sem, optionalFields: ruim }).join(), /optionalFields/, JSON.stringify(ruim));
  }
  // o contrato de verdade, do site
  const real = JSON.parse(readFileSync(new URL('../../moodpost.json', import.meta.url), 'utf8'));
  assert.equal(real.version, 1, 'a versão continua 1');
  assert.deepEqual(real.optionalFields, ['seoTitle']);
  assert.deepEqual(errosDoContrato(real), []);
});

test('o seoTitle é opcional, e vazio é erro como no title', () => {
  assert.equal(esquema.safeParse(base).success, true);
  assert.equal(esquema.safeParse({ ...base, seoTitle: 'Planejar posts' }).success, true);
  assert.equal(esquema.safeParse({ ...base, seoTitle: '' }).success, false);
  assert.equal(esquema.safeParse({ ...base, seoTitle: '   ' }).success, false);
  assert.equal(esquema.safeParse({ ...base, seoTitle: 5 }).success, false);
});

test('o seoTitle acima de 50 caracteres só aparece como aviso do tamanho', () => {
  assert.deepEqual(camposLongosDemais({ seoTitle: 'a'.repeat(50) }), []);
  assert.deepEqual(camposLongosDemais({ seoTitle: 'a'.repeat(51) }), [{ campo: 'seoTitle', tamanho: 51, limite: 50 }]);
  assert.equal(esquema.safeParse({ ...base, seoTitle: 'a'.repeat(120) }).success, true, 'não é erro do esquema');
});
