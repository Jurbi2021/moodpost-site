// Os desenhos das categorias, copiados de design/telas/blog-detalhes.dc.html (sem redigitar nenhum traço).
// As cores são marcadores, preenchidos por blog-desenhos.ts: {cor} da categoria, {claro} (a cor mais clara),
// {fundo} (o --bg), {sombra} (o --bg a 16%) e {id} (o recorte, único em cada página).
// Cada desenho tem duas versões, menos o de Novidades.
export const ARTE: Record<string, string[]> = {
  'tendencias': [
    `<path pathLength="1" d="M-20 210 C160 200 260 216 380 174 S560 184 680 160" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path pathLength="1" d="M-20 256 C160 246 260 262 380 220 S560 230 680 182" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path pathLength="1" d="M-20 302 C160 292 260 308 380 266 S560 276 680 252" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path pathLength="1" d="M-20 348 C160 338 260 354 380 312 S560 322 680 274" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path pathLength="1" d="M-20 394 C160 384 260 400 380 358 S560 368 680 344" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path pathLength="1" d="M-20 440 C160 430 260 446 380 404 S560 414 680 366" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M-20 392 C150 388 190 330 280 330 S400 300 430 210 S480 96 520 96" stroke="{fundo}" stroke-width="13" fill="none" stroke-linecap="round"/>
<circle cx="280" cy="330" r="11" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<circle class="mv b" cx="520" cy="96" r="38" fill="{fundo}"/>
<circle class="mv b" cx="520" cy="96" r="13" fill="{cor}"/>`,
    `<path pathLength="1" d="M-20 210 C160 200 260 216 380 174 S560 184 680 160" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path pathLength="1" d="M-20 256 C160 246 260 262 380 220 S560 230 680 182" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path pathLength="1" d="M-20 302 C160 292 260 308 380 266 S560 276 680 252" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path pathLength="1" d="M-20 348 C160 338 260 354 380 312 S560 322 680 274" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path pathLength="1" d="M-20 394 C160 384 260 400 380 358 S560 368 680 344" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path pathLength="1" d="M-20 440 C160 430 260 446 380 404 S560 414 680 366" stroke="{sombra}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M-20 300 C90 300 110 180 190 180 S290 330 360 330 S440 90 530 90" stroke="{fundo}" stroke-width="13" fill="none" stroke-linecap="round"/>
<circle cx="190" cy="180" r="11" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<circle class="mv b" cx="530" cy="90" r="38" fill="{fundo}"/>
<circle class="mv b" cx="530" cy="90" r="13" fill="{cor}"/>`,
  ],
  'ideias-de-post': [
    `<path class="ln" pathLength="1" d="M300 248 C205.0 248 205.0 92 110 92" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M300 248 C301.0 248 301.0 62 302 62" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M300 248 C393.0 248 393.0 112 486 112" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M300 248 C418.0 248 418.0 276 536 276" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M300 248 C362.0 248 362.0 398 424 398" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M300 248 C255.0 248 255.0 404 210 404" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M300 248 C189.0 248 189.0 286 78 286" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<rect class="mv a" x="73.0" y="65.0" width="74" height="54" rx="18" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv b" x="272.0" y="32.0" width="60" height="60" rx="18" fill="{claro}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv c" x="440.0" y="82.0" width="92" height="60" rx="18" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv a" x="506.0" y="246.0" width="60" height="60" rx="18" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv b" x="381.0" y="371.0" width="86" height="54" rx="18" fill="{claro}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv c" x="180.0" y="374.0" width="60" height="60" rx="18" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv a" x="48.0" y="256.0" width="60" height="60" rx="18" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<circle cx="300" cy="248" r="44" fill="{fundo}"/>
<circle cx="300" cy="248" r="14" fill="{cor}"/>`,
    `<path class="ln" pathLength="1" d="M120 240 C225.0 240 225.0 60 330 60" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M120 240 C310.0 240 310.0 110 500 110" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M120 240 C260.0 240 260.0 190 400 190" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M120 240 C330.0 240 330.0 262 540 262" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M120 240 C252.0 240 252.0 300 384 300" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M120 240 C310.0 240 310.0 398 500 398" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path class="ln" pathLength="1" d="M120 240 C210.0 240 210.0 404 300 404" stroke="{fundo}" stroke-width="7" fill="none" stroke-linecap="round"/>
<rect class="mv a" x="288.0" y="32.0" width="84" height="56" rx="18" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv b" x="470.0" y="80.0" width="60" height="60" rx="18" fill="{claro}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv c" x="370.0" y="160.0" width="60" height="60" rx="18" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv a" x="497.0" y="234.0" width="86" height="56" rx="18" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv b" x="354.0" y="270.0" width="60" height="60" rx="18" fill="{claro}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv c" x="470.0" y="368.0" width="60" height="60" rx="18" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv a" x="257.0" y="376.0" width="86" height="56" rx="18" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<circle cx="120" cy="240" r="44" fill="{fundo}"/>
<circle cx="120" cy="240" r="14" fill="{cor}"/>`,
  ],
  'formatos': [
    `<rect class="mv a" x="96" y="170" width="190" height="190" rx="24" fill="{claro}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv b" x="236" y="104" width="168" height="210" rx="24" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv c" x="372" y="60" width="176" height="312" rx="26" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<path class="ln" pathLength="1" d="M-10 408 C120 440 120 266 190 266 S300 210 320 210 C420 210 420 216 460 216" stroke="{fundo}" stroke-width="9" fill="none" stroke-linecap="round"/>
<clipPath id="{id}">
<rect class="mv c" x="376" y="60" width="172" height="312"/>
</clipPath>
<path pathLength="1" d="M320 210 C420 210 420 216 460 216" stroke="{cor}" stroke-width="9" fill="none" stroke-linecap="round" clip-path="url(#{id})"/>
<circle cx="190" cy="266" r="11" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<circle cx="320" cy="210" r="11" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<circle cx="460" cy="216" r="13" fill="{cor}"/>`,
    `<rect class="mv a" x="84" y="72" width="170" height="302" rx="26" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv b" x="300" y="72" width="250" height="140" rx="24" fill="{claro}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv c" x="300" y="240" width="132" height="132" rx="22" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv b" x="458" y="240" width="92" height="132" rx="20" fill="{sombra}" stroke="{fundo}" stroke-width="7"/>
<path class="ln" pathLength="1" d="M170 224 C250 224 230 142 330 142 S520 142 504 306" stroke="{fundo}" stroke-width="9" fill="none" stroke-linecap="round"/>
<clipPath id="{id}">
<rect class="mv a" x="84" y="72" width="166" height="302"/>
</clipPath>
<path pathLength="1" d="M170 224 C250 224 230 142 330 142" stroke="{cor}" stroke-width="9" fill="none" stroke-linecap="round" clip-path="url(#{id})"/>
<circle cx="170" cy="224" r="13" fill="{cor}"/>
<circle cx="504" cy="306" r="11" fill="{cor}" stroke="{fundo}" stroke-width="7"/>`,
  ],
  'gestao-de-perfis': [
    `<rect x="100" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect class="mv b" x="166" y="112" width="52" height="52" rx="14" fill="{fundo}"/>
<rect x="232" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="298" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="364" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="430" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="496" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="100" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="166" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="232" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect class="mv a" x="298" y="178" width="52" height="52" rx="14" fill="{fundo}"/>
<rect x="364" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect class="mv c" x="430" y="178" width="52" height="52" rx="14" fill="{fundo}"/>
<rect x="496" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="100" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="166" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="232" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="298" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="364" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="430" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect class="mv a" x="496" y="244" width="52" height="52" rx="14" fill="{fundo}"/>
<rect x="100" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="166" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<rect class="mv c" x="232" y="310" width="52" height="52" rx="14" fill="{fundo}"/>
<rect x="298" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="364" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="430" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="496" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<path class="ln" pathLength="1" d="M-10 178 C40 178 60 138 192 138 C225.0 138 225.0 336 258 336 C291.0 336 291.0 204 324 204 C390.0 204 390.0 204 456 204 C489.0 204 489.0 270 522 270" stroke="{fundo}" stroke-width="6" fill="none" stroke-linecap="round"/>
<circle cx="192" cy="138" r="9" fill="{cor}"/>
<circle cx="258" cy="336" r="9" fill="{cor}"/>
<circle cx="324" cy="204" r="9" fill="{cor}"/>
<circle cx="456" cy="204" r="9" fill="{cor}"/>
<circle cx="522" cy="270" r="9" fill="{cor}"/>`,
    `<rect x="100" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="166" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect class="mv c" x="232" y="112" width="52" height="52" rx="14" fill="{fundo}"/>
<rect x="298" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="364" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="430" y="112" width="52" height="52" rx="14" fill="{sombra}"/>
<rect class="mv a" x="496" y="112" width="52" height="52" rx="14" fill="{fundo}"/>
<rect class="mv a" x="100" y="178" width="52" height="52" rx="14" fill="{fundo}"/>
<rect x="166" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="232" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="298" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="364" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="430" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="496" y="178" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="100" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="166" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="232" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="298" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect class="mv b" x="364" y="244" width="52" height="52" rx="14" fill="{fundo}"/>
<rect x="430" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="496" y="244" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="100" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="166" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="232" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="298" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<rect x="364" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<rect class="mv c" x="430" y="310" width="52" height="52" rx="14" fill="{fundo}"/>
<rect x="496" y="310" width="52" height="52" rx="14" fill="{sombra}"/>
<path class="ln" pathLength="1" d="M-10 244 C40 244 60 204 126 204 C192.0 204 192.0 138 258 138 C324.0 138 324.0 270 390 270 C423.0 270 423.0 336 456 336 C489.0 336 489.0 138 522 138" stroke="{fundo}" stroke-width="6" fill="none" stroke-linecap="round"/>
<circle cx="126" cy="204" r="9" fill="{cor}"/>
<circle cx="258" cy="138" r="9" fill="{cor}"/>
<circle cx="390" cy="270" r="9" fill="{cor}"/>
<circle cx="456" cy="336" r="9" fill="{cor}"/>
<circle cx="522" cy="138" r="9" fill="{cor}"/>`,
  ],
  'ferramentas': [
    `<rect class="mv a" x="70" y="160" width="150" height="150" rx="30" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<path pathLength="1" d="M220 235 C320 235 300 130 398 130" stroke="{fundo}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="0.02 0.045"/>
<path pathLength="1" d="M220 235 C320 235 300 370 398 370" stroke="{fundo}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="0.02 0.045"/>
<path class="ln" pathLength="1" d="M220 235 C320 235 300 250 398 250" stroke="{fundo}" stroke-width="13" fill="none" stroke-linecap="round"/>
<rect x="398" y="92" width="170" height="78" rx="22" fill="{claro}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv c" x="398" y="212" width="170" height="78" rx="22" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<rect x="398" y="332" width="170" height="78" rx="22" fill="{claro}" stroke="{fundo}" stroke-width="7"/>
<circle cx="220" cy="235" r="11" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<circle cx="398" cy="250" r="14" fill="{cor}" stroke="{fundo}" stroke-width="7"/>`,
    `<rect class="mv a" x="70" y="160" width="150" height="150" rx="30" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<path pathLength="1" d="M220 235 C320 235 300 130 398 130" stroke="{fundo}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="0.02 0.045"/>
<path pathLength="1" d="M220 235 C320 235 300 250 398 250" stroke="{fundo}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="0.02 0.045"/>
<path class="ln" pathLength="1" d="M220 235 C320 235 300 370 398 370" stroke="{fundo}" stroke-width="13" fill="none" stroke-linecap="round"/>
<rect x="398" y="92" width="170" height="78" rx="22" fill="{claro}" stroke="{fundo}" stroke-width="7"/>
<rect x="398" y="212" width="170" height="78" rx="22" fill="{claro}" stroke="{fundo}" stroke-width="7"/>
<rect class="mv c" x="398" y="332" width="170" height="78" rx="22" fill="{fundo}" stroke="{fundo}" stroke-width="7"/>
<circle cx="220" cy="235" r="11" fill="{cor}" stroke="{fundo}" stroke-width="7"/>
<circle cx="398" cy="370" r="14" fill="{cor}" stroke="{fundo}" stroke-width="7"/>`,
  ],
  'novidades': [
    `<g transform="translate(150 60) scale(15)">
<rect x="2.5" y="2.5" width="19" height="19" rx="6" stroke="{fundo}" stroke-width="1.1" fill="{claro}"/>
<circle class="mv b" cx="16" cy="8" r="2.8" fill="{fundo}"/>
<path class="ln" pathLength="1" d="M5.8 16.8l4-4.6 3.2 3.2 2.2-2.2 3 3.6" stroke="{fundo}" stroke-width="1.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</g>`,
  ],
};
