// O olhar do Moody em pulos (docs/movimento.md, item 5): o olho espera o atraso de uns 300 ms e
// chega ao ponto novo num pulo curto, de 100 a 150 ms, com a curva Suave, sem cauda. Enquanto o
// cursor segue andando, dá um pulo novo a cada ~300 ms. Nunca desliza atrás do cursor.
// Sem DOM: o motor (moody.ts) pergunta a posição a cada quadro, e dá para testar no Node.

import { suave } from './curvas.ts';

export const ATRASO_MS = 300; // do cursor se mexer até o olho chegar
export const INTERVALO_MS = 300; // entre um pulo e o seguinte, com o cursor andando
export const SALTO_MIN_MS = 100;
export const SALTO_MAX_MS = 150;
const SEGUINDO_MS = 200; // até quanto depois do intervalo o cursor ainda conta como "andando"

export class Olhar {
  /** onde o olho está agora, em unidades do desenho do Moody (a parte do cursor) */
  x = 0;
  y = 0;
  private alvoX = 0; // para onde foi o último pulo (ou vai)
  private alvoY = 0;
  private salto: { x0: number; y0: number; t0: number; dur: number } | null = null;
  private espera: number | null = null; // quando começa o próximo pulo
  private proximoPulo = 0; // o pulo novo só vem depois do intervalo

  /**
   * @param agora ms
   * @param desejoX onde o cursor manda o olho estar agora
   * @param limiar mudança mínima para valer um pulo (uns 0,5 px, em unidades)
   * @param max o maior deslocamento possível (para a duração do pulo)
   * @returns true se o olho mudou de lugar neste quadro
   */
  passo(agora: number, desejoX: number, desejoY: number, limiar: number, max: number): boolean {
    const antesX = this.x;
    const antesY = this.y;

    if (!this.salto) {
      const mudou = Math.hypot(desejoX - this.alvoX, desejoY - this.alvoY) >= limiar;
      if (!mudou) {
        this.espera = null;
      } else {
        if (this.espera === null) {
          // Cursor parado que volta a andar: espera o atraso, descontada a duração do pulo, para
          // chegar uns 300 ms depois. Cursor que já vem andando: o pulo novo sai no intervalo.
          const seguindo = agora < this.proximoPulo + SEGUINDO_MS;
          this.espera = seguindo ? Math.max(agora, this.proximoPulo) : agora + (ATRASO_MS - SALTO_MAX_MS);
        }
        if (agora >= this.espera) {
          // o pulo vai para onde o cursor está *agora*
          const dist = Math.hypot(desejoX - this.x, desejoY - this.y);
          const dur = SALTO_MIN_MS + (SALTO_MAX_MS - SALTO_MIN_MS) * Math.min(1, dist / max);
          this.salto = { x0: this.x, y0: this.y, t0: agora, dur };
          this.alvoX = desejoX;
          this.alvoY = desejoY;
          this.espera = null;
          this.proximoPulo = agora + INTERVALO_MS;
        }
      }
    }

    if (this.salto) {
      const { x0, y0, t0, dur } = this.salto;
      const f = Math.min(1, (agora - t0) / dur);
      const e = suave(f);
      this.x = x0 + (this.alvoX - x0) * e;
      this.y = y0 + (this.alvoY - y0) * e;
      if (f >= 1) {
        this.x = this.alvoX;
        this.y = this.alvoY;
        this.salto = null;
      }
    }
    return this.x !== antesX || this.y !== antesY;
  }

  get pulando() {
    return this.salto !== null;
  }
}

/** Por quanto tempo depois da última rolagem os olhos ainda acompanham a direção dela. */
export const ROLAGEM_MS = 450;
const ROLAGEM_MIN_PX = 1;

/**
 * Sem mouse (celular), os olhos acompanham a direção da rolagem (docs/movimento.md, "No celular"):
 * rolando para baixo, olham para baixo (de onde o conteúdo vem); para cima, para cima; parada, voltam ao
 * centro. `dy` é o quanto a página andou no último movimento e `faz` o tempo desde então, em ms.
 * @returns -1 (cima), 0 (centro) ou 1 (baixo)
 */
export function direcaoDaRolagem(dy: number, faz: number): -1 | 0 | 1 {
  if (faz > ROLAGEM_MS || Math.abs(dy) < ROLAGEM_MIN_PX) return 0;
  return dy > 0 ? 1 : -1;
}
