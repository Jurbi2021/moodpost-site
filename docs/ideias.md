# Moodpost: ideias para o site

Movido do repositório do app (`docs/ideias-site.md`) em 11/12/2026.

Brainstorm do Jurgen com o Claude, a partir de 23/11/2026. Não é escopo ainda (o ponto de partida de 11/12/2026 está logo abaixo): o site é a última coisa a ser feita, depois que o uso diário mostrar tudo o que o Moodpost precisa ter. Este arquivo guarda a discussão para quando a hora chegar. Os quadros estão no canvas de telas do planejamento: as primeiras direções na área "Site do Moodpost (rascunho de estética)" e as seções completas na área "Site do Moodpost: as seções completas", em quatro quadros (a viagem em onze telas, as paradas do mapa em sete, o celular em quatro e o catálogo de nodes em duas), com textos provisórios. Os textos vão ser pensados numa conversa própria.

## O ponto de partida (Jurgen, 11/12/2026, depois da hospedagem)

- **O site é um trailer.** Ele serve só para mostrar o produto: quem vê não compra ingresso nem se inscreve, só entende e fica com vontade. A lista de espera deixa de ser o foco. O Moodpost está no ar, mas continua sendo do Jurgen, que segue usando e testando por algumas semanas; as verificações oficiais das redes, o cadastro, o preço e a licença vêm quando ele sentir confiança. O trailer termina com "em breve" e um lugar para acompanhar, de preferência as redes do Jurgen com os posts que saem pelo próprio Moodpost, o que já é prova.
- **As referências:** o `vellum.ai` (o fluxo de criaturas no topo, o mergulho com zoom numa delas até ela virar a seção, a cor que passa para o fundo, a lista parada de um lado com a imagem mudando do outro, a personalidade, e um texto curto por baixo de tudo) e o `n8n.io` (o produto como herói, um canvas de verdade com nodes e abas de exemplos, o fundo de pontinhos, o tom direto e confiante). Do n8n fica de fora a parte de prova (logos de empresas e depoimentos), como já estava decidido em "Prova, sem enfeite". As referências são direção, e não modelo para copiar. O Vellum também tem código aberto (MIT) e versão gerenciada com o mesmo código, o mesmo desenho de distribuição pensado para o Moodpost.
- **O site tem regras próprias de movimento.** O design system, as oito animações e o "nada decorado" foram pensados para o app, onde o movimento atrapalha o trabalho. O site é outra coisa e pode ter mais movimento e mais personalidade, com regras próprias, a decidir antes de desenhar, sem perder a cara do Moodpost (senão vira um Vellum com outra cor). A marca, as cores e a tipografia continuam as do Moodpost.
- **O Moodpost é o protagonista, e o Moody é o guia.** O Moody aparece como o que ele é no app: o assistente que conhece tudo, o melhor amigo do protagonista. Ele conduz a viagem, mostra o Moodpost e reage ao que acontece, no lugar que as criaturas ocupam no Vellum, sem mascote novo.
- **O repositório é próprio** (`Jurbi2021/moodpost-site`, criado em 11/12/2026): a stack, o deploy e as regras são outros, e ele pode ser público antes do app. A marca vem copiada do app, em `marca/`, com a origem anotada; o Jurgen e o Claude do planejamento fazem a ponte entre os dois.

## A direção aprovada (Jurgen, 11/12/2026, depois de duas rodadas de desenho)

O quadro de referência é "Site: o trailer, rodada 2", no canvas de telas do planejamento. A rodada 1 ficou ao lado, como o que não fazer.

