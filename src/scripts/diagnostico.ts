// TEMPORÁRIO (passo 5): o contador de quadros de ?camera=1&fps=1, para o teste no iPhone e no Safari.
// Sai antes das outras paradas (está na lista do dia de pôr no ar em docs/levantamento.md).

export function iniciar() {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText =
    'position:fixed;right:8px;bottom:8px;z-index:9999;background:rgba(0,0,0,.75);color:#4fd483;font:12px/1.4 ui-monospace,Menlo,monospace;padding:6px 8px;border-radius:6px;pointer-events:none;white-space:pre';
  document.body.append(el);
  let ultimo = performance.now();
  let desde = ultimo;
  let n = 0;
  let longos = 0;
  let pior = 0;
  (function quadro(agora: number) {
    const dt = agora - ultimo;
    ultimo = agora;
    n++;
    if (dt > 20) longos++;
    if (dt > pior) pior = dt;
    if (agora - desde >= 1000) {
      el.textContent = `${n} q/s\npior ${pior.toFixed(0)} ms\n>20 ms: ${longos}`;
      desde = agora;
      n = 0;
      longos = 0;
      pior = 0;
    }
    requestAnimationFrame(quadro);
  })(ultimo);
}
