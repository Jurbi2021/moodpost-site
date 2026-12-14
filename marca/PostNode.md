Node de post: o hub que recebe os insumos e publica em vários canais.

## Recolhido

No canvas o post mostra só o resumo: os canais escolhidos, data e hora em `numeric`, estado em pílula e uma linha de `caption`. No recolhido os canais **não são chips**: aparecem como texto simples, cada um com um ponto na cor do seu estado (agendado, pendência, rascunho). Com o Blog enviado como rascunho e os outros canais saídos, a linha do recolhido diz "Enviado como rascunho", com as cores do publicado (D104). Chips são controles e só existem no painel do post, onde chip cheio quer dizer escolhido e chip com borda quer dizer disponível. Mostrar no recolhido um chip com borda faria um canal escolhido parecer apenas disponível. Fundo `surface`, borda `border-strong`, `radius-xl`, cabeçalho de 44px com ícone `primary`.

## Entrada

O post tem uma entrada única, sempre visível, alinhada ao cabeçalho e dentro da altura do node. Ela aceita texto, imagem, vídeo, PDF, link e carrossel, e cada conexão chega com a cor do insumo de origem. Em repouso a entrada é neutra; durante um arraste ela cresce e ganha a cor do tipo arrastado só se esse tipo for aceito. O Carrossel segue a mesma regra, aceitando imagem e vídeo.

Conexões são editáveis: clicar seleciona, Delete apaga com "Desfazer", e arrastar a ponta para outra entrada compatível move a conexão. Soltar no vazio cancela.

## Selecionado

Ganha o anel `focus-ring` em `accent` e continua do tamanho do resumo: o node não cresce nem cobre os vizinhos. Tudo o que se edita no post fica no painel do post (PostPanel, D87), que abre à direita quando o post é o único node selecionado.

## Falha

Borda de 1,5px em `status-failed` e halo de 4px em `status-failed-soft`. No painel, cada canal aparece numa linha com ponto de estado, e a ação "Corrigir e tentar de novo" leva ao canal que falhou. Só o canal publicado fica travado.

## O que o consumidor fornece

Canais com estado de cada um, data compartilhada ou por canal, insumos conectados e estado geral.

## Regras

Quando um canal tem pendência, o painel mostra a consequência: "Se seguir assim, só o Instagram será publicado."

**Fora do ar (D157).** Com todos os canais fora do ar, a pílula diz "Fora do ar" e a linha "Fora do ar desde 1 dez." (a marcação mais recente). Com só alguns, o post continua "Publicado" e a linha diz "Fora do ar no Instagram"; com outro canal agendado, com falha, com pendência ou em rascunho, a linha é a dele. O ponto do canal fora do ar usa a cor do Rascunho, com o rótulo "fora do ar". A frase de consequência conta só os canais que ainda podem sair.
