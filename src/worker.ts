// O Worker mínimo na frente dos arquivos estáticos (o mesmo Worker responde no workers.dev e em moodpost.com.br).
// Uma única coisa: o endereço de teste (`*.workers.dev`, inclusive as URLs de prévia) nunca é indexado. Lá, toda
// resposta leva `X-Robots-Tag: noindex, nofollow` e o `robots.txt` fecha tudo. No domínio, o arquivo passa como está
// (o `robots.txt` e o `sitemap.xml` de `public/` e de `src/pages/`). Nenhuma rota nem domínio é configurado aqui.

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const ROBOTS_DE_TESTE = 'User-agent: *\nDisallow: /\n';
const NOINDEX = 'noindex, nofollow';

/** O endereço de teste da Cloudflare: o `workers.dev` e as prévias dele. */
export function ehEnderecoDeTeste(host: string): boolean {
  return host.toLowerCase().replace(/:\d+$/, '').endsWith('.workers.dev');
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!ehEnderecoDeTeste(url.hostname)) return env.ASSETS.fetch(request);

    if (url.pathname === '/robots.txt') {
      return new Response(request.method === 'HEAD' ? null : ROBOTS_DE_TESTE, {
        headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': NOINDEX },
      });
    }
    const resposta = await env.ASSETS.fetch(request);
    const copia = new Response(resposta.body, resposta);
    copia.headers.set('x-robots-tag', NOINDEX);
    return copia;
  },
};
