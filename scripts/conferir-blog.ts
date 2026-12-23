// `npm run conferir:blog`: confere todos os artigos contra o esquema e o contrato (moodpost.json). Roda antes do build.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { conferirBlog } from '../src/scripts/blog-conferir.ts';
import type { Contrato } from '../src/scripts/blog-regras.ts';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const contrato = JSON.parse(readFileSync(new URL('../moodpost.json', import.meta.url), 'utf8')) as Contrato;
// Só os testes trocam a pasta (BLOG_PASTA). Em produção vale a do contrato.
const r = conferirBlog(raiz, contrato, process.env.BLOG_PASTA ?? contrato.articlesDir);

for (const a of r.avisos) console.warn(`AVISO ${a}`);
for (const e of r.erros) console.error(`ERRO  ${e}`);
console.log(`Blog: ${r.artigos} artigo(s), ${r.erros.length} erro(s), ${r.avisos.length} aviso(s).`);
if (r.erros.length) {
  console.error('Corrija os erros acima. O build não roda enquanto houver erro.');
  process.exit(1);
}
