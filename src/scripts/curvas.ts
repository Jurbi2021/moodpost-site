// As curvas de docs/movimento.md, como funções de 0 a 1 (as mesmas cubic-bezier do CSS).

/** cubic-bezier(x1, y1, x2, y2), como no CSS. Aceita y fora de 0 a 1 (o "Passa e volta"). */
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const cx = 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
      const d = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * (1 - t) * t + 3 * (1 - x2) * t * t;
      if (Math.abs(cx - x) < 1e-5) break;
      t -= (cx - x) / (d || 1);
    }
    return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  };
}

/** O mergulho no node, quando ele cresce até virar a seção. */
export const pico = bezier(0.825, 0, 0.15, 1);
/** A câmera viajando de uma parada para a outra. */
export const picoSuave = bezier(0.695, 0, 0.29, 1);
/** Uma troca de estado que precisa ser notada: o canal que fica verde, o contador que passa do limite. */
export const estalo = bezier(0.16, 1, 0.3, 1);
export const freioLongo = bezier(0.35, 0, 0, 1);
/** Hover e estados pequenos; também o pulo curto dos olhos do Moody. */
export const suave = bezier(0.4, 0, 0.2, 1);
/** O Moody mudando de pose e se deslocando. */
export const geoAllDay = bezier(0.37, 0, 0.33, 0.98);
/** Só na comemoração do Publicado: passa cerca de 3% do trajeto e volta. */
export const passaEVolta = bezier(0.34, 1.3, 0.64, 1);
