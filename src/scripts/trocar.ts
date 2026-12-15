// O Trocar da pergunta (docs/movimento.md, "Os números"): o botão do card abre a lista do catálogo, e
// Usar troca a pergunta e a resposta. Não depende da câmera: funciona também com movimento reduzido e em
// tela estreita. Quem anima é o CSS (cenas.css). Sem JavaScript o botão não aparece.

import { SELOS, naLista, pergunta, type Pergunta } from './perguntas.ts';

const sec = document.getElementById('numeros');
const cards = sec ? [...sec.querySelectorAll<HTMLElement>('[data-pergunta]')] : [];

interface Card {
  el: HTMLElement;
  botao: HTMLButtonElement;
  lista: HTMLElement;
  itens: HTMLElement;
}

let aberto: Card | null = null;

const criar = (tag: string, classe: string, texto = '') => {
  const el = document.createElement(tag);
  el.className = classe;
  el.textContent = texto;
  return el;
};

/** `focar`: devolve o foco ao Trocar (sem mexer na rolagem). */
function fechar(focar: boolean) {
  if (!aberto) return;
  const { el, botao } = aberto;
  aberto = null;
  if (focar) botao.focus({ preventScroll: true });
  el.removeAttribute('data-aberta');
  el.parentElement!.style.zIndex = '';
  botao.setAttribute('aria-expanded', 'false');
}

function abrir(c: Card) {
  fechar(false);
  const naTela = cards.map((el) => el.dataset.pergunta!);
  c.itens.replaceChildren(
    ...naLista(naTela).map((p) => {
      const item = criar('div', 'catalogo-item');
      const texto = criar('div', 'catalogo-texto');
      texto.append(criar('div', 'catalogo-titulo', p.titulo), criar('div', 'catalogo-linha', p.linha));
      const usar = criar('button', 'botao-card', 'Usar') as HTMLButtonElement;
      usar.type = 'button';
      usar.setAttribute('aria-label', `Usar: ${p.titulo}`);
      usar.addEventListener('click', () => {
        trocar(c, p);
        fechar(true);
      });
      item.append(texto, usar);
      return item;
    }),
  );
  aberto = c;
  c.el.setAttribute('data-aberta', '');
  c.el.parentElement!.style.zIndex = '9'; // por cima do card de baixo
  c.botao.setAttribute('aria-expanded', 'true');
  c.itens.querySelector('button')!.focus({ preventScroll: true });
}

function trocar(c: Card, p: Pergunta) {
  const q = (s: string) => c.el.querySelector<HTMLElement>(s)!;
  c.el.dataset.pergunta = p.id;
  q('[data-titulo-pergunta]').textContent = p.titulo;
  q('[data-resposta]').textContent = p.resposta;
  const selo = p.nivel ? SELOS[p.nivel] : null;
  const nivel = q('[data-nivel]');
  nivel.hidden = !selo;
  q('[data-selo-texto]').textContent = selo?.texto ?? '';
  nivel.querySelectorAll('.bolinhas i').forEach((b, i) => b.toggleAttribute('data-acesa', !!selo && i < selo.acesas));
  c.botao.setAttribute('aria-label', `Trocar a pergunta: ${p.titulo}`);
  // a pergunta e a resposta novas entram de novo (Estalo)
  const troca = c.el.querySelectorAll<HTMLElement>('[data-troca]');
  troca.forEach((el) => el.removeAttribute('data-entrou'));
  void c.el.offsetWidth;
  troca.forEach((el) => el.setAttribute('data-entrou', ''));
}

cards.forEach((el, i) => {
  const botao = el.querySelector<HTMLButtonElement>('[data-trocar]')!;
  const lista = criar('div', 'numeros-card catalogo');
  lista.id = `catalogo-${i}`;
  lista.setAttribute('role', 'dialog');
  lista.setAttribute('aria-labelledby', `catalogo-${i}-titulo`);
  const cabeca = criar('div', 'catalogo-cabeca');
  const titulo = criar('div', 'catalogo-nome', 'Trocar a pergunta');
  titulo.id = `catalogo-${i}-titulo`;
  cabeca.append(titulo, criar('div', 'catalogo-linha', 'As perguntas de Formato.'));
  const itens = criar('div', 'catalogo-itens');
  lista.append(cabeca, itens);
  el.append(lista);

  const c: Card = { el, botao, lista, itens };
  botao.hidden = false;
  botao.setAttribute('aria-haspopup', 'dialog');
  botao.setAttribute('aria-expanded', 'false');
  botao.setAttribute('aria-controls', lista.id);
  botao.setAttribute('aria-label', `Trocar a pergunta: ${pergunta(el.dataset.pergunta!).titulo}`);
  botao.addEventListener('click', () => (aberto === c ? fechar(true) : abrir(c)));

  // o Tab que sairia da lista (depois do último Usar, ou antes do primeiro) fecha e volta ao Trocar
  lista.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Tab') return;
    const usar = [...itens.querySelectorAll('button')];
    if (document.activeElement !== (ev.shiftKey ? usar[0] : usar[usar.length - 1])) return;
    ev.preventDefault();
    fechar(true);
  });
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') fechar(true);
});
// clique fora: o foco volta ao Trocar, menos quando a pessoa clicou em outro controle ou fora da seção
document.addEventListener('click', (ev) => {
  if (!aberto) return;
  const alvo = ev.target as Element;
  if (aberto.lista.contains(alvo) || aberto.botao.contains(alvo)) return;
  fechar(sec!.contains(alvo) && !alvo.closest('a[href], button, input, textarea'));
});
