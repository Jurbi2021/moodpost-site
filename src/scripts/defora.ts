// "O que vem de fora": os dois botões de verdade (docs/movimento.md, "Em O que vem de fora").
// O HTML é o quadro "depois dos cliques", que é o que aparece sem JavaScript. Aqui a seção volta ao
// quadro 3 (o Enviar esperando, sem a Imagem, o pedido em aberto e o Moody segurando o painel), e os
// cliques levam de um estado ao outro. Vale com e sem a câmera. Com movimento reduzido, tudo troca na
// hora e o Moody fica parado na pose de apresentar.

import { Moody, obterMoody } from './moody.ts';
import { desenhoAtual } from './modo.ts';

const FREIO_LONGO = 'cubic-bezier(0.35, 0, 0, 1)';
const ENTRA_MS = 600;
const BOTAO_MS = 300; // o "Enviado" (Estalo), antes de a linha nascer
const ACEITO_MS = 2000;

const NS = 'http://www.w3.org/2000/svg';
let mascaradas = 0;

/**
 * Uma conexão pontilhada não se desenha pelo próprio traço: uma máscara com o mesmo caminho, em traço
 * contínuo, é desenhada por stroke-dashoffset e revela o pontilhado por baixo. Devolve o traço da máscara.
 */
export function mascarar(path: SVGPathElement): SVGPathElement {
  const svg = path.ownerSVGElement!;
  let defs = svg.querySelector('defs');
  if (!defs) svg.prepend((defs = document.createElementNS(NS, 'defs')));
  const mask = document.createElementNS(NS, 'mask');
  mask.id = `mascara-linha-${mascaradas++}`;
  mask.setAttribute('maskUnits', 'userSpaceOnUse');
  for (const [k, v] of Object.entries({ x: '0', y: '0', width: '1440', height: '900' })) mask.setAttribute(k, v);
  const traco = document.createElementNS(NS, 'path');
  traco.setAttribute('d', path.getAttribute('d')!);
  for (const [k, v] of Object.entries({ fill: 'none', stroke: '#fff', 'stroke-width': '8', 'stroke-linecap': 'round', pathLength: '1', 'stroke-dasharray': '1' }))
    traco.setAttribute(k, v);
  mask.append(traco);
  defs.append(mask);
  path.setAttribute('mask', `url(#${mask.id})`);
  return traco;
}

