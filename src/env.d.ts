/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** O ID da propriedade do GA4 (G-XXXXXXX), em `.env.production`. Sem ele, o aviso de cookies não aparece. */
  readonly PUBLIC_GA_ID?: string;
}
