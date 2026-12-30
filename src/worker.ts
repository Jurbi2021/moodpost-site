// O Worker mínimo na frente dos arquivos estáticos (o mesmo Worker responde no workers.dev e em moodpost.com.br).
// Duas coisas:
//   1. O endereço de teste (`*.workers.dev`, inclusive as URLs de prévia) nunca é indexado. Lá, toda resposta leva
//      `X-Robots-Tag: noindex, nofollow` e o `robots.txt` fecha tudo. No domínio, o arquivo passa como está
//      (o `robots.txt` e o `sitemap.xml` de `public/` e de `src/pages/`).
//   2. Os artigos do blog tirados do ar: o endereço antigo responde 301 para o de outro artigo, pelo arquivo de
//      `moodpost.json` (`redirectsFile`). O `_redirects` da Cloudflare não vale para o que o código do Worker atende
//      (diz a documentação), então o 301 é feito aqui, onde o teste vale em qualquer lugar.
//   3. O endereço sem barra final (`/blog/artigo`): os arquivos estáticos da Cloudflare (`html_handling`) respondem
//      307 para o endereço com barra, e para a busca tem de ser 301. Quando o ASSETS responde 307 para um endereço do
//      próprio site, o Worker devolve 301 com o mesmo `location`, mantendo a query (em GET e HEAD, no site inteiro).
//   4. O artigo em Markdown (`/blog/<endereco>/index.md`): quando existe, sai como `text/markdown` em UTF-8, com o
//      `Link: rel="canonical"` da página do artigo, para não competir com ela na busca.
// Nenhuma rota nem domínio é configurado aqui.
import redirecionamentosDoBlog from './data/blog-redirects.json' with { type: 'json' };
// O caminho acima tem de ser o `redirectsFile` de `moodpost.json` (um teste confere: ARQUIVO_DE_REDIRECIONAMENTOS).
// O Worker só pode exportar funções e o objeto padrão, por isso a constante mora em `scripts/blog-redirects.ts`.
import { destinoDoRedirecionamento, type Redirecionamentos } from './scripts/blog-redirects.ts';

import contrato from '../moodpost.json' with { type: 'json' };

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const ROBOTS_DE_TESTE = 'User-agent: *\nDisallow: /\n';
const NOINDEX = 'noindex, nofollow';

/** O endereço de teste da Cloudflare: o `workers.dev` e as prévias dele. */
export function ehEnderecoDeTeste(host: string): boolean {
  return host.toLowerCase().replace(/:\d+$/, '').endsWith('.workers.dev');
}

/**
 * O 307 que os arquivos estáticos dão ao endereço sem barra (ou com `index.html` no fim) vira 301, com o mesmo
 * destino e a query do pedido. Só vale para um destino do próprio site; qualquer outra resposta passa como está.
 */
export function permanente(resposta: Response, url: URL, metodo: string): Response {
  if (resposta.status !== 307 || (metodo !== 'GET' && metodo !== 'HEAD')) return resposta;
  const location = resposta.headers.get('location');
  if (!location) return resposta;
  let destino: URL;
  try {
    destino = new URL(location, url);
  } catch {
    return resposta;
  }
  if (destino.origin !== url.origin) return resposta;
  const headers = new Headers(resposta.headers);
  headers.set('location', `${destino.pathname}${destino.search || url.search}${destino.hash}`);
  return new Response(null, { status: 301, headers });
}

/** Os cabeçalhos do `.md` que existe (200, em GET e HEAD). O 404 e o resto passam como estão. */
export function cabecalhosDoMarkdown(resposta: Response, url: URL, metodo: string): Response {
  const artigo = /^\/blog\/([a-z0-9-]+)\/index\.md$/.exec(url.pathname);
  if (!artigo || resposta.status !== 200 || (metodo !== 'GET' && metodo !== 'HEAD')) return resposta;
  const copia = new Response(resposta.body, resposta);
  copia.headers.set('content-type', 'text/markdown; charset=utf-8');
  copia.headers.set('link', `<${new URL(`${artigo[1]}/`, contrato.blogUrl).href}>; rel="canonical"`);
  return copia;
}

/** O `/llms.txt` que existe ganha o `charset`: sem ele, o navegador pode trocar os acentos. */
export function cabecalhosDoLlms(resposta: Response, url: URL, metodo: string): Response {
  if (url.pathname !== '/llms.txt' || resposta.status !== 200 || (metodo !== 'GET' && metodo !== 'HEAD')) return resposta;
  const copia = new Response(resposta.body, resposta);
  copia.headers.set('content-type', 'text/plain; charset=utf-8');
  return copia;
}

const cabecalhosDeTexto = (resposta: Response, url: URL, metodo: string) => cabecalhosDoLlms(cabecalhosDoMarkdown(resposta, url, metodo), url, metodo);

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

      if (!teste) return cabecalhosDeTexto(permanente(await env.ASSETS.fetch(request), url, request.method), url, request.method);

      if (url.pathname === '/robots.txt') {
        return new Response(request.method === 'HEAD' ? null : ROBOTS_DE_TESTE, {
          headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': NOINDEX },
        });
      }
      const resposta = cabecalhosDeTexto(permanente(await env.ASSETS.fetch(request), url, request.method), url, request.method);
      const copia = new Response(resposta.body, resposta);
      copia.headers.set('x-robots-tag', NOINDEX);
      return copia;
    },
  };
}

export default criarWorker(redirecionamentosDoBlog);
