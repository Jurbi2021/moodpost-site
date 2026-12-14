// O Moody anda (docs/movimento.md, item 5): os dois braços de baixo alternam como pernas, com um sobe e
// desce pequeno do corpo, e cada passo é amarrado à distância percorrida. Só contas, para dar para testar.
// O canvas é visto de cima, como um mapa: os passos valem em qualquer direção.

/** O comprimento de um passo (o quanto o corpo anda com um pé no chão), em unidades do desenho do Moody. */
export const PASSADA = 18;
/** Quanto o pé sobe no ar e quanto o corpo sobe, nas mesmas unidades. */
const ALTURA = 3.5;
const BALANCO = 1.3;

export interface Caminhada {
  /** distância já percorrida e a do trajeto inteiro, em unidades do desenho do Moody */
  d: number;
  total: number;
  /** direção do movimento (vetor de comprimento 1) */
  dir: readonly [number, number];
}

/** O passo ajustado para o trajeto terminar num número inteiro de passos. */
export const passada = (total: number) => total / Math.max(1, Math.round(total / PASSADA));

/**
 * O vetor da pose (moody-poses.ts) com os passos, e o quanto o corpo sobe. O pé apoiado anda para trás,
 * em relação ao corpo, exatamente o que o corpo anda para a frente: não escorrega. As mãos que seguram
 * algo (e os pés) compensam o sobe e desce do corpo.
 */
export function andar(v: readonly number[], { d, total, dir }: Caminhada): { v: number[]; sobe: number } {
  const r = v.slice();
  if (total <= 0 || d <= 0 || d >= total) return { v: r, sobe: 0 };
  const L = passada(total);
  const sobe = BALANCO * Math.abs(Math.sin((Math.PI * d) / L));
  // no começo e no fim os pés quase não saem do chão, para a pose não dar um salto
  const forca = Math.min(1, d / (L / 2), (total - d) / (L / 2));

  for (let i = 0; i < 4; i++) {
    const x = i * 8 + 6; // a ponta do braço
    const y = i * 8 + 7;
    if (i === 1 || i === 3) {
      const k = (d / L + (i === 1 ? 0.5 : 1.5)) % 2; // as pernas, meio ciclo uma da outra
      let avanco: number;
      let alto = 0;
      if (k < 1) avanco = L * (0.5 - k); // apoiado
      else {
        const t = k - 1; // no ar, voltando para a frente
        avanco = L * (t * t * (3 - 2 * t) - 0.5);
        alto = ALTURA * Math.sin(Math.PI * t) * forca;
      }
      r[x] += avanco * dir[0];
      r[y] += avanco * dir[1] - alto + sobe;
      r[x - 2] += (avanco * dir[0]) / 2; // o joelho acompanha
      r[y - 2] += (avanco * dir[1] - alto) / 2;
    } else if (v[32 + i] > 0.5) r[y] += sobe; // a mão que segura fica firme
  }
  return { v: r, sobe };
}
