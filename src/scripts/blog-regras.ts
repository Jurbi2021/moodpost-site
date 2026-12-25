// As regras do blog, num lugar só: o contrato (`moodpost.json`), o endereço, as datas e o esquema dos campos.
// Não importa o Astro, para rodar nos testes e no `npm run conferir:blog` (que passa o `z` de `astro/zod`).
// O que é erro: só o que quebraria a página ou deixaria o artigo ambíguo (campo, endereço, categoria,
// arquivo citado que não existe, `moodpostId` repetido). O resto é aviso (ver `scripts/conferir-blog.ts`).

export interface Contrato {
  version: number;
  articlesDir: string;
  redirectsFile: string;
  blogUrl: string;
  reserved: string[];
  categories: { id: string; name: string }[];
  /** os campos opcionais do artigo que o site aceita além dos de sempre (25/12/2026); a chave é opcional */
  optionalFields?: string[];
}

export const VERSAO_DO_CONTRATO = 1;
export const ENDERECO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ENDERECO_MAX = 100;

/**
 * Os tamanhos que o `conferir:blog` avisa quando passam. NÃO são erro do esquema: um resumo longo derrubaria o
 * build do site inteiro, e no Moodpost resumo longo é só aviso. O texto longo vai ao ar como está.
 */
export const LIMITES_DE_TAMANHO = { title: 200, seoTitle: 50, description: 300, coverAlt: 300 } as const;

/** Os campos de texto que passaram do tamanho recomendado, com o tamanho de cada um. */
export function camposLongosDemais(dados: unknown): { campo: keyof typeof LIMITES_DE_TAMANHO; tamanho: number; limite: number }[] {
  if (typeof dados !== 'object' || dados === null) return [];
  const o = dados as Record<string, unknown>;
  const achados: { campo: keyof typeof LIMITES_DE_TAMANHO; tamanho: number; limite: number }[] = [];
  for (const campo of Object.keys(LIMITES_DE_TAMANHO) as (keyof typeof LIMITES_DE_TAMANHO)[]) {
    const v = o[campo];
    if (typeof v === 'string' && v.trim().length > LIMITES_DE_TAMANHO[campo]) {
      achados.push({ campo, tamanho: v.trim().length, limite: LIMITES_DE_TAMANHO[campo] });
    }
  }
  return achados;
}

/** Confere o `moodpost.json`. Devolve as mensagens de erro (vazio quando está certo). */
export function errosDoContrato(c: unknown): string[] {
  const erros: string[] = [];
  if (typeof c !== 'object' || c === null || Array.isArray(c)) return ['moodpost.json: tem de ser um objeto.'];
  const o = c as Record<string, unknown>;
  if (o.version !== VERSAO_DO_CONTRATO) erros.push(`moodpost.json: "version" tem de ser ${VERSAO_DO_CONTRATO}.`);
  if (typeof o.articlesDir !== 'string' || !o.articlesDir || o.articlesDir.startsWith('/') || o.articlesDir.includes('..')) {
    erros.push('moodpost.json: "articlesDir" tem de ser um caminho relativo à raiz do repositório.');
  }
  if (typeof o.redirectsFile !== 'string' || !/^[^/\\][^\\]*\.json$/.test(o.redirectsFile) || o.redirectsFile.includes('..')) {
    erros.push('moodpost.json: "redirectsFile" tem de ser o caminho de um arquivo .json, relativo à raiz do repositório.');
  }
  if (typeof o.blogUrl !== 'string' || !/^https:\/\/[^/\s]+\/.*\/$/.test(o.blogUrl)) {
    erros.push('moodpost.json: "blogUrl" tem de ser um endereço https com barra final (por exemplo, https://moodpost.com.br/blog/).');
  }
  if (!Array.isArray(o.reserved) || o.reserved.some((r) => typeof r !== 'string')) {
    erros.push('moodpost.json: "reserved" tem de ser uma lista de textos.');
  }
  if (o.optionalFields !== undefined && (!Array.isArray(o.optionalFields) || o.optionalFields.some((f) => typeof f !== 'string'))) {
    erros.push('moodpost.json: "optionalFields" tem de ser uma lista de textos.');
  }
  if (!Array.isArray(o.categories) || o.categories.length === 0) {
    erros.push('moodpost.json: "categories" tem de ter ao menos uma categoria.');
  } else {
    const ids = new Set<string>();
    for (const cat of o.categories as unknown[]) {
      const c2 = cat as Record<string, unknown> | null;
      if (!c2 || typeof c2.id !== 'string' || !ENDERECO.test(c2.id) || typeof c2.name !== 'string' || !c2.name.trim()) {
        erros.push('moodpost.json: cada categoria precisa de "id" (minúsculas, números e hífen) e "name".');
      } else if (ids.has(c2.id)) {
        erros.push(`moodpost.json: a categoria "${c2.id}" está repetida.`);
      } else {
        ids.add(c2.id);
      }
    }
  }
  return erros;
}

