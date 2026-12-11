// Las cuentas de Claude de los hijos (docs/plan.md §6, «El orquestador»): un token OAuth por fichero
// en ~/.config/claude-hijos/ («oauth-token», «oauth-token-2»…), nunca el /login del dueño. Aquí solo
// hay funciones puras: qué cuenta toca y con qué entorno se lanza el hijo. El estado de cada cuenta
// (agotada hasta una hora, caída) lo guarda estado.ts.

/** Los ficheros de token que son cuentas. «oauth-token.anterior», por ejemplo, no lo es. */
const FICHERO_DE_CUENTA = /^oauth-token(-\d+)?$/;

/** Sin «resetsAt» en el stream, una cuenta agotada se vuelve a probar al cabo de una hora. */
export const AGOTADA_SIN_REINICIO_MS = 60 * 60 * 1000;

export interface EstadoDeCuenta {
  /** Fecha ISO hasta la que la cuenta está agotada. */
  readonly agotadaHasta?: string;
  /** Por qué la cuenta no vale (no es el límite): se salta hasta que el dueño la arregle. */
  readonly caida?: string;
}

export type EstadosDeCuentas = Readonly<Record<string, EstadoDeCuenta>>;

/** Las cuentas de la carpeta de tokens, en orden: «oauth-token», «oauth-token-2», «oauth-token-3»… */
export function cuentasDeLosHijos(ficheros: readonly string[]): string[] {
  const numero = (nombre: string): number => Number(/-(\d+)$/.exec(nombre)?.[1] ?? '1');
  return ficheros.filter((nombre) => FICHERO_DE_CUENTA.test(nombre)).toSorted((a, b) => numero(a) - numero(b));
}

function disponible(estado: EstadoDeCuenta | undefined, ahora: Date): boolean {
  if (estado?.caida !== undefined) return false;
  return estado?.agotadaHasta === undefined || new Date(estado.agotadaHasta) <= ahora;
}

/** Las cuentas que no están caídas ni agotadas, en orden, empezando por `preferida` si lo está. */
export function cuentasDisponibles(
  cuentas: readonly string[],
  estados: EstadosDeCuentas,
  { ahora, preferida }: { readonly ahora: Date; readonly preferida?: string | undefined },
): string[] {
  const libres = cuentas.filter((cuenta) => disponible(estados[cuenta], ahora));
  return preferida !== undefined && libres.includes(preferida)
    ? [preferida, ...libres.filter((cuenta) => cuenta !== preferida)]
    : libres;
}

/** Lo que se hace cuando ninguna cuenta está disponible. */
export type SinCuenta =
  /** Esperar a que la primera agotada se reinicie. */
  | { readonly tipo: 'esperar'; readonly hasta: Date }
  /** Todas están caídas: el ticket va a la cola del dueño. */
  | { readonly tipo: 'sin-cuentas' };

/** Sin cuenta disponible: esperar al reinicio más cercano de las agotadas, o, si todas están caídas, la cola. */
export function sinCuentaDisponible(cuentas: readonly string[], estados: EstadosDeCuentas): SinCuenta {
  const reinicios = cuentas.flatMap((cuenta) => {
    const estado = estados[cuenta];
    return estado?.caida === undefined && estado?.agotadaHasta !== undefined ? [new Date(estado.agotadaHasta)] : [];
  });
  if (reinicios.length === 0) return { tipo: 'sin-cuentas' };
  return { tipo: 'esperar', hasta: new Date(Math.min(...reinicios.map((fecha) => fecha.getTime()))) };
}

/** El estado de la cuenta que acaba de llegar a su límite: agotada hasta su reinicio o, sin él, una hora. */
export function agotada(reinicio: Date | undefined, ahora: Date): EstadoDeCuenta {
  const hasta = reinicio ?? new Date(ahora.getTime() + AGOTADA_SIN_REINICIO_MS);
  return { agotadaHasta: hasta.toISOString() };
}

/**
 * El entorno del hijo: el del orquestador sin lo que deja una sesión de Claude Code que lo lance
 * (CLAUDECODE, todo CLAUDE_CODE_*, ANTHROPIC_API_KEY), con el token de la cuenta y sin el tope de
 * 10 minutos a lo que corre en segundo plano, que mata al subagente que sigue trabajando (plan §5).
 */
export function entornoDelHijo(base: NodeJS.ProcessEnv, token: string): NodeJS.ProcessEnv {
  const limpio = Object.fromEntries(
    Object.entries(base).filter(
      ([clave]) => clave !== 'CLAUDECODE' && clave !== 'ANTHROPIC_API_KEY' && !clave.startsWith('CLAUDE_CODE_'),
    ),
  );
  return { ...limpio, CLAUDE_CODE_OAUTH_TOKEN: token, CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS: '0' };
}