- **Pouca coisa por quadro.** A primeira rodada tinha nodes, texto, Moody, balão, menu e aviso de rolagem ao mesmo tempo, e não dava vontade de descer. Cada quadro tem um foco: na abertura, o título, um node entrando pela borda e o Moody. O que dá profundidade fica atrás, fora de foco e apagado (poucos nodes, sem disputar atenção).
- **O Moody faz, e não fala.** Nada de balão de conversa (parecia o Clippy). Ele age no fluxo: puxa a conexão de um node rumo ao post, puxa o canto de um recorte, aponta o que passou do limite. A informação está na tela; ele só leva o olho até ela. A cara dele muda com o que acontece.
- **A abertura é a ponta solta.** Um node entra pela borda, e o Moody estica a conexão dele até um post que ainda é só um contorno tracejado. A linha esticada é o convite para rolar; não tem aviso de rolagem nem menu. No cabeçalho, só a marca e o "Em breve".
- **O mouse sempre mexe em alguma coisa.** Os olhos do Moody seguem o cursor; a grade de pontos acende em volta dele; perto do contorno do post, o post ganha corpo e a porta acende, como uma conexão que encontra onde encaixar.
- **A rolagem cai direto na seção.** Nada de um node gigante com um bloco de texto no meio do caminho: a cor do node vira o fundo, com a lista parada de um lado e o brinquedo do outro.
- **Sempre dá para saber que tem mais.** O mapa do passeio embaixo diz onde a pessoa está, e o próximo node aparece fora de foco na borda direita.
- **A ordem do passeio:** a Mídia abre (a Imagem, com a foto em pé que não serve no Instagram e o recorte até 4:5, que é o Ajuste do app), depois o Texto (os limites de cada rede), a IA e o post. A Mídia veio para a frente por ser mais visual.
- **O que funcionou e fica:** os textos, as cores e o Moody com volume (C2).
- **O roteiro completo (11/12/2026):** a abertura; o que vem de fora (a arte pronta pelo plugin do Moodpost, sem desenhar o Figma, e a sua IA propondo um post pelo MCP, com o Moody apresentando o pedido para o Aceitar); cada rede no formato dela; o texto; o post com a prévia de cada rede; publicado, com o post no dia dele no calendário; os números, já sem o Moody (nos números quem fala é o produto, e forçar o Moody ali passaria a imagem de mascote); e o fim. A IA aparece de passagem, numa variação da arte, e não como parada própria.
- **O MCP com outras IAs:** o Jurgen testou o MCP do Moodpost com o Gemini, pelo Antigravity, e funcionou (11/12/2026), além do Claude. O site pode dizer que foi testado com os dois, só com os nomes no texto, sem logos. Outras IAs só entram no texto depois de testadas.
- **O fim:** o nome Moodpost escrito com fluxos, cada letra um pequeno fluxo de nodes ligados na cor de um tipo (a ideia vem do fim do Vellum, com o nome formado pelas criaturas, mas feito das peças do Moodpost). O mouse desmancha: os nodes perto do cursor se afastam, as conexões esticam como elástico sem soltar, e tudo volta ao lugar quando o cursor sai. Embaixo, "Você acabou de ver um post nascer.", o em breve e onde acompanhar.

## A viagem em primeira pessoa (a direção escolhida)

- A rolagem é o gesto de puxar uma conexão, e a câmera vai na ponta dela. A linha encaixa na porta de um node, a câmera atravessa e a tela vira o interior do node, que é a seção. O cabeçalho do node vira o título da seção.
- Toda saída de node aponta para o post, para a viagem ser fiel ao app (no app, os insumos se ligam ao post, e não entre si). E como os nodes de insumo só têm porta de saída, você não entra por uma porta: mergulha no node com o zoom e sai pela porta de saída como a conexão, que é o gesto do app, puxar uma linha de um insumo até o post (correção de 23/11/2026, ao desenhar as seções). A viagem passa pelo Texto, pela Mídia e pela IA: você mergulha em cada um, sai em direção ao post e, antes de chegar, a câmera faz um recuo curto e desliza até o próximo node; a linha do anterior fica parada a um passo do post, esperando. As três linhas chegam juntas ao post, que é o clímax da viagem; dentro dele, os canais, a data e os avisos. Do post, as linhas saem para as redes. Numa última batida, curta, os números de cada rede voltam pelas mesmas linhas, no sentido contrário, e o post ganha a nota ("E os números voltam."); depois, a câmera recua até o canvas inteiro ("Você acabou de montar um post.").
- "Mídia" junta imagem e vídeo só no site, porque explica mais rápido e economiza uma parada. No guia de todos os nodes, os nomes são os do app.
- A linha da viagem é sempre em accent, para não se confundir com as conexões de verdade, nas cores de tipo.
- A base é 2D (zoom contínuo, como "potências de dez" aplicado aos nodes), com uma inclinação leve em 3D só enquanto a câmera corre pela linha, que endireita ao encaixar. Dentro dos nodes, tudo é plano e legível. O 3D total seria o mais imersivo, mas pesa e sofre no celular.
- O ritmo: a viagem entre nodes é curta (um gesto de rolagem), e o tempo fica dentro dos nodes, onde está a informação.
- Os 3 segundos da abertura: o que é, para quem e o que fazer, antes de qualquer viagem.
- A direção anterior, o post parado no centro e os nodes chegando até ele, continua no canvas como alternativa mais calma.

