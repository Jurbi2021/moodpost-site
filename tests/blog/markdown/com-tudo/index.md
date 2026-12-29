---
title: 'Um artigo </script> em Markdown'
description: "Resumo com <b>html</b> no meio"
date: 2026-12-20
updated: "2026-12-22T09:00:00-03:00"
category: novidades
cover: ./capa.png
coverAlt: A capa
moodpostId: segredo-123
---
Texto com <span data-x="1">html cru</span> no meio. <!-- comentário em linha -->

<!-- comentário escondido -->

<div onclick="alert(1)">bloco cru</div>

![remota](https://evil.example/pixel.png) e [recusado](javascript:alert(2)) e um [**bom** link](/blog/outro/ "Outro") e [fora](https://example.com/x).

![primeira vez](./foto.png)

Uma [referência][ref] do site, e a mesma imagem de novo:

![segunda vez](./foto.png)

A capa também no texto: [![a capa](./capa.png)](/privacidade/)

![remota por referência][img]

```
<b>código</b> ![não é imagem](./nada.png) [x](javascript:alert(3))
```

[ref]: /privacidade/
[img]: https://evil.example/r.png
