O Moody, o assistente do Moodpost (D158): o rosto, o botão do cabeçalho, o painel no canvas e o lugar dele no painel "Hoje" da home. Tela de referência: `design/telas/moody.dc.html` (as regras da lista de nomes também estão em `design/telas/sugestoes.dc.html`).

## O rosto

Um SVG desenhado no código, sem arquivo de imagem, num `viewBox` de 88 por 50 (de `4 -2` a `92 48`), com a cabeça no centro. O traço é de 2,2, com pontas redondas, menos nas portas (1,6) e na boca em "o" (2).

- **Cabeça.** Círculo em `cx 48`, `cy 24`, raio 14,5, fundo `surface`, borda `text`.
- **Portas.** Duas, em `cx 33,5` e `cx 62,5`, `cy 24`, raio 3,2, cheias de `accent`, com traço de 1,6. São os ombros, onde os braços se prendem. As portas das pontas também têm traço de 1,6.
- **Braços.** Quatro curvas, duas de cada lado, que saem das portas, em `accent`. As poses estão abaixo.
- **Olhos e boca.** Em `text`. Olhos em `cx 43` e `cx 53`, `cy 22`; boca em `cy 29`.
- **Tudo em ordem.** Cabeça, portas e braços em `border-strong`, olhos e boca em `text-muted`.

| Expressão | Quando | Braços (esquerda de cima, esquerda de baixo, direita de cima, direita de baixo) | Olhos e boca |
| --- | --- | --- | --- |
| Por perto | Aberto, sem nada ainda | `M33.5 24 C25 24 22 9 12 8`, `M33.5 24 C25 24 22 39 12 40`, `M62.5 24 C71 24 74 9 84 8`, `M62.5 24 C71 24 74 39 84 40` | Pontos de raio 2,2; sorriso pequeno |
| Achou algo | Tem sugestões esperando | Como Por perto, mas o direito de cima sobe: `M62.5 24 C72 24 76 8 86 3`, com uma porta acesa na ponta (`cx 86`, `cy 3`, raio 2,6, `accent`) | Pontos olhando para o braço levantado (1 unidade à direita); boca em "o" |
| Aceito | Por 2 segundos depois de um Aceitar, e volta | Os dois de cima sobem e os de baixo se juntam a eles: `M33.5 24 C24 24 18 14 16 3` e `M62.5 24 C72 24 78 14 80 3`, com portas vazias nas pontas (`surface`, borda `accent`) | Olhos em arco para cima; sorriso grande |
| Tudo em ordem | Nada a sugerir no mês | Retos: `M33.5 24 C25 24 18 24 8 24` e `M62.5 24 C71 24 78 24 88 24` | Olhos fechados em traço; boca reta |

As quatro poses têm o mesmo número de pontos em cada curva, para a troca animar de uma para outra.

**Tamanhos.** No painel do Moody, 40px de altura; no painel "Hoje", 44px. Abaixo de 28px (o botão do cabeçalho usa 22px), os braços viram dois traços curtos e retos dos dois lados (`viewBox` de `18 4 60 40`) e a expressão fica só no rosto e na cor das portas. O rosto é decorativo (`aria-hidden`): quem dá o sentido é o texto ao lado.

## O botão no cabeçalho

No cabeçalho do mês, à esquerda do controle Canvas e Calendário, só com o canvas aberto (não aparece no calendário nem num mês sem canvas): o rosto pequeno e "Moody", com `radius-md`, borda `border` e 32px de altura. Mostra Achou algo ou Tudo em ordem, sem número nem balão. Com o painel aberto, fica em `surface-2`, como os outros botões ligados. Rótulo: "Abrir o Moody" ou "Fechar o Moody". Nunca pisca.

## O painel no canvas

A moldura é a do painel do post (`PostPanel.md`): o mesmo lugar, do mesmo lado (D154), o mesmo tamanho, a mesma entrada e saída. Abrir o Moody fecha o painel do post e mantém a seleção; quando um painel (post, IA, Ajuste ou Mix) abre, o Moody fecha, e o Desfazer dele acaba. Trocar um pelo outro não repete a entrada. Esc fecha o Moody depois de tudo o que é mais interno (rascunho e modo de comentário, Selo, busca e janelas), inclusive com o foco ainda no botão do cabeçalho.