## Para cada jeito de navegar

- Quem vai direto: o "Quero usar" fica no cabeçalho o tempo todo.
- Quem quer pular: o minimapa do app vira o mapa da viagem, embaixo à esquerda. Cada node é um botão que leva direto ao interior dele, e o mapa mostra onde a pessoa está e quanto falta.
- Quem rola rápido: a câmera corta para o próximo node, sem trajeto, e a viagem não se repete se a pessoa voltar.
- Quem explora: cada node pode ter um brinquedo próprio (digitar no Texto e ver os limites de cada rede mudarem), sem atrasar quem só quer ler. E um caminho opcional, "Explore todos os nodes", entra pelo fim da viagem e pelo mapa, mostrando só o que o app já faz (o editor de imagem e vídeo, por exemplo, só entra quando existir).
- Teclado: as setas e o espaço avançam de node em node; o Tab percorre o mapa.
- Movimento reduzido: cada node aparece aberto, um embaixo do outro, sem viagem.
- Celular: a viagem desce na vertical, e o mapa vira uma barra fina embaixo.
- SEO: o texto de cada seção é HTML de verdade dentro do node; a viagem é uma camada por cima.

## Para onde vai o encantamento

- Para o primeiro mês da pessoa dentro do app: o trabalho do site termina quando ela abre o primeiro canvas.
- O site e o onboarding (D65) contam a mesma história: o primeiro gesto dentro do app pode repetir o da viagem, puxar uma conexão até um post, e quem entra reconhece o que acabou de ver.

## Depois da viagem: o mapa aberto

- O recuo final revela um canvas, e as paradas seguintes são nodes nesse canvas: "Jeitos de usar", "Você no controle", "Preço", "Perguntas", "Todos os nodes", "Desempenho" e o link do blog. É um mapa aberto, como o canvas do app: a pessoa vai aonde quiser, na ordem que quiser (princípio 1).
- O mapa abre já enquadrado, com todos os nodes à vista, e ninguém precisa arrastar para achar nada. Arrastar e dar zoom é um convite, e não uma obrigação.
- As paradas são nodes de verdade, com cabeçalho e uma prévia do que têm dentro (as miniaturas dos jeitos de usar, as quatro frases do controle, os dois modelos de preço, as primeiras perguntas, os quadradinhos dos 17 nodes), e não etiquetas: quem só quer passar os olhos lê no mapa, e quem quer o detalhe abre o card, e a câmera mergulha nele (ajuste do Jurgen, 23/11/2026).
- "Todos os nodes" é um card do mapa e leva ao catálogo: um canvas próprio com os 17 nodes do app nos grupos do trilho (insumos, edição, IA, organizar e publicar), com os nomes reais, uma linha cada e conexões apagadas ao fundo, mostrando que as peças se encaixam. Cada card abre o node por dentro, com o que entra, o que sai e uma demonstração curta, e setas para o vizinho. O comentário aparece como ferramenta, e não como node.
- Por dentro, cada node é conteúdo simples e direto, de leitura rápida (ninguém quer viajar para achar o preço).
- Quem continua rolando passa pelas paradas em sequência, como numa página normal: a viagem, para quem é, você no controle, preço, perguntas e o começar. Cada bloco responde a pergunta que o anterior deixa.
- No celular, o mapa vira uma lista.
- **O catálogo fica numa página própria, no mesmo site e fora do caminho principal (23/11/2026).** Ele é consulta, para quem já se interessou, e quem chega pela viagem não precisa passar por 17 nodes. Chega-se a ele pelo card "Todos os nodes" do mapa, com a mesma cara de canvas, e o endereço próprio ajuda o SEO (cada node com a sua âncora). O custo é manter a página igual ao app: cada node novo pede uma atualização, e catálogo desatualizado pesa mais que catálogo nenhum, por isso ele mostra só o que já existe.
- **O Desempenho entra no site, e não numa página à parte (23/11/2026).** Ele aparece de três jeitos: a batida dos números voltando no fim da viagem, um card "Desempenho" no mapa (com uma pergunta e o nível dela) e, por dentro, a tela resumida, com o objetivo do mês (o feito sólido e o ritmo listrado) e duas perguntas com o nível de confiança, uma com diferença consistente e outra que ainda não dá para afirmar (D127). É o diferencial que fecha o ciclo da viagem: você monta, publica e aprende. Todos os números do site são de exemplo e levam a marca "Exemplo", porque mostrar número inventado como se fosse real contradiz o cuidado do próprio analytics. Uma página própria do Desempenho só faz sentido mais tarde, se o SEO pedir (uma página que responda "como saber o que funciona nas minhas redes", por exemplo).

