// O artigo em Markdown, para agentes de IA (docs/blog.md, "O artigo em Markdown"). O texto é o que o dono escreveu,
// menos o que a página também não mostra: a regra é a do `markdown-seguro.ts` (o mesmo plugin, aqui só anotando o que
// sairia), e não há uma segunda lista. Os links do site ganham o endereço completo.
import { posix } from 'node:path';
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

/** Um erro ao montar o `.md` ou o `llms.txt` nunca para o build: avisa no log e sai o que der (`reserva`). */
export function semParar<T>(onde: string, montar: () => T, reserva: () => T): T {
  try {
    return montar();
  } catch (erro) {
    console.log(`AVISO ${onde}: ${(erro as Error).message}`);
    return reserva();
  }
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

/** A imagem marcada inteira: `![alt](moodpost-img:<caminho> "título")`. */
const IMAGEM_MARCADA = new RegExp(`!\\[((?:\\\\[\\s\\S]|[^\\]\\\\])*)\\]\\(${MARCA_DA_IMAGEM}([A-Za-z0-9_.!~*'()%-]+)(?: "(?:\\\\.|[^"\\\\])*")?\\)`, 'g');
const nomeSemExtensao = (caminho: string) => caminho.split('/').pop()!.replace(/\.[^.]+$/, '');
const semPonto = (caminho: string) => posix.normalize(caminho);

export interface ImagensDoBlog {
  /** a pasta do artigo, o endereço dele */
  artigo: string;
  /** cada arquivo das pastas dos artigos (`<artigo>/<arquivo>`) e o sha256 do conteúdo */
  arquivos: Map<string, string>;
}

/** A imagem sem arquivo: fica só a descrição. */
const soADescricao = (_tudo: string, alt: string) => alt;
export const semImagensMarcadas = (markdown: string) => markdown.replace(IMAGEM_MARCADA, soADescricao);

/**
 * Troca cada imagem marcada pelo arquivo que a página usa, achado nas `<img>` do texto do artigo pelo nome
 * (`/_astro/<nome>.<hash>.<ext>`). O Vite junta arquivos de conteúdo igual num só, com o nome de um deles, e por isso
 * vale também o nome de qualquer arquivo dos artigos com os mesmos bytes. Se a imagem não for achada, ou houver
 * dúvida entre duas, o `.md` sai só com a descrição dela e `avisar` diz qual foi: o build nunca para por isso.
 */
export function trocarImagens(markdown: string, html: string, site: string, imagens: ImagensDoBlog, avisar: (frase: string) => void): string {
  const corpo = /<div class="corpo">([\s\S]*?)<\/div><\/article>/.exec(html)?.[1] ?? '';
  const enderecos = [...corpo.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  const sha = (caminho: string) => imagens.arquivos.get(semPonto(`${imagens.artigo}/${caminho}`));
  const usadas = [...markdown.matchAll(IMAGEM_MARCADA)].map((m) => decodeURIComponent(m[2]));

  /** os arquivos gerados com um destes nomes, um por conteúdo */
  const achar = (nomes: Set<string>) => {
    const porConteudo = new Map<string, string>();
    for (const src of enderecos) {
      const arquivo = decodeURIComponent(src.split('?')[0].split('/').pop()!);
      for (const nome of nomes) {
        const resto = arquivo.startsWith(`${nome}.`) ? arquivo.slice(nome.length + 1) : '';
        // o mesmo arquivo pode sair em mais de um tamanho: o que vale é o hash do conteúdo (antes do `_`)
        if (/^[^.]+\.[a-z0-9]+$/i.test(resto)) porConteudo.set(`${nome}.${resto.split(/[_.]/)[0]}`, porConteudo.get(`${nome}.${resto.split(/[_.]/)[0]}`) ?? src);
      }
    }
    return [...porConteudo.values()];
  };

  return markdown.replace(IMAGEM_MARCADA, (tudo, alt: string, codigo: string) => {
    const caminho = decodeURIComponent(codigo);
    const meu = sha(caminho);
    const nome = nomeSemExtensao(caminho);
    // os nomes de outra imagem deste texto, com outro conteúdo: achar por um deles seria um chute
    const deOutra = new Set(usadas.filter((c) => c !== caminho && sha(c) !== meu).map(nomeSemExtensao));
    let achados = deOutra.has(nome) ? [] : achar(new Set([nome]));
    if (!achados.length && meu) {
      const iguais = [...imagens.arquivos].filter(([, s]) => s === meu).map(([arquivo]) => nomeSemExtensao(arquivo));
      achados = achar(new Set(iguais.filter((n) => !deOutra.has(n))));
    }
    if (achados.length !== 1) {
      const motivo = achados.length || deOutra.has(nome) ? 'há dúvida entre duas imagens' : 'ela não foi achada na página';
      avisar(`/blog/${imagens.artigo}/index.md saiu sem a imagem ${caminho}: ${motivo}.`);
      return soADescricao(tudo, alt);
    }
    return tudo.replace(`${MARCA_DA_IMAGEM}${codigo}`, () => new URL(achados[0], site).href);
  });
}
