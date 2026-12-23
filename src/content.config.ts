// A coleção do blog: `src/content/blog/<endereco>/index.md`, com as imagens na mesma pasta. O endereço é o nome da
// pasta. O contrato (campos, categorias, endereços reservados) está em `moodpost.json` e em `docs/blog.md`.
// Campo errado derruba o build, de propósito: o Moodpost valida o artigo antes de gravar.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import contrato from './../moodpost.json' with { type: 'json' };
import { criarEsquema, erroDeEndereco, errosDoContrato } from './scripts/blog-regras.ts';

const erros = errosDoContrato(contrato);
if (erros.length) throw new Error(erros.join('\n'));

// Só os testes trocam a pasta (BLOG_PASTA, em `npm run teste:blog`). Em produção vale a do contrato.
const pasta = process.env.BLOG_PASTA ?? contrato.articlesDir;

const blog = defineCollection({
  loader: glob({
    pattern: '*/index.md',
    base: `./${pasta}`,
    generateId: ({ entry }) => {
      const endereco = entry.split('/')[0];
      const erro = erroDeEndereco(endereco, contrato);
      if (erro) throw new Error(`${pasta}/${entry}: ${erro}`);
      return endereco;
    },
  }),
  schema: ({ image }) => criarEsquema(z, contrato, image()),
});

export const collections = { blog };
