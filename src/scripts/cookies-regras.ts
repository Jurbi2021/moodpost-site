// As regras puras do aviso de cookies (docs/movimento.md, "O aviso de cookies"). Sem DOM, para dar para testar.

export const CHAVE_ESCOLHA = 'moodpost-cookies';
export type Escolha = 'aceito' | 'recusado' | null;

/** Os hosts em que o site é o de verdade. Fora deles (workers.dev, localhost, preview) o tráfego é de teste. */
const HOSTS_DE_VERDADE = ['moodpost.com.br', 'www.moodpost.com.br'];

export function ehTrafegoDeTeste(host: string): boolean {
  return !HOSTS_DE_VERDADE.includes(host.toLowerCase());
}

/** O ID tem o formato do GA4? (evita pôr um valor torto num src de script) */
export function idValido(id: string | undefined): id is string {
  return !!id && /^G-[A-Z0-9]{4,}$/.test(id);
}

/** O segundo argumento do `gtag('config', ID, …)`. `debug_mode` leva o acesso ao filtro de tráfego de desenvolvedor. */
export function paramsDoConfig(host: string): Record<string, unknown> {
  return ehTrafegoDeTeste(host) ? { debug_mode: true } : {};
}

/** Os cookies do GA4 para uma propriedade: `_ga` e `_ga_<ID sem o G->`. */
export function nomesDosCookies(id: string): string[] {
  return ['_ga', `_ga_${id.replace(/^G-/, '')}`];
}

/** Os domínios em que o GA pode ter gravado: o do host e cada pai com dois ou mais rótulos. */
export function dominiosParaApagar(host: string): string[] {
  const rotulos = host.split('.');
  const lista = [host];
  for (let i = 1; i < rotulos.length - 1; i++) lista.push(rotulos.slice(i).join('.'));
  return [...new Set(lista.flatMap((d) => [d, `.${d}`]))];
}

/** Os textos de `Set-Cookie` que expiram os cookies do GA em todos os domínios possíveis. */
export function cookiesExpirados(id: string, host: string): string[] {
  const saida: string[] = [];
  for (const nome of nomesDosCookies(id)) {
    saida.push(`${nome}=; Max-Age=0; Path=/; SameSite=Lax`);
    for (const d of dominiosParaApagar(host)) saida.push(`${nome}=; Max-Age=0; Path=/; Domain=${d}; SameSite=Lax`);
  }
  return saida;
}

export function lerEscolha(valor: string | null): Escolha {
  return valor === 'aceito' || valor === 'recusado' ? valor : null;
}
