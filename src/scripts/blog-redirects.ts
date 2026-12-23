// Os redirecionamentos de artigos tirados do ar: o endereço antigo leva ao de outro artigo (301). O arquivo é um
// JSON de objeto simples, `{ "endereco-antigo": "endereco-novo" }`, no caminho dito em `moodpost.json`
// (`redirectsFile`). Ele começa vazio (`{}`) e o Moodpost grava nele. O Worker (src/worker.ts) responde o 301;
// o `npm run conferir:blog` dá erro nos casos que quebrariam o caminho do leitor.
// Sem dependência do Node nem do Astro: roda no Worker, nos testes e na conferência.
import { erroDeEndereco, type Contrato } from './blog-regras.ts';

/** O arquivo que o Worker importa. Um teste confere que é o `redirectsFile` de `moodpost.json`. */
export const ARQUIVO_DE_REDIRECIONAMENTOS = 'src/data/blog-redirects.json';

export type Redirecionamentos = Record<string, string>;

const CAMINHO_DO_ARTIGO = /^\/blog\/([^/]+)\/?$/;

/** Para onde o endereço pedido deve ir (já com a barra final), ou null se não há redirecionamento. */
export function destinoDoRedirecionamento(pathname: string, mapa: Redirecionamentos): string | null {
  const m = CAMINHO_DO_ARTIGO.exec(pathname);
  if (!m) return null;
  // `hasOwn`: um endereço como "constructor" não pode achar nada no protótipo do objeto.
  if (!Object.hasOwn(mapa, m[1])) return null;
  const destino = mapa[m[1]];
  return typeof destino === 'string' && destino ? `/blog/${destino}/` : null;
}

/**
 * Confere o conteúdo do arquivo. `existentes` são os endereços que têm artigo na pasta.
 * Erro: não é um objeto de textos, endereço inválido, o destino não existe, o endereço antigo ainda tem artigo,
 * o redirecionamento aponta para si mesmo ou há corrente (o destino também é um endereço antigo).
 */
export function errosDosRedirecionamentos(mapa: unknown, existentes: ReadonlySet<string>, contrato: Pick<Contrato, 'reserved'>, arquivo: string): string[] {
  if (typeof mapa !== 'object' || mapa === null || Array.isArray(mapa)) {
    return [`${arquivo}: tem de ser um objeto JSON, como { "endereco-antigo": "endereco-novo" }.`];
  }
  const erros: string[] = [];
  const entradas = Object.entries(mapa as Record<string, unknown>);
  const antigos = new Set(entradas.map(([a]) => a));
  for (const [antigo, novo] of entradas) {
    const quem = `${arquivo}: "${antigo}"`;
    if (typeof novo !== 'string') {
      erros.push(`${quem} tem de levar a um endereço (texto).`);
      continue;
    }
    const e1 = erroDeEndereco(antigo, contrato);
    if (e1) erros.push(`${quem}: ${e1}`);
    const e2 = erroDeEndereco(novo, contrato);
    if (e2) {
      erros.push(`${quem} leva a "${novo}": ${e2}`);
      continue;
    }
    if (antigo === novo) erros.push(`${quem} leva a ele mesmo.`);
    else if (!existentes.has(novo)) erros.push(`${quem} leva a "${novo}", que não existe.`);
    if (existentes.has(antigo)) erros.push(`${quem} ainda tem artigo na pasta. Tire o artigo ou o redirecionamento.`);
    if (antigo !== novo && antigos.has(novo)) erros.push(`${quem} leva a "${novo}", que também é redirecionado (corrente). Aponte direto para o destino final.`);
  }
  return erros;
}
