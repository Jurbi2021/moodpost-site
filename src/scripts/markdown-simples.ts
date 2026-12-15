// O mínimo de Markdown de que `docs/privacidade.md` precisa: títulos (#), parágrafos, listas (-), **negrito**
// e `código`. Tudo o mais fica como texto. O HTML é escapado antes, então o .md não injeta marcação.

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(s: string): string {
  return escapar(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])(app\.moodpost\.com\.br\/privacidade)/g, '$1<a href="https://$2">$2</a>')
    .replace(/(^|[\s(])(suporte@moodpost\.com\.br)/g, '$1<a href="mailto:$2">$2</a>');
}

/** A parte do texto que vale para a página: o que vem depois do primeiro `---` (antes dele está a nota do rascunho). */
export function corpoDaPagina(md: string): string {
  const i = md.search(/^---\s*$/m);
  return i === -1 ? md : md.slice(md.indexOf('\n', i) + 1);
}

export function paraHtml(md: string): { titulo: string; html: string } {
  const linhas = md.replace(/\r\n/g, '\n').split('\n');
  const saida: string[] = [];
  let titulo = '';
  let par: string[] = [];
  let lista: string[] = [];
  const fecharPar = () => {
    if (par.length) saida.push(`<p>${inline(par.join(' '))}</p>`);
    par = [];
  };
  const fecharLista = () => {
    if (lista.length) saida.push(`<ul>${lista.map((l) => `<li>${inline(l)}</li>`).join('')}</ul>`);
    lista = [];
  };
  for (const linha of linhas) {
    const t = linha.trim();
    const h = /^(#{1,3})\s+(.*)$/.exec(t);
    if (h) {
      fecharPar();
      fecharLista();
      if (h[1].length === 1) {
        if (!titulo) titulo = h[2];
        continue;
      }
      // os títulos da página: ## vira h1 (o do documento), ### vira h2
      const nivel = h[1].length === 2 ? 1 : 2;
      if (nivel === 1 && !titulo) titulo = h[2];
      saida.push(`<h${nivel}>${inline(h[2])}</h${nivel}>`);
    } else if (/^-\s+/.test(t)) {
      fecharPar();
      lista.push(t.replace(/^-\s+/, ''));
    } else if (t === '') {
      fecharPar();
      fecharLista();
    } else if (/^Última atualização:/.test(t)) {
      fecharPar();
      fecharLista();
      saida.push(`<p class="atualizacao">${inline(t)}</p>`);
    } else {
      fecharLista();
      par.push(t);
    }
  }
  fecharPar();
  fecharLista();
  return { titulo, html: saida.join('\n') };
}
