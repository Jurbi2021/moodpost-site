// As contas do índice que avança com a leitura (docs/movimento.md, "O blog", item 3). Tudo em pixels da página.

const limitar = (v: number) => Math.min(1, Math.max(0, v));

/**
 * A altura da página até onde a pessoa "já leu": perto do terço de cima da tela. Na última tela do texto ela desce
 * até o fim, para as últimas seções também acenderem.
 */
export function linhaDeLeitura(rolado: number, tela: number, fim: number): number {
  const resto = fim - (rolado + tela);
  return rolado + tela * (resto >= tela ? 0.35 : 1 - (0.65 * Math.max(0, resto)) / tela);
}

/** A seção atual (-1 antes da primeira) e quanto de cada trecho entre duas seções está pintado. */
export function estadoDoIndice(topos: number[], linha: number): { atual: number; cheios: number[] } {
  let atual = -1;
  topos.forEach((t, i) => linha >= t && (atual = i));
  return { atual, cheios: topos.slice(0, -1).map((t, i) => limitar((linha - t) / Math.max(1, topos[i + 1] - t))) };
}

/** A linha do topo no celular: 0 no alto da página, 1 quando o fim do texto aparece. */
export const quantoLido = (rolado: number, tela: number, fim: number) => limitar(rolado / Math.max(1, fim - tela));
