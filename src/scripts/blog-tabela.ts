// A tabela do artigo (docs/blog-visual.md). O Markdown gera um `<table>` comum; aqui ele ganha uma caixa em volta,
// que faz a rolagem para o lado em tela estreita e deixa a tabela com a largura inteira. O `tabindex` fixo é o que
// deixa rolar pelo teclado, sem JavaScript. O alinhamento das colunas continua nas células, como veio.

interface Contexto {
  wrapNode(n: unknown, pai: unknown): void;
}

/** O plugin de HAST. Roda depois do filtro de segurança e só envolve o que ele deixou passar. */
export const hastTabela = {
  name: 'blog-tabela',
  element: {
    filter: ['table'],
    visit(no: unknown, ctx: Contexto) {
      ctx.wrapNode(no, {
        type: 'element',
        tagName: 'div',
        properties: { className: ['tabela'], role: 'region', ariaLabel: 'Tabela', tabIndex: 0 },
        children: [],
      });
    },
  },
};