## As paradas

O filtro do que entra no site (23/11/2026): só entra o que torna o Moodpost diferente ou aquilo cuja falta faria a pessoa desistir de testar. Nem tudo precisa ser falado: o melhor jeito de conhecer a ferramenta é usando, e o site não pode crescer a ponto de cansar. Com a viagem, o mapa e o catálogo de lado, o site está perto do tamanho certo; o que vier depois entra de preferência como resposta nas Perguntas, e não como parada nova.


- **Jeitos de usar** (a definir): cada jeito pode ser um template do app (D65), como criador solo, social media com vários clientes (os workspaces, D51) e pequena marca. No site, cada um mostra o canvas desse jeito; no app, abre pronto.
- **Você no controle:** os princípios 2, 3 e 4 como argumento: nada é publicado sem você agendar, nada muda de lugar sem perguntar, tudo se desfaz e o que já saiu não muda. Pesa para quem tem medo de ferramenta que posta sozinha e para agência com cliente.
- **Perguntas:** pelo princípio 5, o FAQ responde também "o que acontece quando dá errado" (a rede caiu, o acesso venceu, a imagem passou do limite): o app avisa e diz o próximo passo. O calendário entra só aqui, numa linha ("Dá para ver o mês num calendário?"), sem seção e sem desenho: todo agendador tem um, então ele não encanta, mas quem vem do Buffer ou do Later procura e, sem achar a resposta, pode concluir que não tem (23/11/2026).
- **Preço:** transparente, no espírito do custo da IA mostrado antes de gerar (D109). Ainda não dá para roteirizar: o Jurgen vai decidir se segue o modelo do Obsidian (tudo local, de graça, ou um ambiente já configurado por ele, com assinatura). O uso real vai mostrar quanto custa manter um mês (a IA, o armazenamento e APIs pagas, como a leitura do X). Um cuidado com o modelo local: o Obsidian funciona todo na máquina porque não depende de serviços de terceiros, e o Moodpost depende. Para publicar, cada pessoa que rodasse local precisaria criar e aprovar o próprio app em cada rede (o app da Meta com a revisão, o login do Google com a verificação, a conta de desenvolvedor paga do X, o acesso do LinkedIn). Na prática, a versão local seria para quem é técnico, e a versão com o ambiente configurado seria o produto para a maioria, porque usa os apps já aprovados do Jurgen.
- **Blog:** numa página própria, no formato que leitores e buscadores já conhecem, e no mapa só como um link. Só vale com constância; um diário de mudanças ("o que mudou no Moodpost") é um começo mais leve. O melhor assunto é o que o Moodpost faz de diferente, como o cuidado com o que dá ou não para afirmar com os números do analytics (D127).
- **O blog sai pelo próprio Moodpost (Jurgen, 25/11/2026).** Não faz sentido falar do Moodpost no blog sem usar o Moodpost para publicar, então o blog tem que ser um destino do canal Blog. Hoje o canal publica no WordPress (senha de aplicativo, D104). Dois caminhos, a decidir quando o site começar: o WordPress como fonte (headless), com o Astro lendo os posts dele, sem integração nova; ou um destino novo no canal Blog que publique direto no site (por exemplo, o post em Markdown no repositório do site), o que pede uma integração nova. De quebra, cada post do blog vira prova de uso.

## Prova, sem enfeite

