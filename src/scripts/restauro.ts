// Ao recarregar ou voltar no histórico, a câmera volta ao começo da seção em que a pessoa estava (a mesma
// conta de quando o celular gira). A conta é pura, para dar para testar; quem guarda e rola é camera.ts.

export type TipoDeNavegacao = 'navigate' | 'reload' | 'back_forward' | 'prerender' | string | undefined;

/**
 * Qual seção restaurar ao carregar, ou `null` para começar no topo.
 * - recarregar e voltar no histórico: a seção guardada ao sair (ou ao girar o celular), se for uma seção;
 * - visita nova: o `#hash` da URL, se for uma seção (um link compartilhado); senão, o topo.
 */
export function secaoParaRestaurar(tipo: TipoDeNavegacao, guardada: string | null, hash: string, ids: readonly string[]): string | null {
  const valida = (id: string | null) => (id && id !== ids[0] && ids.includes(id) ? id : null);
  if (tipo === 'reload' || tipo === 'back_forward') return valida(guardada);
  return valida(hash.replace(/^#/, ''));
}
