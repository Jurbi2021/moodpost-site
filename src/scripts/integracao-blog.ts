// A página de erro do blog. A Cloudflare responde 404 com o `404.html` mais próximo do endereço pedido, subindo as
// pastas: para `/blog/qualquer-coisa/` ela procura `blog/404.html` antes de usar o `404.html` da raiz (que não muda).
// O Astro grava a página `src/pages/blog/404.astro` em `blog/404/index.html`; depois do build ela vira
// `blog/404.html`, e a pasta `blog/404/` some (assim `/blog/404/` não existe como página de 200).
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { semImagensMarcadas, semParar, trocarImagens } from './blog-md.ts';
import contrato from '../../moodpost.json' with { type: 'json' };

export function paginaDeErroDoBlog() {
  return {
    name: 'blog-pagina-de-erro',
    hooks: {
      'astro:build:done': ({ dir }: { dir: URL }) => {
        const saida = fileURLToPath(dir);
        const origem = join(saida, 'blog', '404', 'index.html');
        if (!existsSync(origem)) throw new Error('A página de erro do blog não foi gerada (blog/404/index.html).');
        renameSync(origem, join(saida, 'blog', '404.html'));
        rmSync(join(saida, 'blog', '404'), { recursive: true, force: true });
      },
    },
  };
}

/** O sha256 de cada arquivo das pastas dos artigos (`<artigo>/<arquivo>`), para achar a imagem pelo conteúdo. */
function arquivosDosArtigos(pasta: string): Map<string, string> {
  const arquivos = new Map<string, string>();
  for (const entrada of existsSync(pasta) ? readdirSync(pasta, { recursive: true, withFileTypes: true }) : []) {
    if (!entrada.isFile() || entrada.name.endsWith('.md')) continue;
    const caminho = join(entrada.parentPath, entrada.name);
    arquivos.set(relative(pasta, caminho).split(sep).join('/'), createHash('sha256').update(readFileSync(caminho)).digest('hex'));
  }
  return arquivos;
}

/** No fim do build, o `.md` de cada artigo recebe o endereço das imagens que a página dele usa. Nunca para o build. */
export function markdownDoBlog() {
  let site = '';
  let raiz = '';
  return {
    name: 'blog-markdown',
    hooks: {
      'astro:config:done': ({ config }: { config: { site?: string; root: URL } }) => {
        site = config.site ?? '';
        raiz = fileURLToPath(config.root);
      },
      'astro:build:done': ({ dir }: { dir: URL }) => {
        const blog = join(fileURLToPath(dir), 'blog');
        const avisar = (frase: string) => console.log(`AVISO ${frase}`);
        // a mesma pasta que o `content.config.ts` lê
        const arquivos = semParar('não li as imagens dos artigos', () => arquivosDosArtigos(resolve(raiz, process.env.BLOG_PASTA ?? contrato.articlesDir)), () => new Map<string, string>());
        for (const artigo of semParar('não li as páginas do blog', () => (existsSync(blog) ? readdirSync(blog) : []), () => [])) {
          const md = join(blog, artigo, 'index.md');
          semParar(
            `/blog/${artigo}/index.md`,
            () => {
              if (!existsSync(md)) return;
              const texto = readFileSync(md, 'utf8');
              // qualquer erro ao achar as imagens deixa só as descrições delas
              const pronto = semParar(
                `/blog/${artigo}/index.md saiu sem as imagens`,
                () => trocarImagens(texto, readFileSync(join(blog, artigo, 'index.html'), 'utf8'), site, { artigo, arquivos }, avisar),
                () => semImagensMarcadas(texto),
              );
              writeFileSync(md, pronto);
            },
            () => undefined,
          );
        }
      },
    },
  };
}
