// A imagem de compartilhamento de um artigo sem capa: o desenho da categoria num JPG de 1200 × 630. O desenho é
// 4:3 e a imagem é mais larga, então o fundo e as linhas que chegam às bordas continuam para os lados, sem cortar
// nenhuma peça. O sharp não lê variável de CSS: as cores chegam resolvidas, lidas de `tokens.css`.
import sharp from 'sharp';
import { desenhar, corDoToken, versoesDoDesenho } from './blog-desenhos.ts';
import { aparenciaDaCategoria } from './blog-marca.ts';

export const LARGURA = 1200;
export const ALTURA = 630;
/** quanto a imagem pega do desenho na largura, com a altura dele inteira (480) */
const JANELA = (LARGURA * 480) / ALTURA;
const SOBRA = (JANELA - 640) / 2;

const n = (v: number) => Number(v.toFixed(1));

/**
 * Leva até as bordas da imagem as linhas que chegavam às bordas do desenho. A onda que o atravessa inteiro é
 * esticada na largura; a linha que só entra pela esquerda continua na direção em que vinha.
 */
export function esticar(miolo: string): string {
  return miolo.replace(/<path\b[^>]*>/g, (tag) => {
    const d = / d="(M[^"]*)"/.exec(tag)?.[1];
    const v = (d?.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    const [x0, y0, c1x, c1y] = v;
    if (!d || !(x0 < 0)) return tag;
    if (v[v.length - 2] > 640) return tag.replace('<path', '<path transform="translate(320 0) scale(1.45 1) translate(-320 0)"');
    if (!(c1x > x0)) return tag;
    const k = (x0 + 160) / (c1x - x0);
    return tag.replace(/ d="M\s*-?[\d.]+[ ,]-?[\d.]+/, ` d="M-160 ${n(y0 + (y0 - c1y) * k)} L${x0} ${y0}`);
  });
}

export const nomeDaImagem = (categoria: string, versao: number) => `blog-${categoria}-${versao}`;

/** A versão do desenho que um artigo usa, dentro das que a categoria tem. */
export const versaoDaImagem = (categoria: string, versao: number) => versao % versoesDoDesenho(aparenciaDaCategoria(categoria).desenho);

/** Uma imagem por categoria do contrato e por versão do desenho dela. */
export function imagensDeCompartilhamento(categorias: { id: string }[]) {
  return categorias.flatMap(({ id }) =>
    Array.from({ length: versoesDoDesenho(aparenciaDaCategoria(id).desenho) }, (_, versao) => ({ nome: nomeDaImagem(id, versao), categoria: id, versao })),
  );
}

export async function jpgDeCompartilhamento(categoria: string, versao: number, tokens: string): Promise<Buffer> {
  const a = aparenciaDaCategoria(categoria);
  const cor = corDoToken(tokens, a.cor);
  const miolo = esticar(desenhar(a.desenho, { versao, cor, fundo: corDoToken(tokens, 'bg'), id: 'recorte' }));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="${n(-SOBRA)} 0 ${n(JANELA)} 480" fill="none"><rect x="-200" width="1040" height="480" fill="${cor}"/>${miolo}</svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toBuffer();
}