- Os princípios de design (nada decorado, densidade baixa) pedem: nada de mural de depoimentos inventados nem logos de empresas.
- A prova é o próprio produto: a viagem usa a interface de verdade, e quem chega vê o app funcionando.
- O rigor aparece pelo resultado, e não pelos números internos: nada some, tudo avisa, o post sai na hora. Ideias para mostrar isso: o diário de mudanças, o porquê de cada decisão (as D) contado em linguagem simples, e, com o tempo, números reais de confiabilidade (posts publicados, falhas avisadas e resolvidas).
- Mais tarde, números e pessoas de verdade.
- No fundo, é storytelling: a história de como o Moodpost é construído, contada com o cuidado de cada funcionalidade, vira a prova (23/11/2026).

## Distribuição: código aberto e versão hospedada

- A vontade do Jurgen (23/11/2026): o código aberto, para quem quiser rodar na própria estrutura (empresas inclusive), e a versão hospedada, com o ambiente já configurado, por assinatura. É o modelo de projetos como o Plausible, o Cal.com, o Ghost e, no mesmo nicho, o Postiz e o Mixpost (agendadores de posts de código aberto com versão paga).
- Dois ganhos que ele vê: quem acha a assinatura cara e abre o GitHub vê tudo o que precisaria montar (os apps de cada rede, as aprovações, o banco, os arquivos, o agendador), e a assinatura passa a parecer barata; e quem roda local ajuda o produto a crescer, abrindo problemas e propondo melhorias.
- Os cuidados, para quando a hora chegar:
  - **A licença decide o modelo.** Uma licença permissiva (MIT) deixa qualquer um hospedar o Moodpost e vender como serviço concorrente; uma licença como a AGPL obriga quem oferece o serviço a abrir as mudanças, e é a escolha comum de quem vende a versão hospedada. Hoje o repositório é privado e sem licença (D76).
  - **A higiene antes de abrir:** conferir que nada no código veio de projetos com licença incompatível (os reconhecimentos estudaram alguns, como o OpenPost, em AGPL, só para estudo), que as dependências têm licenças compatíveis e que nenhum segredo ficou no histórico do Git (G14). Rever também os logos das redes (`ChannelLogo`, lista 1.2, item 16): o do LinkedIn é o mais restrito, e a regra dele prefere o azul oficial e pede aprovação para mudanças; num produto aberto ou vendido, trocar por um ícone neutro ou pedir a aprovação (26/11/2026).
  - **Comunidade dá trabalho.** Os problemas abertos chegam; as contribuições de código, bem menos. Manter o projeto aberto pede tempo para responder, revisar e documentar a instalação, que precisa ser boa para o modelo funcionar.
  - **A língua:** o código, os comentários e os docs em português aproximam o público brasileiro e afastam contribuições de fora. Decidir junto com o público que o Moodpost quer.

## Stack

- O Astro, pelo SEO: entrega HTML pronto, e as partes animadas rodam como componentes isolados por cima da página estática. A decisão fica para quando o site começar.
- O "Quero usar" leva a uma lista de espera (um campo de e-mail, que pode ser um node, "Você", ligado ao post no fim da viagem) até existirem hospedagem e cadastro. O "Entrar" só faz sentido depois.

## Medição

- O PostHog (funis, gravação de sessões, mapas de calor, testes A/B), para quando o Moodpost abrir para outras pessoas e houver uma jornada a medir: o cadastro, o onboarding e o uso do app, com o site e o app juntos. Ideia do Jurgen em 15/12/2026; por agora, o Google Analytics com o aviso de cookies.

## Blog

- Um blog oficial dentro do site, em Astro, com os posts em Markdown no próprio repositório, para o Moodpost se testar publicando nele (17/12/2026). Do lado do app, é um canal Blog novo, por Git: o Moodpost grava o post e a imagem no repositório pela API do GitHub, e o deploy do site publica (anotado em `docs/ideias.md` do app, "Blog além do WordPress"). Antes, decidir com o Jurgen: a seção nova no site, que hoje é só o trailer, o endereço (`/blog`), o formato de cada post (os campos do topo do arquivo) e como o deploy roda a cada post novo.
- **A newsletter do blog (Jurgen, 23/12/2026):** um campo para o e-mail, um serviço de envio, a confirmação da inscrição e o cuidado com os dados das pessoas (LGPD). Só quando o blog tiver ritmo, porque pedir o e-mail e não mandar nada queima o contato. O `/blog/rss.xml` pode alimentar o envio.
- **A imagem do artigo com link (Jurgen, 23/12/2026):** depende do app, onde a ideia está anotada. O site precisa aceitar a imagem dentro de um link.
