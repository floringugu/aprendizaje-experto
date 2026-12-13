// Las órdenes que el adaptador de agy niega antes de los hooks (ticket arnes-motor-agy, decisión 2):
// agy lleva el ticket hasta el PR, pero no lo fusiona, no lo aprueba y no toca los ajustes del
// repositorio. A Claude se lo prohíbe CLAUDE.md («Prohibido»); a agy, que no lee esa regla con la misma
// fiabilidad, se lo niega el adaptador. La fusión automática la activa el orquestador.

/** Cada orden prohibida, con el motivo que se le da a agy. */
const PROHIBIDAS: readonly { readonly patron: RegExp; readonly motivo: string }[] = [
  {
    patron: /\bgh\s+pr\s+merge\b/,
    motivo: 'gh pr merge: la fusión automática la activa el orquestador cuando ve los revisores',
  },
  { patron: /\bgh\b[^\n;|&]*\s--admin\b/, motivo: '--admin: el bypass del ruleset es del dueño' },
  {
    patron: /\bgh\s+pr\s+review\b[^\n;|&]*\s(--approve|-a)\b/,
    motivo: 'aprobar un PR: la aprobación es del dueño',
  },
  {
    patron: /\bgh\s+(api\b[^\n;|&]*(rulesets|\/protection)|ruleset\s+(create|edit|delete)|repo\s+edit)\b/,
    motivo: 'los rulesets y los ajustes del repositorio no se tocan',
  },
  {
    patron: /\bgh\s+auth\s+(switch|login|token|logout)\b|\bGH_TOKEN=(\s|$|["']{2})/,
    motivo: 'la cuenta de gh no se cambia: la del dueño es de administrador',
  },
];

/**
 * El motivo por el que el adaptador niega la orden de Bash `orden`, o undefined si no está prohibida:
 * gh pr merge, --admin en una orden de gh, aprobar un PR con gh pr review, tocar los rulesets o los
 * ajustes del repositorio, y cambiar la cuenta de gh (CLAUDE.md, «Prohibido»).
 */
export function motivoDeOrdenProhibida(orden: string): string | undefined {
  const prohibida = PROHIBIDAS.find(({ patron }) => patron.test(orden));
  return prohibida === undefined ? undefined : `Orden prohibida con agy: ${prohibida.motivo}.`;
}
