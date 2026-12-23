// O "Entre nós" num arquivo só (docs/blog-visual.md): o nome, a frase, o autor, o rodapé e a aparência de cada
// categoria. O `moodpost.json` continua só com `id` e `name`; a cor, o desenho e a frase são do site.
// As cores são nomes de tokens de `src/styles/tokens.css`, sem o `--`.

export const BLOG = {
  nome: 'Entre nós',
  /** o nome dentro dos dois nodes da página inicial */
  nomeEmDuas: ['Entre', 'nós'],
  frase: 'O que postar, como e por quê.',
  descricao: 'Tendências, formatos e ideias de post para quem cria conteúdo para redes sociais.',
  /** o `<title>` da página inicial e o nome do RSS */
  titulo: 'Entre nós, o blog do Moodpost',
  autor: { nome: 'Jürgen', assinatura: 'criador do Moodpost', url: 'https://www.linkedin.com/in/jurgen-bergallo/' },
  rodape: 'O Moodpost chega em breve. Acompanhe por aqui.',
  redes: [
    { nome: 'Instagram', url: 'https://www.instagram.com/moodpost.oficial/' },
    { nome: 'Threads', url: 'https://www.threads.com/@moodpost.oficial' },
    { nome: 'LinkedIn', url: 'https://www.linkedin.com/company/moodpost/' },
  ],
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