/** O endereço (nome da pasta) é válido e livre? Devolve a mensagem de erro, ou null. */
export function erroDeEndereco(nome: string, contrato: Pick<Contrato, 'reserved'>): string | null {
  if (nome.length > ENDERECO_MAX) return `O endereço "${nome}" passa de ${ENDERECO_MAX} caracteres.`;
  if (!ENDERECO.test(nome)) {
    return `O endereço "${nome}" é inválido: use só minúsculas sem acento, números e hífen entre as partes.`;
  }
  if (contrato.reserved.includes(nome)) return `O endereço "${nome}" é reservado.`;
  return null;
}

const DATA_SIMPLES = /^\d{4}-\d{2}-\d{2}$/;
const DATA_COM_HORA = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i;

/**
 * A data do front matter vira um instante. Só o dia (`2026-12-22`) vale como meio-dia em São Paulo, para o dia
 * não mudar ao formatar; com hora, o fuso é obrigatório (sem ele a data é ambígua e o campo é recusado).
 * Devolve o valor como veio quando não dá para entender (o esquema então acusa o erro).
 */
export function normalizarData(valor: unknown): unknown {
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return valor;
    const meiaNoiteUtc =
      valor.getUTCHours() === 0 && valor.getUTCMinutes() === 0 && valor.getUTCSeconds() === 0 && valor.getUTCMilliseconds() === 0;
    return meiaNoiteUtc ? new Date(`${valor.toISOString().slice(0, 10)}T12:00:00-03:00`) : valor;
  }
  if (typeof valor !== 'string') return valor;
  const s = valor.trim();
  if (DATA_SIMPLES.test(s)) {
    const d = new Date(`${s}T12:00:00-03:00`);
    return Number.isNaN(d.getTime()) || !mesmoDiaEmSaoPaulo(d, s) ? valor : d;
  }
  if (DATA_COM_HORA.test(s)) {
    const d = new Date(s.replace(' ', 'T'));
    return Number.isNaN(d.getTime()) ? valor : d;
  }
  return valor;
}

function mesmoDiaEmSaoPaulo(d: Date, s: string): boolean {
  return d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }) === s;
}

export const MENSAGEM_DE_DATA =
  'Use a data como 2026-12-22 ou com hora e fuso, como 2026-12-22T14:30:00-03:00.';

/** O esquema do front matter. `z` e `imagem` vêm de quem chama (o Astro passa `image()`; o conferir passa um texto). */
export function criarEsquema(z: typeof import('astro/zod').z, contrato: Pick<Contrato, 'categories'>, imagem: import('astro/zod').ZodType) {
  const data = z.preprocess(normalizarData, z.date({ error: MENSAGEM_DE_DATA }));
  const ids = contrato.categories.map((c) => c.id) as [string, ...string[]];
  return z
    .strictObject({
      title: z.string().trim().min(1, 'O título não pode ficar vazio.'),
      seoTitle: z.string().trim().min(1, 'O título para a busca não pode ficar vazio.').optional(),
      description: z.string().trim().min(1).optional(),
      date: data,
      updated: data.optional(),
      category: z.enum(ids, { error: `A categoria tem de ser uma destas: ${ids.join(', ')}.` }),
      cover: imagem.optional(),
      coverAlt: z.string().trim().min(1).optional(),
      moodpostId: z.string().trim().min(1).max(100).optional(),
    })
    .superRefine((d, ctx) => {
      if (d.coverAlt !== undefined && d.cover === undefined) {
        ctx.addIssue({ code: 'custom', path: ['coverAlt'], message: '"coverAlt" só vale junto de "cover".' });
      }
      if (d.updated instanceof Date && d.date instanceof Date && d.updated.getTime() < d.date.getTime()) {
        ctx.addIssue({ code: 'custom', path: ['updated'], message: '"updated" não pode ser anterior a "date".' });
      }
    });
}

/** A data como o leitor lê (dia, mês por extenso e ano, no fuso de São Paulo). */
export function formatarData(d: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(d);
}

/** A data do "Atualizado em": sem o ano quando é o mesmo ano da publicação. */
export function formatarAtualizacao(atualizado: Date, publicado: Date): string {
  const ano = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 4);
  if (ano(atualizado) !== ano(publicado)) return formatarData(atualizado);
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }).format(atualizado);
}

/** A data no formato do `datetime` e do JSON-LD. */
export function isoDaData(d: Date): string {
  return d.toISOString();
}
