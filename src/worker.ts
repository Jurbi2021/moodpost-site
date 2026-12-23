// O Worker mínimo na frente dos arquivos estáticos (o mesmo Worker responde no workers.dev e em moodpost.com.br).
// Duas coisas:
//   1. O endereço de teste (`*.workers.dev`, inclusive as URLs de prévia) nunca é indexado. Lá, toda resposta leva
//      `X-Robots-Tag: noindex, nofollow` e o `robots.txt` fecha tudo. No domínio, o arquivo passa como está
//      (o `robots.txt` e o `sitemap.xml` de `public/` e de `src/pages/`).
//   2. Os artigos do blog tirados do ar: o endereço antigo responde 301 para o de outro artigo, pelo arquivo de
//      `moodpost.json` (`redirectsFile`). O `_redirects` da Cloudflare não vale para o que o código do Worker atende
//      (diz a documentação), então o 301 é feito aqui, onde o teste vale em qualquer lugar.
// Nenhuma rota nem domínio é configurado aqui.
import redirecionamentosDoBlog from './data/blog-redirects.json' with { type: 'json' };
// O caminho acima tem de ser o `redirectsFile` de `moodpost.json` (um teste confere: ARQUIVO_DE_REDIRECIONAMENTOS).
// O Worker só pode exportar funções e o objeto padrão, por isso a constante mora em `scripts/blog-redirects.ts`.
import { destinoDoRedirecionamento, type Redirecionamentos } from './scripts/blog-redirects.ts';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const ROBOTS_DE_TESTE = 'User-agent: *\nDisallow: /\n';
const NOINDEX = 'noindex, nofollow';

/** O endereço de teste da Cloudflare: o `workers.dev` e as prévias dele. */
export function ehEnderecoDeTeste(host: string): boolean {
  return host.toLowerCase().replace(/:\d+$/, '').endsWith('.workers.dev');
}

export function criarWorker(redirecionamentos: Redirecionamentos) {
  return {
    async fetch(request: Request, env: Env): Promise<Response> {
      const url = new URL(request.url);
      const teste = ehEnderecoDeTeste(url.hostname);

      if (request.method === 'GET' || request.method === 'HEAD') {
        const destino = destinoDoRedirecionamento(url.pathname, redirecionamentos);
        if (destino) {
          const headers = new Headers({ location: `${destino}${url.search}` });
          if (teste) headers.set('x-robots-tag', NOINDEX);
          return new Response(null, { status: 301, headers });
        }
      }

      if (!teste) return env.ASSETS.fetch(request);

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
}

export default criarWorker(redirecionamentosDoBlog);
