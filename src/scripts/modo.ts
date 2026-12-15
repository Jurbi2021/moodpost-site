// O modo do passeio (docs/movimento.md, "No celular"): `largo` (o quadro 1440 × 900 do desktop),
// `celular` (o quadro vertical 390 × 844) ou `aberto` (as seções abertas, uma embaixo da outra: movimento
// reduzido, ou celular deitado, com pouca altura). A escolha é pela largura, e não pelo aparelho: uma
// janela estreita no desktop também é `celular`. O que é do mouse continua em `(hover: hover)`.
// Sem DOM: a conta é pura, para dar para testar. O script inline do <head> (Base.astro) repete a conta.

export type Modo = 'largo' | 'celular' | 'aberto';

/** A partir daqui vale o quadro do desktop. Abaixo, o do celular. */
export const LARGURA_LARGO = 1200;
/** Abaixo desta altura, com a tela deitada (mais larga que alta), o quadro vertical não cabe: modo `aberto`.
 *  Em pé, nunca: um iPhone SE com as barras do Safari à mostra tem uns 550 px de altura útil. */
export const ALTURA_MINIMA = 600;
/** A largura do desenho de cada quadro, em pixels do desenho. */
export const DESENHO = { largo: { w: 1440, h: 900 }, celular: { w: 390, h: 844 } } as const;

export function escolherModo(largura: number, altura: number, reduzido: boolean): Modo {
  if (reduzido) return 'aberto';
  if (largura >= LARGURA_LARGO) return 'largo';
  return altura < ALTURA_MINIMA && largura > altura ? 'aberto' : 'celular';
}

/** O modo desta janela. */
export function modoAtual(): Modo {
  return escolherModo(innerWidth, innerHeight, matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/** A largura do desenho do quadro que está valendo pela largura da janela (a composição, não o modo). */
export function larguraDoDesenho(larguraDaJanela: number = innerWidth): number {
  return larguraDaJanela >= LARGURA_LARGO ? DESENHO.largo.w : DESENHO.celular.w;
}

/**
 * Qual composição vale (a mesma que o CSS escolhe por `@media (max-width: 1199px)`): a do celular abaixo
 * de 1200 px. O `?camera=1` força a do desktop numa janela estreita (teste).
 */
export function composicaoCelular(): boolean {
  return innerWidth < LARGURA_LARGO && !/[?&]camera=1(&|$)/.test(location.search);
}

/** O tamanho do desenho (em pixels do desenho) da composição que está valendo. */
export function desenhoAtual() {
  return composicaoCelular() ? DESENHO.celular : DESENHO.largo;
}
