// A conferência dos artigos (o motor do `npm run conferir:blog`). Só é ERRO o que quebraria a página ou deixaria o
// artigo ambíguo: campo, endereço, categoria, arquivo citado que não existe, `moodpostId` repetido. O resto é AVISO,
// porque um erro aqui para o site inteiro (o build não roda, e nenhum artigo novo vai ao ar).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { parse as lerYaml } from 'yaml';
import { z } from 'astro/zod';
import { camposLongosDemais, criarEsquema, erroDeEndereco, errosDoContrato, type Contrato } from './blog-regras.ts';
import { avisosDoMarkdown } from './markdown-seguro.ts';
import { errosDosRedirecionamentos } from './blog-redirects.ts';
import { contarNotas } from './blog-nota.ts';

export const IMAGEM_GRANDE = 5 * 1024 * 1024;
const EXTENSOES_DE_IMAGEM = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg']);

export interface Resultado {
  erros: string[];
  avisos: string[];
  artigos: number;
}

/** Separa o front matter (entre os `---`) do texto. Devolve null se o arquivo não começa com ele. */
export function separarFrontMatter(texto: string): { frontMatter: string; corpo: string } | null {
  const m = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/.exec(texto);
  return m ? { frontMatter: m[1], corpo: m[2] } : null;
}

