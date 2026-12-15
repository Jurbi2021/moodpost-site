// O aviso de cookies e o Google Analytics (docs/movimento.md, "O aviso de cookies").
// A regra que manda: nada do Google carrega antes do Aceitar (nem o gtag.js, nem cookie, nem requisição).
// A escolha fica no navegador (localStorage). Este arquivo só roda se a página tem o aviso, e o aviso só
// existe se o build tem o ID da propriedade (PUBLIC_GA_ID em .env.production).

import { CHAVE_ESCOLHA, cookiesExpirados, idValido, lerEscolha, paramsDoConfig, type Escolha } from './cookies-regras.ts';

const aviso = document.querySelector<HTMLElement>('[data-aviso-cookies]');
const ID = aviso?.dataset.gaId;

const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const vistas = new Set<string>();
let carregado = false;
let desligado = false;
let devolverFoco: HTMLElement | null = null;

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    [chave: `ga-disable-${string}`]: boolean | undefined;
  }
}

function escolhaGuardada(): Escolha {
  try {
    return lerEscolha(localStorage.getItem(CHAVE_ESCOLHA));
  } catch {
    return null; // armazenamento bloqueado: é como não ter escolha, e o Google não carrega
  }
}

function guardar(e: Exclude<Escolha, null>) {
  try {
    localStorage.setItem(CHAVE_ESCOLHA, e);
  } catch {
    /* sem armazenamento, o aviso volta na próxima visita */
  }
}

/** Baixa o gtag.js e liga a propriedade. É o único lugar da página que fala com o Google. */
function carregarGoogle() {
  if (!idValido(ID) || carregado) return;
  carregado = true;
  desligado = false;
  window[`ga-disable-${ID}`] = false;
  window.dataLayer = window.dataLayer || [];
  // o gtag.js só entende o objeto `arguments`, e não um array
  window.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  // fora de moodpost.com.br (workers.dev, localhost, preview) o acesso é de teste: debug_mode leva ao filtro
  // de tráfego de desenvolvedor do GA4, e ele não entra nos relatórios
  window.gtag('config', ID, paramsDoConfig(location.hostname));
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID)}`;
  document.head.append(s);
}

/** Para a coleta e apaga os cookies do GA. O script já baixado fica inerte até a página recarregar. */
function pararGoogle() {
  if (!idValido(ID)) return;
  desligado = true;
  window[`ga-disable-${ID}`] = true;
  for (const c of cookiesExpirados(ID, location.hostname)) document.cookie = c;
}

let atual: string | null = null;

/**
 * Chamada quando uma seção assenta. Só envia o evento `secao_vista` (uma vez por seção) para quem aceitou.
 * Quem aceita agora recebe a seção que está na tela, e nenhuma das que viu antes de aceitar.
 */
export function secaoVista(id: string) {
  atual = id;
  if (!carregado || desligado || vistas.has(id)) return;
  vistas.add(id);
  window.gtag?.('event', 'secao_vista', { secao_id: id });
}

// ---- o aviso: entra e sai por opacity (Suave); com movimento reduzido, na hora ----------------------------
let fechando = 0;
function mostrar(comFoco: boolean) {
  if (!aviso) return;
  clearTimeout(fechando);
  aviso.hidden = false;
  if (comFoco) devolverFoco = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  // um quadro com o aviso já no lugar e transparente, para a transição valer
  requestAnimationFrame(() => {
    aviso.classList.add('visivel');
    if (comFoco) aviso.focus({ preventScroll: true });
  });
}
function esconder() {
  if (!aviso) return;
  aviso.classList.remove('visivel');
  fechando = window.setTimeout(() => (aviso.hidden = true), reduzido ? 0 : 200);
  devolverFoco?.focus({ preventScroll: true });
  devolverFoco = null;
}

function escolher(e: Exclude<Escolha, null>) {
  guardar(e);
  if (e === 'aceito') {
    carregarGoogle();
    if (atual) secaoVista(atual);
  } else pararGoogle();
  esconder();
}

if (aviso && idValido(ID)) {
  aviso.querySelector('[data-cookies-aceitar]')?.addEventListener('click', () => escolher('aceito'));
  aviso.querySelector('[data-cookies-recusar]')?.addEventListener('click', () => escolher('recusado'));
  // o link "Privacidade e cookies" do fim abre o aviso de novo
  document.addEventListener('click', (ev) => {
    if ((ev.target as Element).closest('[data-abrir-cookies]')) mostrar(true);
  });

  const escolha = escolhaGuardada();
  if (escolha === 'aceito') carregarGoogle();
  else if (escolha === null) {
    // o aviso espera a abertura assentar (o script do <head> tira `js-abertura` em até 3 s)
    const html = document.documentElement;
    const pronto = () => mostrar(false);
    if (!html.classList.contains('js-abertura')) setTimeout(pronto, 600);
    else {
      const obs = new MutationObserver(() => {
        if (html.classList.contains('js-abertura')) return;
        obs.disconnect();
        setTimeout(pronto, 300);
      });
      obs.observe(html, { attributes: true, attributeFilter: ['class'] });
    }
  }
}
