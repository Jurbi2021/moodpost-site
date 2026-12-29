// A página de erro do blog. A Cloudflare responde 404 com o `404.html` mais próximo do endereço pedido, subindo as
// pastas: para `/blog/qualquer-coisa/` ela procura `blog/404.html` antes de usar o `404.html` da raiz (que não muda).
// O Astro grava a página `src/pages/blog/404.astro` em `blog/404/index.html`; depois do build ela vira
// `blog/404.html`, e a pasta `blog/404/` some (assim `/blog/404/` não existe como página de 200).
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { trocarImagens } from './blog-md.ts';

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

/** No fim do build, o `.md` de cada artigo recebe o endereço das imagens que a página dele usa. */
export function markdownDoBlog() {
  let site = '';
  return {
    name: 'blog-markdown',
    hooks: {
      'astro:config:done': ({ config }: { config: { site?: string } }) => void (site = config.site ?? ''),
      'astro:build:done': ({ dir }: { dir: URL }) => {
        const blog = join(fileURLToPath(dir), 'blog');
        for (const nome of existsSync(blog) ? readdirSync(blog) : []) {
          const md = join(blog, nome, 'index.md');
          if (!existsSync(md)) continue;
          writeFileSync(md, trocarImagens(readFileSync(md, 'utf8'), readFileSync(join(blog, nome, 'index.html'), 'utf8'), site, `/blog/${nome}/index.md`));
        }
      },
    },
  };
}