export function conferirBlog(raiz: string, contrato: Contrato, pasta = contrato.articlesDir, arquivoDeRedirects = contrato.redirectsFile): Resultado {
  const erros: string[] = [];
  const avisos: string[] = [];
  for (const e of errosDoContrato(contrato)) erros.push(e);
  if (erros.length) return { erros, avisos, artigos: 0 };

  const base = join(raiz, pasta);
  const existentes = new Set<string>();
  const esquema = criarEsquema(z, contrato, z.string());
  const ids = new Map<string, string>();
  let artigos = 0;

  for (const nome of existsSync(base) ? readdirSync(base).sort() : []) {
    const dir = join(base, nome);
    if (!statSync(dir).isDirectory()) {
      if (!nome.startsWith('.')) avisos.push(`${pasta}/${nome}: arquivo solto, fora de uma pasta de artigo. Ele é ignorado.`);
      continue;
    }
    const quem = `${pasta}/${nome}`;
    const erroEndereco = erroDeEndereco(nome, contrato);
    if (erroEndereco) erros.push(`${quem}: ${erroEndereco}`);

    const arquivo = join(dir, 'index.md');
    if (!existsSync(arquivo)) {
      erros.push(`${quem}: falta o index.md (o artigo é sempre um arquivo .md).`);
      continue;
    }
    artigos += 1;
    existentes.add(nome);

    const arquivos = readdirSync(dir);
    for (const f of arquivos) {
      const ext = extname(f).toLowerCase();
      if (f === 'index.md') continue;
      if (EXTENSOES_DE_IMAGEM.has(ext)) {
        if (statSync(join(dir, f)).size > IMAGEM_GRANDE) avisos.push(`${quem}/${f}: a imagem passa de 5 MB. Reduza antes de gravar.`);
      } else if (!f.startsWith('.')) {
        avisos.push(`${quem}/${f}: arquivo que não é imagem nem o index.md. Ele não entra na página.`);
      }
    }

    const partes = separarFrontMatter(readFileSync(arquivo, 'utf8'));
    if (!partes) {
      erros.push(`${quem}/index.md: o arquivo precisa começar com o front matter entre duas linhas "---".`);
      continue;
    }
    let dados: unknown;
    try {
      dados = lerYaml(partes.frontMatter);
    } catch (e) {
      erros.push(`${quem}/index.md: o front matter não é um YAML válido (${(e as Error).message.split('\n')[0]}).`);
      continue;
    }
    for (const l of camposLongosDemais(dados)) {
      avisos.push(`${quem}/index.md: "${l.campo}" tem ${l.tamanho} caracteres, e o recomendado é até ${l.limite}. O texto vai ao ar inteiro, mas buscadores e redes podem cortá-lo.`);
    }
    const lido = esquema.safeParse(dados ?? {});
    if (!lido.success) {
      for (const i of lido.error.issues) {
        const campo = i.path.length ? `"${i.path.join('.')}": ` : '';
        erros.push(`${quem}/index.md: ${campo}${i.code === 'unrecognized_keys' ? `campo desconhecido (${(i as { keys?: string[] }).keys?.join(', ')}).` : i.message}`);
      }
    } else {
      const d = lido.data as { cover?: string; coverAlt?: string; moodpostId?: string };
      if (d.cover !== undefined) {
        if (typeof d.cover !== 'string' || /^([a-z][a-z0-9+.-]*:|\/|\\)/i.test(d.cover) || d.cover.split('/').includes('..')) {
          erros.push(`${quem}/index.md: "cover" tem de ser uma imagem da própria pasta (por exemplo, ./capa.png).`);
        } else if (!existsSync(join(dir, d.cover))) {
          erros.push(`${quem}/index.md: "cover" aponta para ${d.cover}, que não existe na pasta.`);
        }
        if (d.coverAlt === undefined) avisos.push(`${quem}/index.md: a capa não tem "coverAlt" (texto alternativo). Ela sai sem descrição.`);
      }
      if (d.moodpostId) {
        const outro = ids.get(d.moodpostId);
        if (outro) erros.push(`${quem}/index.md: o moodpostId "${d.moodpostId}" também está em "${outro}". O artigo ficaria ambíguo.`);
        else ids.set(d.moodpostId, nome);
      }
    }

    const a = avisosDoMarkdown(partes.corpo);
    for (const img of a.imagensLocais) {
      let caminho = img;
      try {
        caminho = decodeURI(img);
      } catch {
        // caminho com % solto: confere como veio
      }
      if (!existsSync(join(dir, caminho))) erros.push(`${quem}/index.md: o texto cita a imagem ${img}, que não existe na pasta.`);
    }
    if (a.imagensSemAlt) avisos.push(`${quem}/index.md: ${a.imagensSemAlt} imagem(ns) sem texto alternativo. Ela(s) sai(em) com alt="".`);
    if (a.imagensRemotas.length) avisos.push(`${quem}/index.md: imagem fora da pasta (${a.imagensRemotas.join(', ')}). Ela é removida da página.`);
    if (a.imagensPorReferencia) avisos.push(`${quem}/index.md: imagem por referência não é aceita. Ela é removida da página.`);
    if (a.html) avisos.push(`${quem}/index.md: o texto tem HTML cru. Ele é removido da página.`);
    const notas = contarNotas(partes.corpo);
    if (notas > 2) avisos.push(`${quem}/index.md: ${notas} notas "No Moodpost". O recomendado é até duas por artigo.`);
    if (a.links.length) avisos.push(`${quem}/index.md: link não aceito (${a.links.join(', ')}). Só valem http, https, âncora e caminho do site. O link é removido e o texto fica.`);
  }

  conferirRedirecionamentos(raiz, arquivoDeRedirects, existentes, contrato, erros);
  return { erros, avisos, artigos };
}

function conferirRedirecionamentos(raiz: string, arquivo: string, existentes: ReadonlySet<string>, contrato: Contrato, erros: string[]): void {
  const caminho = join(raiz, arquivo);
  if (!existsSync(caminho)) {
    erros.push(`${arquivo}: o arquivo de redirecionamentos não existe. Crie-o com {}, porque o Worker o importa.`);
    return;
  }
  let mapa: unknown;
  try {
    mapa = JSON.parse(readFileSync(caminho, 'utf8'));
  } catch (e) {
    erros.push(`${arquivo}: não é um JSON válido (${(e as Error).message}).`);
    return;
  }
  erros.push(...errosDosRedirecionamentos(mapa, existentes, contrato, arquivo));
}
