// A capa de quem não mandou capa: o desenho da categoria, em SVG. A mesma função serve a página (dentro do
// HTML) e a imagem de compartilhamento (que o sharp converte, e o sharp não lê variável de CSS). Por isso as
// cores chegam já resolvidas, lidas de `tokens.css`, e nada é repetido à mão.
import { ARTE } from './blog-desenhos-arte.ts';

/** O valor de um token de cor (`--nome: #rrggbb;`) dentro do texto de `tokens.css`. */
export function corDoToken(css: string, nome: string): string {
  const achado = new RegExp(`--${nome}:\\s*(#[0-9A-Fa-f]{6})\\s*;`).exec(css);
  if (!achado) throw new Error(`A cor --${nome} não está em tokens.css como #rrggbb.`);
  return achado[1].toUpperCase();
}

const canais = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** A cor mais clara das peças: a da categoria com 42% de branco, como no desenho. */
export function clarear(hex: string): string {
  return `#${canais(hex).map((c) => Math.round(c + (255 - c) * 0.42).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

/** Os desenhos que uma categoria tem (dois, menos o de Novidades). */
export const versoesDoDesenho = (desenho: string) => ARTE[desenho].length;

export interface OpcoesDoDesenho {
  /** qual das versões; a conta dá a volta */
  versao?: number;
  /** a cor da categoria e o `--bg`, já em `#rrggbb` */
  cor: string;
  fundo: string;
  /** o nome do recorte, único na página */
  id: string;
  /** na faixa do artigo o desenho não encosta na borda: a linha que entrava por ela começa numa porta */
  faixa?: boolean;
}

/** O miolo do `<svg viewBox="0 0 640 480">`. */
export function desenhar(desenho: string, { versao = 0, cor, fundo, id, faixa = false }: OpcoesDoDesenho): string {
  const versoes = ARTE[desenho];
  const [r, g, b] = canais(fundo);
  let miolo = versoes[versao % versoes.length];
  if (faixa) {
    miolo = miolo.replace(/<path\b[^>]*\bd="M-\d+ (\d+)([^"]*)"[^>]*\bstroke="\{fundo\}"[^>]*\/>/g, (linha, y) =>
      `${linha.replace(/d="M-\d+ /, 'd="M18 ')}<circle cx="18" cy="${y}" r="11" fill="{cor}" stroke="{fundo}" stroke-width="7"></circle>`,
    );
  }
  return miolo
    .replaceAll('{cor}', cor)
    .replaceAll('{claro}', clarear(cor))
    .replaceAll('{fundo}', fundo)
    .replaceAll('{sombra}', `rgba(${r},${g},${b},0.16)`)
    .replaceAll('{id}', id);
}

let contador = 0;
/** Um nome novo para o recorte de cada desenho (o build inteiro divide o mesmo contador). */
export const proximoRecorte = () => `recorte-${++contador}`;
