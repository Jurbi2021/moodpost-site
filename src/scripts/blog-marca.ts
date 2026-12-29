// O "Entre nós" num arquivo só (docs/blog-visual.md): o nome, a frase, o autor, o rodapé e a aparência de cada
// categoria. O `moodpost.json` continua só com `id` e `name`; a cor, o desenho e a frase são do site.
// As cores são nomes de tokens de `src/styles/tokens.css`, sem o `--`.

const FRASE = 'O que postar, como e por quê.';
const APOIO = 'A rotina de quem planeja, publica e quer ver o conteúdo gerar resultado.';

export const BLOG = {
  nome: 'Entre nós',
  /** o nome dentro dos dois nodes da página inicial */
  nomeEmDuas: ['Entre', 'nós'],
  /** na página inicial, a frase de apoio e o texto ao lado dela */
  frase: FRASE,
  apoio: APOIO,
  /** para a busca, o compartilhamento e o RSS: as duas juntas */
  descricao: `${FRASE} ${APOIO}`,
  /** o `<title>` da página inicial, também no compartilhamento */
  titulo: 'Blog Entre nós: conteúdo e planejamento | Moodpost',
  nomeDoRss: 'Entre nós, o blog do Moodpost',
  autor: { nome: 'Jürgen', assinatura: 'criador do Moodpost', url: 'https://www.linkedin.com/in/jurgen-bergallo/' },
  rodape: 'O Moodpost chega em breve. Acompanhe por aqui.',
  redes: [
    { nome: 'Instagram', url: 'https://www.instagram.com/moodpost.oficial/' },
    { nome: 'Threads', url: 'https://www.threads.com/@moodpost.oficial' },
    { nome: 'LinkedIn', url: 'https://www.linkedin.com/company/moodpost/' },
  ],
} as const;

/** O fim do `<title>` dos artigos e das categorias: o nome do blog (desde 25/12/2026; antes, "| Moodpost"). */
export const tituloNoBlog = (titulo: string) => `${titulo} | ${BLOG.nome}`;

/** O Moodpost como organização, para o JSON-LD da página inicial do site e o `publisher` dos artigos. */
export const SITE = {
  endereco: 'https://moodpost.com.br/',
  nome: 'Moodpost',
  /** a descrição da página inicial, também o resumo do `llms.txt` */
  descricao: 'Um canvas por mês para reunir mídias, textos e PDFs, receber artes do Figma e propostas da sua IA pelo MCP e agendar seus posts. Em breve.',
  logo: '/apple-touch-icon.png',
} as const;

export interface AparenciaDaCategoria {
  /** o token da cor, sem o `--` */
  cor: string;
  /** a chave do desenho em `blog-desenhos-arte.ts` */
  desenho: string;
  /** a frase da página da categoria; sem ela, a página fica só com o nome */
  frase?: string;
}

const CATEGORIAS: Record<string, AparenciaDaCategoria> = {
  tendencias: { cor: 'type-text', desenho: 'tendencias', frase: 'O que está em alta, e como saber se serve para o seu perfil.' },
  'ideias-de-post': { cor: 'type-carousel', desenho: 'ideias-de-post', frase: 'Pautas e perguntas para quando a ideia não vem.' },
  formatos: { cor: 'type-image', desenho: 'formatos', frase: 'Carrossel, vídeo, texto, imagem: qual usar e como montar.' },
  'gestao-de-perfis': { cor: 'type-video', desenho: 'gestao-de-perfis', frase: 'Planejar, organizar e manter o ritmo.' },
  ferramentas: { cor: 'type-audio', desenho: 'ferramentas', frase: 'O que cada uma resolve, com os contras.' },
  novidades: { cor: 'type-link', desenho: 'novidades', frase: 'O que mudou no Moodpost.' },
};

/** Categoria nova no contrato, ainda sem desenho no site: a cor de destaque e o desenho de Ideias de post. */
export function aparenciaDaCategoria(id: string): AparenciaDaCategoria {
  return Object.hasOwn(CATEGORIAS, id) ? CATEGORIAS[id] : { cor: 'accent', desenho: 'ideias-de-post' };
}
