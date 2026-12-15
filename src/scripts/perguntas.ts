// As perguntas de Formato dos Números (docs/movimento.md, "Os números"). As frases são as do app
// (src/core/questions.ts, lá); os números são de exemplo, e todo card leva a marca "Exemplo". Nenhuma
// frase cita canal, porque no app quem decide o canal é a barra de foco.

/** O nível do selo, como no app. Sem selo quando ainda não há posts para comparar. */
export type Nivel = 'sinal' | 'consistente' | null;

export interface Pergunta {
  id: string;
  titulo: string;
  /** a linha de baixo na lista do Trocar */
  linha: string;
  resposta: string;
  nivel: Nivel;
}

export const SELOS = {
  sinal: { texto: 'Há um sinal', acesas: 2 },
  consistente: { texto: 'Diferença consistente', acesas: 3 },
} as const;

const FRENTE_A_FRENTE = 'Os dois, frente a frente, numa comparação só';

// a ordem daqui é a ordem na lista
export const PERGUNTAS: Pergunta[] = [
  {
    id: 'tipo',
    titulo: 'Qual tipo de post vai melhor?',
    linha: 'O melhor contra os outros juntos, no mesmo canal',
    resposta: 'O carrossel: em 7 de cada 10 comparações, ele teve nota maior que os outros tipos.',
    nivel: 'sinal',
  },
  {
    id: 'trilha',
    titulo: 'Posts com trilha sonora vão melhor?',
    linha: 'Com e sem, no mesmo canal; só os posts feitos no Moodpost',
    resposta: 'São 5 posts com trilha e 14 sem trilha nos últimos 90 dias. Com 8 de cada, o Moodpost compara.',
    nivel: null,
  },
  {
    id: 'reels',
    titulo: 'Reels ou carrossel: qual vai melhor?',
    linha: FRENTE_A_FRENTE,
    resposta: 'Em 8 de cada 10 comparações, Carrossel teve nota maior que Reels.',
    nivel: 'consistente',
  },
  {
    id: 'carrossel',
    titulo: 'Carrossel ou imagem: qual vai melhor?',
    linha: FRENTE_A_FRENTE,
    resposta: 'Em 7 de cada 10 comparações, Carrossel teve nota maior que Imagem.',
    nivel: 'sinal',
  },
  {
    id: 'video',
    titulo: 'Vídeo ou imagem: qual vai melhor?',
    linha: FRENTE_A_FRENTE,
    resposta: 'São 3 posts em Vídeo e 9 posts em Imagem nos últimos 90 dias. Com 8 de cada, o Moodpost compara.',
    nivel: null,
  },
];

/** Os cards que a página mostra ao carregar, de cima para baixo. */
export const NA_TELA = ['carrossel', 'video'];

export const pergunta = (id: string) => PERGUNTAS.find((p) => p.id === id)!;

/** A lista do Trocar: as que não estão em nenhum card, para uma pergunta trocada poder voltar. */
export const naLista = (naTela: string[]) => PERGUNTAS.filter((p) => !naTela.includes(p.id));
