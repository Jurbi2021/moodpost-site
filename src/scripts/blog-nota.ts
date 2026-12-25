// A nota "No Moodpost" (docs/blog-visual.md). O Moodpost envia um parágrafo comum, que começa com "No Moodpost:"
// ou "No Moodpost," (em negrito ou não); aqui ele vira um `aside` ligado ao parágrafo de cima. Só vale parágrafo solto: dentro de
// lista ou citação, fica como está.

export const NOME_DA_NOTA = 'No Moodpost';
/** o começo do parágrafo no texto já sem marcação */
const COMECO = /^\s*No Moodpost\s*[:,]\s*/;
/** o mesmo, no Markdown, com ou sem negrito e itálico em volta */
const COMECO_NO_MARKDOWN = /^ {0,3}[*_]{0,3}No Moodpost\s*[*_]{0,3}\s*[:,]/;

/** Os blocos do Markdown, fora dos blocos de código. Um título também encerra o bloco. */
function blocos(markdown: string): string[] {
  return markdown
    .replace(/\r\n/g, '\n')
    .replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, '')
    .replace(/^( {0,3}#{1,6}[ \t].*)$/gm, '$1\n')
    .split(/\n[ \t]*\n/);
}
const ehBlocoDeNota = (bloco: string) => COMECO_NO_MARKDOWN.test(bloco.replace(/^\n+/, ''));

export const contarNotas = (markdown: string) => blocos(markdown).filter(ehBlocoDeNota).length;
/** O texto sem as notas, para a descrição automática não começar por uma. */
export const semNotas = (markdown: string) => blocos(markdown).filter((b) => !ehBlocoDeNota(b)).join('\n\n');

// ---- A árvore do HTML ----

interface No {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: No[];
}
interface Contexto {
  textContent(n: unknown): string;
  removeNode(n: unknown): void;
  replaceNode(n: unknown, novo: unknown): void;
  wrapNode(n: unknown, pai: unknown): void;
}

const el = (tagName: string, properties: Record<string, unknown>, children: No[] = []): No => ({ type: 'element', tagName, properties, children });
const texto = (value: string): No => ({ type: 'text', value });
/** desenhos fixos, escritos aqui: nada do artigo entra neles */
const desenho = (value: string): No => ({ type: 'raw', value });

// Na margem, a linha é esticada do parágrafo até a nota; as portas são do CSS. Embaixo do parágrafo, ela desce.
const FIO_DA_MARGEM = '<svg class="fio-margem" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"><path d="M0 0 C57 0 41 100 100 100" vector-effect="non-scaling-stroke"/></svg>';
const FIO_DE_BAIXO = '<svg class="fio-baixo" aria-hidden="true" width="40" height="64" viewBox="0 0 40 64" fill="none"><path pathLength="1" d="M8 7 C8 40 10 44 33 44"/><circle cx="8" cy="8" r="5"/></svg>';
const MARCA = '<svg class="nota-marca" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="2.5" y="2.5" width="19" height="19" rx="6"/><circle cx="16" cy="8" r="2.6"/><path d="M6.5 16.5l3.5-4 3 3 2-2 2.5 3"/></svg>';

/** Uma cópia dos nós sem os primeiros `n` caracteres de texto; o que fica vazio por causa disso some. */
function semOComeco(nos: No[], n: number): No[] {
  let resta = n;
  const andar = (lista: No[]): No[] =>
    lista.flatMap((no) => {
      if (no.type === 'text') {
        const corte = Math.min(resta, no.value!.length);
        resta -= corte;
        const sobra = no.value!.slice(corte);
        return sobra ? [texto(sobra)] : [];
      }
      if (no.type !== 'element') return [];
      const antes = resta;
      const filhos = andar([...(no.children ?? [])]);
      if (antes > resta && filhos.length === 0) return [];
      return [el(no.tagName!, { ...no.properties }, filhos)];
    });
  return andar(nos);
}

/**
 * A primeira letra do texto da nota em maiúscula ("é" vira "É"), mesmo dentro de negrito, itálico ou link. Só muda
 * quando o texto começa por uma letra, e nunca dentro de código. Muda os nós que recebe (são cópias de `semOComeco`).
 */
export function maiusculaNoComeco(nos: No[]): No[] {
  const achar = (lista: No[]): 'feito' | 'parar' | null => {
    for (const no of lista) {
      if (no.type === 'text') {
        if (!no.value) continue;
        const primeira = String.fromCodePoint(no.value.codePointAt(0)!);
        if (/^\p{L}$/u.test(primeira)) no.value = primeira.toLocaleUpperCase('pt-BR') + no.value.slice(primeira.length);
        return 'feito';
      }
      if (no.type !== 'element') continue;
      if (no.tagName === 'code') return 'parar';
      // um elemento sem filhos (uma imagem, uma quebra) já é o começo: o texto não começa por letra
      if (!no.children?.length) return 'parar';
      const r = achar(no.children);
      if (r) return r;
    }
    return null;
  };
  achar(nos);
  return nos;
}

function aside(conteudo: No[], ligada: boolean): No {
  return el('aside', { className: ligada ? ['nota'] : ['nota', 'solta'], ariaLabel: NOME_DA_NOTA }, [
    ...(ligada ? [desenho(FIO_DA_MARGEM), desenho(FIO_DE_BAIXO)] : []),
    el('p', { className: ['nota-titulo'] }, [desenho(MARCA), texto(NOME_DA_NOTA)]),
    el('p', { className: ['nota-texto'] }, conteudo),
  ]);
}

/** O plugin de HAST. Roda depois do filtro de segurança e só reorganiza o que ele deixou passar. */
export const hastNota = {
  name: 'blog-nota',
  after(raiz: { children: readonly unknown[] }, ctx: Contexto) {
    const elementos = (raiz.children as No[]).filter((n) => n.type === 'element');
    let ancora: { p: No; notas: No[] } | null = null;
    const grupos: { p: No; notas: No[] }[] = [];
    let anterior: No | null = null;
    for (const no of elementos) {
      const inicio = no.tagName === 'p' ? COMECO.exec(ctx.textContent(no)) : null;
      const conteudo = inicio ? maiusculaNoComeco(semOComeco([...(no.children ?? [])], inicio[0].length)) : [];
      if (!inicio || conteudo.length === 0) {
        ancora = null;
        anterior = no;
        continue;
      }
      if (!ancora && anterior?.tagName === 'p') {
        ancora = { p: anterior, notas: [] };
        grupos.push(ancora);
      }
      if (ancora) {
        ancora.notas.push(aside(conteudo, true));
        ctx.removeNode(no);
      } else ctx.replaceNode(no, aside(conteudo, false));
      anterior = null;
    }
    for (const g of grupos) ctx.wrapNode(g.p, el('div', { className: ['com-nota'] }, g.notas));
  },
};

// ---- A margem ----

/** Quanto cada nota desce para não encostar na de cima. `topo` é onde ela nasceria, ao lado do parágrafo dela. */
export function empurroes(notas: { topo: number; altura: number }[], folga = 16): number[] {
  let fim = -Infinity;
  return notas.map(({ topo, altura }) => {
    const desce = Math.max(0, Math.ceil(fim + folga - topo));
    fim = topo + desce + altura;
    return desce;
  });
}