- **Cabeçalho.** "Moody" e o botão de fechar.
- **A fala.** O rosto (40px) e uma frase em `body`: "Achei 4 nomes para sugerir em dezembro. Os nomes que você escolheu ficam como estão."
- **A seção.** Rótulo `overline` com o nome da habilidade ("NOMES"). Cada habilidade nova ganha a sua seção.
- **O item.** O ícone do tipo; o nome de antes riscado, em `text-muted`; o novo, em `body` e peso 450; a origem, em `caption` e `text-muted`; "Aceitar" (secundário, pequeno) e "Recusar" (fantasma, pequeno, `Button.md`). O item guarda só o node, o nome de antes, o novo e a origem, sem depender da regra que o fez, para outra fonte (uma IA, D158) caber na mesma lista. Aceito: o nome novo, "era Post #2", "Aceito" e "Desfazer". Desfeito, o item volta a ter Aceitar e Recusar; se o nome mudou depois, o Desfazer não vale, e o item diz "O nome mudou depois. Para trocar, renomeie o node.". Se o nome ou a origem mudou antes do Aceitar, o item diz a frase da D158 e ganha "Sugerir de novo", que refaz só ele (ou o tira, se não houver sugestão). Mouse ou foco no item: fundo `surface-2` e o node destacado no canvas com o anel `accent`. O clique no nome só leva a câmera até o node, com a navegação de 320ms, sem selecionar: o Moody continua aberto, e o destaque volta quando a câmera chega.
- **A lista.** É a da abertura, e a frase também ("Achei 1 nome" no singular). O que surgir depois aparece na próxima abertura; só some o item de um node que saiu do mês.
- **Rodapé.** "O Desfazer vale enquanto isto estiver aberto." e "Aceitar todos" (secundário), que some quando não resta item aberto. A lista rola entre o cabeçalho e o rodapé fixos.
- **Fim da lista.** Sem itens abertos, a fala vira "Tudo certo em dezembro. Se aparecer algo novo, eu aviso.", com Tudo em ordem, haja recusas ou não. Os aceitos continuam na lista, com Desfazer.
- **Recusar é definitivo** (revisão de 07/12/2026). O Moody guarda a recusa por node e por nome, e não sugere de novo o mesmo nome para o mesmo node, nem em outra abertura. Se o conteúdo do node mudar e a regra chegar a outro nome, o nome novo pode aparecer.
- **Vazio.** Só quando não havia nada ao abrir: o rosto em Tudo em ordem, "Nada para sugerir em dezembro." e o motivo, em `body-sm` e `text-muted`.
- **Foco.** Aberto pelo botão, o foco vai para o painel e, ao fechar, volta para o botão. Depois de Aceitar, vai para o Desfazer; depois de Recusar, para o próximo Aceitar ou para o painel. Vindo da home, o foco não se move.

## Pedidos do Claude (passo 2 da D160)

O pedido do Claude chega numa seção própria do painel, "PEDIDOS DO CLAUDE", e o botão do cabeçalho mostra Achou algo. A fala: "O Claude mandou 3 posts para dezembro. Nada entra no canvas antes do seu Aceitar." O pedido é um bloco em `surface-2`: o título do pedido, "Pedido às 11:52 · 6 nodes novos, nenhum muda", um item por node que entra (o ícone do tipo, o nome, a data e os canais, e o que vem junto) e as pendências em `status-pending-text`. Com o mouse em cima, o lugar dos nodes novos aparece no canvas com borda tracejada em `accent` e fundo `accent-soft`. "Aceitar e colocar no canvas" (secundário, pequeno) aplica o pedido inteiro, e "Recusar" (fantasma) descarta. O rodapé diz "Os posts entram como rascunho, sem agendar.".

- **Aceito:** a fala "Coloquei 6 nodes em dezembro, como rascunho.", com o rosto Aceito; o bloco diz "Aceito: 3 Posts e 3 Textos no canvas.", com "Aceito" e "Desfazer". O rodapé diz "O Desfazer vale enquanto isto estiver aberto.".
- **Não vale mais:** a fala "Um pedido não vale mais."; o bloco diz o motivo e o que fazer, em `status-pending-text` ("A Imagem #4 saiu de dezembro depois do pedido. Peça de novo ao Claude."), com "Descartar" (secundário, pequeno) no lugar do Aceitar.
- **Sem pedidos:** a seção não aparece (revisão de 07/12/2026). O texto de como pedir ao Claude fica no card do Claude, nas Integrações (`IntegrationCard.md`).

