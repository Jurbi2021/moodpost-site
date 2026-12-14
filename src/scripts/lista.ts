// A lista lateral da Mídia e do Texto (docs/movimento.md, "A lista lateral"): três itens, e só o ativo
// fica aceso, com o corpo aberto. Quem decide o item ativo é a rolagem (camera.ts); aqui ficam a conta
// da fatia, os títulos virando botões e a troca de corpo. Sem a câmera nada disto roda, e o HTML fica
// com os três corpos abertos.

/** O item ativo numa pista: a leitura (de `inicio` a `fim`, em fração da pista) dividida em `n` fatias. */
export function fatia(fracao: number, inicio: number, fim: number, n: number): number {
  if (fim <= inicio) return 0;
  return Math.min(n - 1, Math.max(0, Math.floor(((fracao - inicio) / (fim - inicio)) * n)));
}

/** Transforma os títulos em botões. Devolve a função que acende um item. */
export function criarLista(cena: HTMLElement, escolher: (i: number) => void) {
  const coluna = cena.querySelector<HTMLElement>('[data-coluna]')!;
  const itens = [...coluna.querySelectorAll<HTMLElement>('[data-item]')];
  const botoes = itens.map((item, i) => {
    const titulo = item.querySelector<HTMLElement>('[data-titulo]')!;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.setAttribute('aria-controls', item.querySelector<HTMLElement>('[data-corpo]')!.id);
    botao.append(...titulo.childNodes);
    titulo.append(botao);
    botao.addEventListener('click', () => escolher(i));
    return botao;
  });
  const ativar = (ativo: number) => {
    itens.forEach((item, i) => item.toggleAttribute('data-ativo', i === ativo));
    botoes.forEach((b, i) => b.setAttribute('aria-expanded', String(i === ativo)));
  };
  ativar(0);
  coluna.dataset.lista = '';
  // as transições só valem depois do primeiro estado, para ele não animar ao carregar
  requestAnimationFrame(() => requestAnimationFrame(() => (coluna.dataset.pronto = '')));
  return { total: itens.length, ativar };
}
