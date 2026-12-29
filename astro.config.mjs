import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { mdastSeguro, hastSeguro } from './src/scripts/markdown-seguro.ts';
import { hastNota } from './src/scripts/blog-nota.ts';
import { hastTabela } from './src/scripts/blog-tabela.ts';
import { paginaDeErroDoBlog, markdownDoBlog } from './src/scripts/integracao-blog.ts';

// Site estático: o HTML sai pronto e o JavaScript só entra onde houver movimento.
export default defineConfig({
  output: 'static',
  site: 'https://moodpost.com.br',
  // Barra final fixa em todos os endereços (a `/privacidade/`, o `/blog/`, o canonical e o sitemap).
  trailingSlash: 'always',
  // `/blog/404/` vira `blog/404.html` depois do build: a página de erro dos endereços do blog (ver o arquivo).
  integrations: [paginaDeErroDoBlog(), markdownDoBlog()],
  markdown: {
    // O Markdown do blog: o texto sai como foi escrito (sem pontuação automática, que troca `--` por traço e
    // muda as aspas), sem HTML cru e só com os links e as imagens que o `markdown-seguro.ts` aceita.
    processor: satteri({
      features: { smartPunctuation: false },
      mdastPlugins: [mdastSeguro],
      // a nota vem depois: ela só reorganiza o que o filtro deixou passar
      hastPlugins: [hastSeguro, hastNota, hastTabela],
    }),
  },
});