function iniciar(sec: HTMLElement) {
  const q = <T extends Element = HTMLElement>(s: string) => sec.querySelector<T>(s)!;
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const enviar = q<HTMLButtonElement>('[data-enviar]');
  const imagem = q('[data-passo="no"]');
  const linha = q<SVGPathElement>('[data-linha="plugin"]');
  const painel = q('[data-passo="pedido"]');
  const aviso = q('[data-aviso]');
  const aceitar = q<HTMLButtonElement>('[data-aceitar]');
  const recusar = q<HTMLButtonElement>('[data-recusar]');
  const desfazer = q<HTMLButtonElement>('[data-desfazer]');
  const svgMoody = q<SVGSVGElement>('[data-moody-wrap] svg');

  // o Moody: com movimento reduzido ele não está no motor, e fica onde for posto
  const moody = () => obterMoody(svgMoody);
  let volta = 0;

  // o convite ao clique, um botão por vez: o mesmo anel da ponta da abertura, que passa do Enviar para o
  // Aceitar. Sai depois do clique (no Aceitar ou no Recusar, não volta). Com movimento reduzido o anel não
  // aparece, e o botão fica só destacado (cenas.css)
  const anel = document.createElement('span');
  anel.className = 'ponta-anel';
  anel.setAttribute('aria-hidden', 'true');
  let respondido = false;
  const convidar = () => {
    // no celular, com a câmera, a seção tem dois momentos (o Figma, depois o MCP): o convite é do que está à vista
    const m = sec.dataset.momento;
    const alvo =
      m === '2' ? (respondido ? null : aceitar) : m === '1' ? (enviar.dataset.estado !== 'enviado' ? enviar : null) : enviar.dataset.estado !== 'enviado' ? enviar : respondido ? null : aceitar;
    for (const b of [enviar, aceitar]) b.toggleAttribute('data-convite', b === alvo);
    if (!alvo) anel.remove();
    else if (anel.parentElement !== alvo) alvo.append(anel);
  };
  new IntersectionObserver(([e]) => sec.classList.toggle('fora', !e.isIntersecting)).observe(q('.cena'));
  sec.addEventListener('momento', convidar); // camera.ts avisa quando a rolagem troca de momento

  const bloco = (qual: 'pedido' | 'aceito' | 'recusado') => {
    for (const el of sec.querySelectorAll<HTMLElement>('[data-bloco]')) el.hidden = el.dataset.bloco !== qual;
  };
  const botaoEnviar = (estado: 'enviar' | 'enviado') => {
    enviar.dataset.estado = estado;
    enviar.setAttribute('aria-label', estado === 'enviar' ? 'Enviar' : 'Enviado');
    // fica focável depois de enviado, para o foco não se perder
    enviar.setAttribute('aria-disabled', String(estado === 'enviado'));
  };

  // o quadro 3, como a pessoa encontra a seção
  enviar.disabled = false;
  desfazer.disabled = false;
  botaoEnviar('enviar');
  bloco('pedido');
  sec.dataset.enviado = 'nao';
  (moody() ?? new Moody(svgMoody)).ficarEntre('present', 'present', 0);
  convidar();
  sec.dataset.pronto = ''; // daqui em diante as trocas têm transição

  enviar.addEventListener('click', () => {
    if (enviar.dataset.estado === 'enviado') return;
    botaoEnviar('enviado');
    convidar();
    aviso.textContent = 'Enviado. A Imagem Linha Kids está no canvas.';
    if (reduzido) {
      delete sec.dataset.enviado;
      return;
    }
    // só depois de o botão ficar verde: a linha nasce do plugin e a Imagem entra
    const traco = linha.getAttribute('mask') ? linha.ownerSVGElement!.querySelector<SVGPathElement>(`${linha.getAttribute('mask')!.slice(4, -1)} path`)! : mascarar(linha);
    traco.style.strokeDashoffset = '1';
    delete sec.dataset.enviado;
    const como = { easing: FREIO_LONGO, duration: ENTRA_MS, fill: 'backwards' } as const;
    traco.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { ...como, delay: BOTAO_MS });
    traco.style.strokeDashoffset = '0';
    const u = sec.querySelector<HTMLElement>('.cena')!.offsetWidth / desenhoAtual().w;
    imagem.animate(
      [
        { opacity: 0, transform: `translateY(${16 * u}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { ...como, delay: BOTAO_MS + ENTRA_MS * 0.75 },
    );
  });

  aceitar.addEventListener('click', () => {
    respondido = true;
    convidar();
    bloco('aceito');
    desfazer.focus({ preventScroll: true });
    aviso.textContent = 'Aceito: 1 Post e 1 Texto no canvas.';
    if (reduzido) return;
    // o Moody solta o painel, faz o rosto Aceito por 2 segundos e volta a ficar parado
    clearTimeout(volta);
    moody()?.irPara('aceito');
    volta = window.setTimeout(() => moody()?.irPara('solto'), ACEITO_MS);
  });

  recusar.addEventListener('click', () => {
    respondido = true;
    convidar();
    bloco('recusado');
    painel.focus({ preventScroll: true });
    aviso.textContent = 'Recusado.';
    if (!reduzido) moody()?.irPara('solto');
  });

  desfazer.addEventListener('click', () => {
    bloco('pedido');
    aceitar.focus({ preventScroll: true });
    aviso.textContent = 'Pedido de volta, esperando a sua aprovação.';
    if (reduzido) return;
    clearTimeout(volta);
    moody()?.irPara('present');
  });
}

const secao = document.querySelector<HTMLElement>('#de-fora');
if (secao) iniciar(secao);
