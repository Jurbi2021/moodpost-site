// O mergulho na capa (docs/movimento.md, "O blog", item 2). O CSS liga a passagem entre as páginas do blog
// (`@view-transition`); aqui, na hora de sair, ela só continua quando o destino é o artigo de um card com capa.
// A capa clicada recebe o nome `capa`, que a faixa do artigo já tem. Voltar abre direto.
interface Saida extends Event {
  viewTransition: { skipTransition(): void } | null;
  activation: { navigationType: string; entry: { url: string | null } | null } | null;
}

addEventListener('pageswap', (evento) => {
  const { viewTransition, activation } = evento as Saida;
  if (!viewTransition) return;
  const destino = activation?.navigationType === 'traverse' ? null : activation?.entry?.url;
  const link = destino ? [...document.querySelectorAll('a')].find((a) => a.href === destino && a.querySelector('.capa')) : undefined;
  if (!link) return viewTransition.skipTransition();
  // num artigo, a faixa dele larga o nome, para ficar um só na página
  document.querySelector<HTMLElement>('.faixa')?.style.setProperty('view-transition-name', 'none');
  link.querySelector<HTMLElement>('.capa')!.style.setProperty('view-transition-name', 'capa');
});

// a página que volta do cache do navegador volta limpa
addEventListener('pageshow', () => {
  for (const e of document.querySelectorAll<HTMLElement>('.capa, .faixa')) e.style.removeProperty('view-transition-name');
});
