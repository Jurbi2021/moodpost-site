// Os estados da ponta da conexão que o Moody entrega na abertura (docs/movimento.md, item 5).

export type EstadoPonta = 'esperando' | 'segurando' | 'ligando' | 'voltando' | 'encaixada';
export type Evento =
  | 'pegar' // a pessoa pegou a ponta com o mouse ou o dedo
  | 'soltar-na-porta'
  | 'soltar-fora' // também quando o gesto é cancelado ou a página rola
  | 'ligar' // pelo teclado: a ponta vai sozinha até o Post
  | 'chegou'; // a animação (de volta ou de ida) acabou

export function proximo(estado: EstadoPonta, evento: Evento): EstadoPonta {
  if (estado === 'encaixada') return 'encaixada';
  switch (evento) {
    case 'pegar':
      return 'segurando';
    case 'ligar':
      return 'ligando';
    case 'soltar-na-porta':
      return estado === 'segurando' ? 'encaixada' : estado;
    case 'soltar-fora':
      return estado === 'segurando' ? 'voltando' : estado;
    case 'chegou':
      return estado === 'ligando' ? 'encaixada' : estado === 'voltando' ? 'esperando' : estado;
  }
}