**Imagens no pedido (D175, tela `design/telas/imagens-claude.dc.html`).** Junto de cada post, embaixo das linhas dele, as miniaturas das imagens que vêm no pedido, com 56px, `radius-sm` e `space-2` entre elas. As imagens soltas são um item próprio, com o quadrado da Imagem, "2 Imagens novas, sem post", "Entram soltas, ao lado do post" e as miniaturas. A imagem marcada como feita com IA leva na miniatura a pílula "IA", em `media-label` com `on-media-label`, no canto de baixo à esquerda. Com texto alternativo do Claude, o bloco diz, antes dos botões, "Os textos alternativos são do Claude. Confira antes de publicar." em `typo-caption` e `text-muted`. A fala conta os posts e as imagens soltas: "O Claude mandou 1 post e 2 imagens para dezembro. Nada entra no canvas antes do seu Aceitar."

## Na home

No painel "Hoje", abaixo da data, o rosto (44px) e a frase do dia, que passa a ser dele. Detalhes em `Home.md`. Desde a D173 (08/12/2026), esse rosto é interativo: olha para o cursor por perto, sorri com o cursor em cima e, no clique, fala num balão; a frase útil (pedidos, nomes, pendências) vem antes das de brincadeira. Regras na D173 (`docs/ux.md`) e na oitava animação do `design/README.md`.

## A voz

Só o Moody fala em primeira pessoa, e só do que ele achou. Frases curtas, sem exclamação e sem gíria. Resumos, avisos, erros e pendências continuam no tom de sempre (`design/README.md`).

## Movimento

A sétima animação da D75, com os limites da D158:

- **Piscar.** Os olhos encolhem na altura até 12% e voltam, em 140ms, a cada 4 a 7 segundos, num intervalo que varia. Só a partir de 28px, nunca no botão do cabeçalho, nunca de olhos fechados (Aceito e Tudo em ordem) e nunca com a aba escondida.
- **Trocar de expressão.** Os braços vão de uma pose à outra em 240ms, com a curva de entrada, e, trocados no meio, continuam de onde estavam; olhos, boca e cores trocam num fade de 120ms; a porta da ponta acende aos 320ms, sem fade, e a anterior apaga na hora. Só por um motivo, nunca em ciclo. Com sugestões, o painel abre em Por perto e troca para Achou algo; sem elas, abre direto em Tudo em ordem. A home abre direto na expressão certa.
- **Como anima.** O atributo `d` dos braços muda a cada quadro pelo código, porque o Safari lê a propriedade `d` do CSS sem aplicá-la.
- **Movimento reduzido.** Não pisca, e a troca é imediata.

## Acessibilidade

O painel é uma região chamada "Moody". Cada item é alcançável por Tab, com Aceitar e Recusar como botões; o rótulo do Aceitar diz o que muda ("Aceitar o nome Chegou a linha Kids para Post #2"). Aceitar e Desfazer anunciam o resultado numa região viva educada ("Post #2 agora se chama Chegou a linha Kids."). A troca de expressão não é anunciada: a frase já diz o mesmo.

## As ajudas no canvas (D171, 08/12/2026)

Fora do painel, o Moody aparece em dois lugares pequenos, sempre com o rosto de 20px (abaixo de 28px, com os braços em traços, como no botão do cabeçalho): no aviso da troca da edição no post, que segue o `Toast.md` com "Desfazer", e no balão do próximo node, ao lado da saída de um node sem ligação. As regras estão na D171 (`docs/ux.md`). Nenhuma das duas tem animação nova; o rosto pode piscar, como em qualquer lugar (D75).

## Organizar com Moody (D172, 08/12/2026)

O Moody organiza o canvas pelo botão direito no canvas vazio, com confirmação e sem Desfazer, e deixa Notas lilás com o rosto dele (tamanho pequeno, com os braços em traços): os títulos de cada parte e as pendências de cada post. As regras estão na D172 (`docs/ux.md`); a tela, em `design/telas/organizar.dc.html`.
