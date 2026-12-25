# A marca, copiada do app

Estes arquivos são cópias do repositório do app (`Jurbi2021/moodpost`, privado), feitas em 11/12/2026, no commit `95033ea`. O app é a fonte: quando a marca, as cores, a tipografia ou o Moody mudarem lá, a cópia daqui é atualizada à mão, com o commit novo anotado nesta tabela.

| Arquivo aqui | Origem no app | Commit |
| --- | --- | --- |
| `tokens.json` | `design/tokens.json` | `95033ea` |
| `assets/moodpost-mark-on-dark.svg` e `assets/moodpost-mark-on-light.svg` | `design/assets/` | `95033ea` |
| `Moody.md` | `design/components/Moody.md` (o desenho do rosto, as expressões e a voz) | `95033ea` |
| `design-system-do-app.md` | `design/README.md` | `95033ea` |

**Só do site (25/12/2026):** o `--text-reading` (`#CCCCD5`, o tom do texto corrido dos artigos do blog) mora num bloco à parte, no fim de `src/styles/tokens.css`, escrito à mão. Ele não vem do `tokens.json` do app: ao regenerar o `tokens.css`, o bloco do fim tem de ser mantido.

O que vale no site e o que não vale:

- **Vale:** a marca (não recolorir, não girar, não pôr sobre fotos), as cores dos dois temas, a fonte Archivo, o desenho do Moody e a voz dele, e o tom de voz dos textos.
- **Não vale:** as regras de movimento do app (as oito animações da D75) e o "nada decorado" pensado para quem trabalha dentro do canvas. O site tem regras de movimento próprias, decididas em `docs/movimento.md` quando chegar a hora.
- O `design-system-do-app.md` é referência, e não regra do site: ele explica como o app é, para o trailer mostrar o app fiel.

## O Moody com volume (C2)

No site, o Moody aparece na versão com volume, a C2, que o Jurgen escolheu em 02/12/2026 como refinamento futuro do app (`docs/ideias.md` do app). Só a cabeça ganha volume: um degradê radial lavanda (`#F6F7FF`, `#C3C9FF` a 60% e `#8F99F2`), um reflexo de luz e uma sombra leve embaixo; os braços, as mãos e as portas ficam planos, em `#7C87EC`, finos como as conexões do canvas; os olhos e a boca em `#2A2A33`. A geometria (o `viewBox`, a cabeça, as portas e as poses dos braços) é a do `Moody.md`. O desenho de referência está em `design/telas/trailer.dc.html`, e o `moodpost-promo` do Jurgen tem uma versão em código (`src/moody/MoodyC2.tsx`), feita para os vídeos.

## O desenho do Moody C2 no site (passo 3, 11/12/2026)

O Moody do site (`src/components/Moody.astro`) foi portado do desenho de `design/telas/trailer.dc.html` (quadro 1), que é o aprovado. O arquivo `src/moody/MoodyC2.tsx`, do `moodpost-promo` (fora de um repositório git, então sem commit; última alteração do arquivo em 03/12/2026), foi lido só para conferir a geometria: a cabeça (centro 48, 24, raio 15), as portas nos ombros, os braços, os olhos e a boca. Nada do resto do código veio de lá.

Quando os dois divergem, vale o `trailer.dc.html`: as cores do degradê da cabeça (`#F6F7FF`, `#C3C9FF`, `#8F99F2`), os braços (`#7C87EC`) e os traços do rosto (`#2A2A33`) são as do trailer, e a pose "calm" do `MoodyC2.tsx` (braços caídos) não foi trazida. A pose de hoje é a do quadro 1: o braço esquerdo esticado, segurando a ponta da conexão. As outras poses entram no passo 4.

## O node de post (14/12/2026)

O `PostNode.md` foi copiado do app (`design/components/PostNode.md`, no commit 991f3a7) para o site mostrar o node de post como ele é: os canais em texto com um ponto na cor do estado (e não em chips), a data, a pílula de estado (Rascunho, Agendado, Publicado) e a linha de legenda, com a entrada alinhada ao cabeçalho. O Post e o Publicado do trailer usam esse mesmo componente.

O slogan em `design-system-do-app.md` e no `tokens.json` foi atualizado do app (commit `cafdd62`, 15/12/2026): "Planeje e agende seus posts num canvas.", no lugar de "Do moodboard ao post.".
