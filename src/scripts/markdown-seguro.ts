// O Markdown seguro do blog. O Sätteri (Astro 7) repassa HTML cru e links `javascript:` como estão, então o
// artigo passa por dois filtros: um na árvore do Markdown (MDAST) e outro, de rede de segurança, na do HTML (HAST).
//   - HTML cru (`<script>`, `<img onerror>`, comentários) é removido.
//   - Link só vale com http, https, âncora (#) ou caminho do site (começa com uma barra). O resto perde o link e fica o texto.
//   - Imagem só vale se for relativa à pasta do artigo (`./2-ab12cd34.webp`). Remota, com `..` ou com barra inicial é removida.
//   - Imagem por referência (`![alt][ref]`) não é aceita: some.
// Cada coisa removida é registrada em `ctx.data.seguro`, e o `conferir:blog` usa as mesmas regras para avisar.

/** O link é aceito? http, https, âncora ou caminho do site. */
export function ehLinkPermitido(url: string): boolean {
  // O navegador ignora espaços e controles dentro do esquema (`java\tscript:`); olha-se o texto sem eles.
  // eslint-disable-next-line no-control-regex
  const s = url.replace(/[\u0000-\u0020\u007f-\u009f]/g, '');
  if (!s) return false;
  if (s.startsWith('#')) return true;
  if (s.startsWith('/')) return !s.startsWith('//') && !s.startsWith('/\\');
  if (/^https?:\/\//i.test(s)) return URL.canParse(s);
  return false;
}

/** A imagem é aceita? Só o caminho relativo à pasta do artigo, sem `..`, sem esquema e sem barra inicial. */
export function ehImagemLocalPermitida(url: string): boolean {
  let s = url.trim();
  try {
    s = decodeURI(s);
  } catch {
    return false;
  }
  if (!s || /[\u0000-\u001f\u007f\\]/.test(s)) return false;
  if (s.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(s)) return false;
  const partes = s.replace(/^\.\//, '').split('/');
  return partes.every((p) => p !== '' && p !== '.' && p !== '..');
}

export interface RegistroDoSeguro {
  html: number;
  links: string[];
  imagens: string[];
}

type Ctx = {
  data: Record<string, unknown>;
  removeNode(n: unknown): void;
  replaceNode(n: unknown, novo: unknown): void;
  setProperty?(n: unknown, k: string, v: unknown): void;
};

function registro(ctx: Ctx): RegistroDoSeguro {
  const d = ctx.data as { seguro?: RegistroDoSeguro };
  return (d.seguro ??= { html: 0, links: [], imagens: [] });
}

/** O plugin de MDAST (a regra principal). */
export const mdastSeguro = {
  name: 'blog-markdown-seguro',
  html(_node: unknown, ctx: Ctx) {
    registro(ctx).html += 1;
    ctx.removeNode(_node);
  },
  link(node: { url: string; children: unknown[] }, ctx: Ctx) {
    if (ehLinkPermitido(node.url)) return;
    registro(ctx).links.push(node.url);
    ctx.replaceNode(node, node.children);
  },
  definition(node: { url: string }, ctx: Ctx) {
    if (ehLinkPermitido(node.url)) return;
    registro(ctx).links.push(node.url);
    ctx.removeNode(node);
  },
  image(node: { url: string }, ctx: Ctx) {
    if (ehImagemLocalPermitida(node.url)) return;
    registro(ctx).imagens.push(node.url);
    ctx.removeNode(node);
  },
  imageReference(node: { identifier?: string }, ctx: Ctx) {
    registro(ctx).imagens.push(`[${node.identifier ?? ''}]`);
    ctx.removeNode(node);
  },
};

/** O plugin de HAST (rede de segurança): nenhum `raw`, `href` ou `src` proibido chega à página. */
export const hastSeguro = {
  name: 'blog-html-seguro',
  raw(node: unknown, ctx: Ctx) {
    registro(ctx).html += 1;
    ctx.removeNode(node);
  },
  element: {
    filter: ['a', 'img', 'script', 'iframe', 'object', 'embed', 'style', 'link', 'meta', 'base', 'form'],
    visit(node: { tagName: string; properties?: Record<string, unknown> }, ctx: Ctx) {
      const props = node.properties ?? {};
      if (node.tagName === 'a') {
        const href = typeof props.href === 'string' ? props.href : '';
        if (href && !ehLinkPermitido(href)) ctx.setProperty?.(node, 'href', null);
        else if (/^https?:/i.test(href)) ctx.setProperty?.(node, 'rel', 'noopener noreferrer');
        return;
      }
      if (node.tagName === 'img') {
        const src = typeof props.src === 'string' ? props.src : '';
        if (src && !ehImagemLocalPermitida(src)) ctx.removeNode(node);
        return;
      }
      ctx.removeNode(node);
    },
  },
};

export interface AvisosDoMarkdown {
  html: boolean;
  links: string[];
  imagensRemotas: string[];
  imagensPorReferencia: number;
  imagensSemAlt: number;
  /** os caminhos das imagens da pasta citadas no texto (para conferir se o arquivo existe) */
  imagensLocais: string[];
}

/** Lê um texto Markdown e diz o que o filtro removeria. Usado pelo `conferir:blog` (sem montar a página). */
export function avisosDoMarkdown(corpo: string): AvisosDoMarkdown {
  // Tira os blocos de código, onde `<tag>` e URLs são só texto.
  const semCodigo = corpo.replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, '').replace(/`[^`\n]*`/g, '');
  const html = /<\/?[a-z][a-z0-9-]*(\s[^>]*)?>|<!--/i.test(semCodigo);
  const links: string[] = [];
  for (const m of semCodigo.matchAll(/(?<!!)\[[^\]]*\]\(\s*<?([^)\s>]*)>?[^)]*\)/g)) if (!ehLinkPermitido(m[1])) links.push(m[1]);
  for (const m of semCodigo.matchAll(/^\s{0,3}\[[^\]]+\]:\s*<?(\S+?)>?(?:\s.*)?$/gm)) if (!ehLinkPermitido(m[1])) links.push(m[1]);
  const imagensRemotas: string[] = [];
  const imagensLocais: string[] = [];
  let imagensSemAlt = 0;
  for (const m of semCodigo.matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]*)>?[^)]*\)/g)) {
    if (!ehImagemLocalPermitida(m[2])) {
      imagensRemotas.push(m[2]);
      continue;
    }
    imagensLocais.push(m[2]);
    if (!m[1].trim()) imagensSemAlt += 1;
  }
  const imagensPorReferencia = [...semCodigo.matchAll(/!\[[^\]]*\]\[[^\]]*\]/g)].length;
  return { html, links, imagensRemotas, imagensPorReferencia, imagensSemAlt, imagensLocais };
}
