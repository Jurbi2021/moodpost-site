// As conexões das seções presas aos nodes (docs/movimento.md, item 3 e "O Post"): cada linha é calculada
// a partir da posição real das portas, medida na tela, e acompanha o node quando ele entra, se move ou
// muda de tamanho. A da abertura é de ponta.ts (ela tem a ponta que a pessoa segura), com as mesmas contas
// (conexao.ts). Vale com e sem a câmera. Com movimento reduzido não há laço: a linha é desenhada quando
// o tamanho muda.

import { caminhoComDesvio, caminhoConexao, caminhoVertical, type Ponto } from './conexao.ts';
import { composicaoCelular, desenhoAtual } from './modo.ts';

const celular = composicaoCelular();
const DES = desenhoAtual();

interface Caixa {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** a caixa de um elemento da cena, em pixels do desenho */
type Medir = (seletor: string) => Caixa | null;
type Ligacoes = Record<string, (m: Medir) => string | null>;

const meio = (c: Caixa): Ponto => ({ x: c.x + c.w / 2, y: c.y + c.h / 2 });
/** o meio de uma borda da caixa: 0 é a esquerda (ou o topo), 1 é a direita (ou a base) */
const borda = (c: Caixa, fx: number, fy: number): Ponto => ({ x: c.x + c.w * fx, y: c.y + c.h * fy });

const saida = (nome: string) => `[data-porta-saida="${nome}"]`;
const entrada = (bloco: string) => `${bloco} [data-porta-entrada]`;

/** de porta a porta */
const portas = (m: Medir, de: string, para: string): string | null => {
  const a = m(de);
  const b = m(para);
  // no celular os nodes ficam a poucos pixels um do outro: as alças são curtas
  return a && b ? caminhoConexao(meio(a), meio(b), 0, celular ? 14 : undefined) : null;
};

const DESVIO = { lado: 10, baixo: 125 }; // a folga da linha em volta do Texto IA

/** seção > valor de data-linha > como traçar */
const CENAS: Record<string, Ligacoes> = {
  post: {
    imagem: (m) => portas(m, saida('imagem'), entrada('[data-no-post]')),
    texto: (m) => portas(m, saida('texto'), entrada('[data-no-post]')),
  },
  criar: {
    'texto-ia': (m) => portas(m, saida('ideia'), '[data-porta-entrada="texto-ia"]'),
    'imagem-ia': (m) => {
      // no celular os dois nodes de IA ficam empilhados, e a linha é direta
      if (celular) return portas(m, saida('ideia'), '[data-porta-entrada="imagem-ia"]');
      const a = m(saida('ideia'));
      const b = m('[data-porta-entrada="imagem-ia"]');
      const no = m('[data-texto-ia]');
      if (!a || !b || !no) return null;
      return caminhoComDesvio(meio(a), { x: no.x + no.w + DESVIO.lado, y: no.y + no.h + DESVIO.baixo }, meio(b));
    },
  },
  // as pontilhadas não têm porta nas duas pontas: prendem no meio da borda das caixas
  'de-fora': {
    chat: (m) => {
      const a = m('[data-passo="chat"]');
      const b = m('[data-passo="pedido"]');
      return a && b ? caminhoVertical(borda(a, 0.5, 1), borda(b, 0.5, 0)) : null;
    },
    plugin: (m) => {
      const a = m('[data-passo="plugin"]');
      const b = m('[data-passo="no"]');
      if (a && b && celular) return caminhoVertical(borda(a, 0.5, 1), borda(b, 0.5, 0)); // o node entra embaixo do plugin
      return a && b ? caminhoConexao(borda(a, 1, 0.5), borda(b, 0, 0.5)) : null;
    },
  },
};

const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const desenhos = new Map<string, () => void>();

/** Redesenha as linhas de uma seção já (antes de alguém as ler). */
export const desenharConexoes = (id: string) => desenhos.get(id)?.();

for (const [id, ligacoes] of Object.entries(CENAS)) {
  const cena = document.querySelector<HTMLElement>(`#${id} .cena`);
  if (!cena) continue;
  // cada composição tem o seu conjunto de linhas (a outra só serve a quem está sem JavaScript)
  cena.querySelector(celular ? '.linhas-largo' : '.linhas-cel')?.remove();

  const desenhar = () => {
    // no mergulho o node cresce, e a linha (que já está saindo) fica onde estava
    if (cena.classList.contains('mergulhando')) return;
    const r = cena.getBoundingClientRect();
    const u = r.width / DES.w;
    if (!u) return;
    const medir: Medir = (seletor) => {
      const c = cena.querySelector(seletor)?.getBoundingClientRect();
      // sem largura: a ilustração não está na tela (tela estreita)
      return c?.width ? { x: (c.left - r.left) / u, y: (c.top - r.top) / u, w: c.width / u, h: c.height / u } : null;
    };
    for (const [nome, tracar] of Object.entries(ligacoes)) {
      const linha = cena.querySelector<SVGPathElement>(`path[data-linha="${nome}"]`);
      const d = tracar(medir);
      if (!linha || !d || linha.getAttribute('d') === d) continue;
      linha.setAttribute('d', d);
      // a pontilhada nasce por uma máscara com o mesmo caminho (defora.ts, mascarar)
      const mascara = linha.getAttribute('mask');
      if (mascara) linha.ownerSVGElement!.querySelector(`${mascara.slice(4, -1)} path`)?.setAttribute('d', d);
      linha.dispatchEvent(new CustomEvent('redesenhada'));
    }
  };
  desenhos.set(id, desenhar);

  const tamanhos = new ResizeObserver(desenhar);
  for (const el of [cena, ...cena.children]) if (!(el instanceof SVGElement)) tamanhos.observe(el);
  document.fonts?.ready.then(desenhar);
  desenhar();

  // um laço só com a seção à vista: acompanha a entrada e o deslocamento dos nodes
  if (reduzido) continue;
  let quadro = 0;
  const laco = () => {
    desenhar();
    quadro = requestAnimationFrame(laco);
  };
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(quadro);
    if (e.isIntersecting) laco();
  }).observe(cena);
}
