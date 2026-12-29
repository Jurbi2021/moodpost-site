// O artigo em Markdown, para agentes de IA (docs/blog.md, "O artigo em Markdown"). O texto é o que o dono escreveu,
// menos o que a página também não mostra: a regra é a do `markdown-seguro.ts` (o mesmo plugin, aqui só anotando o que
// sairia), e não há uma segunda lista. Os links do site ganham o endereço completo.
import { markdownToMdast } from 'satteri';
import { mdastSeguro } from './markdown-seguro.ts';

interface No {
  type: string;
  url?: string;
  title?: string | null;
  alt?: string | null;
  identifier?: string;
  label?: string | null;
  position?: { start: { offset: number }; end: { offset: number } };
  children?: No[];
}

/**
 * No lugar do caminho de cada imagem, até o fim do build: o nome final (`/_astro/...`) só existe depois dele, e a
 * integração `markdownDoBlog` (integracao-blog.ts) faz a troca pelo nome do arquivo.
 */
export const MARCA_DA_IMAGEM = 'moodpost-img:';
export const imagemMarcada = (url: string) => `${MARCA_DA_IMAGEM}${encodeURIComponent(decodeURI(url))}`;

/** O que o filtro faz com um nó: fica, sai ou dá lugar aos filhos. */
function destino(no: No, dados: Record<string, unknown>): 'fica' | 'sai' | 'filhos' {
  let veredito: 'fica' | 'sai' | 'filhos' = 'fica';
  const regra = (mdastSeguro as unknown as Record<string, unknown>)[no.type];
  if (typeof regra === 'function') {
    regra(no, {
      data: dados,
      removeNode: () => void (veredito = 'sai'),
      replaceNode: () => void (veredito = 'filhos'),
    });
  }
  return veredito;
}

const titulo = (t?: string | null) => (t ? ` "${t.replace(/["\\]/g, '\\$&')}"` : '');
const absoluto = (url: string, site: string) => (url.startsWith('/') ? new URL(url, site).href : url);

/**
 * O Markdown filtrado. `imagem` diz o que escrever no lugar do caminho de cada imagem.
 */
export function filtrarMarkdown(markdown: string, site: string, imagem: (url: string) => string = imagemMarcada): string {
  const raiz = markdownToMdast(markdown) as unknown as No;
  const dados: Record<string, unknown> = {};

  // as referências que ainda viram link na página; a definição que não serve a nenhuma não aparece nela
  const usadas = new Set<string>();
  const procurar = (no: No) => {
    if (no.type === 'linkReference') usadas.add(no.identifier!);
    no.children?.forEach(procurar);
  };
  procurar(raiz);

  const trecho = (de: number, ate: number) => markdown.slice(de, ate);
  /** o trecho de um nó, com os filhos já filtrados */
  const escrever = (no: No): string => {
    const { start, end } = no.position!;
    const veredito = destino(no, dados);
    if (veredito === 'sai') return '';
    if (veredito === 'filhos') return (no.children ?? []).map(escrever).join('');
    if (no.type === 'image') return `![${(no.alt ?? '').replace(/[[\]\\]/g, '\\$&')}](${imagem(no.url!)}${titulo(no.title)})`;
    if (no.type === 'link' && no.url!.startsWith('/')) {
      return `[${(no.children ?? []).map(escrever).join('')}](${absoluto(no.url!, site)}${titulo(no.title)})`;
    }
    if (no.type === 'definition') {
      if (!usadas.has(no.identifier!)) return '';
      return no.url!.startsWith('/') ? `[${no.label}]: ${absoluto(no.url!, site)}${titulo(no.title)}` : trecho(start.offset, end.offset);
    }
    let texto = '';
    let fim = start.offset;
    for (const filho of no.children ?? []) {
      // um nó sem posição (ou fora de ordem) não mexe no texto: o trecho do pai o leva como está
      if (!filho.position || filho.position.start.offset < fim) continue;
      texto += trecho(fim, filho.position.start.offset) + escrever(filho);
      fim = filho.position.end.offset;
    }
    return texto + trecho(fim, end.offset);
  };

  // o `root` não cobre os espaços das pontas: o texto é o dos blocos, separado como foi escrito
  return escrever({ ...raiz, position: { start: { offset: 0 }, end: { offset: markdown.length } } }).trim();
}

export interface DadosDoMarkdown {
  titulo: string;
  resumo: string;
  endereco: string;
  publicado: Date;
  atualizado?: Date;
  corpo: string;
  site: string;
  imagem?: (url: string) => string;
}

/** A data no fuso de São Paulo, sem horário de verão desde 2019: `2026-12-25T18:26:00-03:00`. */
const emSaoPaulo = (d: Date) => `${d.toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).replace(' ', 'T')}-03:00`;

/** O arquivo `index.md` de um artigo. O `<` do título e do resumo é texto, como na página. */
export function montarMarkdownDoArtigo(d: DadosDoMarkdown): string {
  const emUmaLinha = (t: string) => t.replace(/\s+/g, ' ').trim().replace(/</g, '\\<');
  return [
    `# ${emUmaLinha(d.titulo)}`,
    '',
    `> ${emUmaLinha(d.resumo)}`,
    '',
    `- Publicado em: ${emSaoPaulo(d.publicado)}`,
    ...(d.atualizado ? [`- Atualizado em: ${emSaoPaulo(d.atualizado)}`] : []),
    `- Endereço: ${d.endereco}`,
    '',
    filtrarMarkdown(d.corpo, d.site, d.imagem),
    '',
  ].join('\n');
}

/**
 * Troca cada imagem marcada pelo arquivo que a página usa, achado pelo nome (`/_astro/<nome>.<hash>.<ext>`) nas
 * `<img>` do texto do artigo. Para com um erro claro se alguma ficar sem arquivo ou se o nome levar a dois.
 */
export function trocarImagens(markdown: string, html: string, site: string, onde: string): string {
  const corpo = /<div class="corpo">([\s\S]*?)<\/div><\/article>/.exec(html)?.[1] ?? '';
  const enderecos = [...corpo.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  return markdown.replace(new RegExp(`${MARCA_DA_IMAGEM}([A-Za-z0-9_.!~*'()%-]+?)(?=\\)| ")`, 'g'), (_m, codigo: string) => {
    const caminho = decodeURIComponent(codigo);
    const nome = caminho.split('/').pop()!.replace(/\.[^.]+$/, '');
    const achados = enderecos.filter((src) => {
      const arquivo = decodeURIComponent(src.split('?')[0].split('/').pop()!);
      return arquivo.startsWith(`${nome}.`) && /^[^.]+\.[a-z0-9]+$/i.test(arquivo.slice(nome.length + 1));
    });
    // o mesmo arquivo pode sair em mais de um tamanho: o que vale é o hash do conteúdo (antes do `_`)
    const conteudos = new Set(achados.map((src) => src.split('/').pop()!.slice(nome.length).split(/[_.]/)[1]));
    if (conteudos.size !== 1) {
      throw new Error(
        `${onde}: ${conteudos.size ? `há duas imagens chamadas "${nome}" (mude o nome de uma)` : `a imagem ${caminho} não apareceu na página`}, e o .md ficaria com um caminho errado.`,
      );
    }
    return new URL(achados[0], site).href;
  });
}
