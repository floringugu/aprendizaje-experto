// Lógica de los hooks que exigen una comprobación en verde (docs/plan.md §5):
//   - exigir-check-push.ts (PreToolUse en Bash): Claude no sube trabajo a GitHub (git push, gh pr create)
//     mientras falle la comprobación de su fase (make check, make check-specs o make check-aceptacion).
//     El PR de un ticket nuevo, que solo añade tickets a origin/main, solo exige que estén bien escritos;
//   - exigir-check-implementador.ts (SubagentStop): el implementador no devuelve su encargo mientras
//     falle make check-implementador.
// Separada de los hooks para poder probarla con tests unitarios.
import { areasCerradasDe } from './alcance.ts';
import { OBJETIVO_DEL_IMPLEMENTADOR } from './fases.ts';
import { git } from './git.ts';
import { RAMA_DE_ORIGEN } from './ramas.ts';
import { CARPETA_DE_TICKETS, problemasDeLosTickets, ticketsDe } from './tickets.ts';

export const MARCA_DECISION_PENDIENTE = '[DECISIÓN PENDIENTE]';

const LINEAS_DE_SALIDA = 150;

/**
 * ¿El comando de Bash sube trabajo a GitHub? Se mira el texto: `git -C <ruta> push` se escapa, y un
 * `echo "git push"` también pasa por la comprobación.
 */
export function subeAGitHub(comando: string): boolean {
  return /\bgit\s+push\b|\bgh\s+pr\s+create\b/.test(comando);
}

/** Paso de make que ha fallado, según la línea «✗ Falla el paso «…».» del Makefile. */
export function pasoQueFalla(salida: string): string {
  return /✗ Falla el paso «([^»]+)»/.exec(salida)?.[1] ?? 'desconocido';
}

export interface Fallo {
  /** Objetivo de make que se ha ejecutado: check, check-specs o check-aceptacion. */
  readonly objetivo: string;
  readonly paso: string;
  /** Salida completa de make. */
  readonly salida: string;
}

/** Lo que ve Claude cuando el hook le niega el git push o el gh pr create. */
export function motivoDeBloqueo({ objetivo, paso, salida }: Fallo): string {
  return (
    `make ${objetivo} falla en el paso «${paso}»: no puedes hacer git push ni gh pr create hasta que pase. ` +
    'Arregla la causa, no la comprobación (un cambio en el arnés espera al visto bueno del dueño). ' +
    'Si necesitas una decisión del dueño (un escenario o un parámetro que parece incorrecto, una dependencia nueva…), ' +
    `explícala y termina tu mensaje con ${MARCA_DECISION_PENDIENTE}.\n\n` +
    `Últimas líneas de make ${objetivo}:\n\n${ultimasLineas(salida)}`
  );
}

function ultimasLineas(salida: string): string {
  return salida.trimEnd().split('\n').slice(-LINEAS_DE_SALIDA).join('\n');
}

// ---------------------------------------------------------------------------
// El PR de un ticket nuevo (docs/plan.md §6, «El PR de un ticket nuevo»)
// ---------------------------------------------------------------------------

/**
 * La rama que sube `comando` si es una sola orden, `git push [-u] origin <rama>` o `gh pr create` con
 * `--head <rama>` (o `-H`), sin comillas, variables, refspecs con «:» ni otras órdenes; undefined en
 * cualquier otro caso. Es la forma de la receta del PR de un ticket nuevo: lo demás pasa por la
 * comprobación de la fase.
 */
function ramaQueSube(comando: string): string | undefined {
  // Una sola orden con palabras sueltas: sin saltos de línea, ; & | $ ` ' " ( ) < > ni «:».
  if (!/^[\w \t./=-]+$/.test(comando)) return undefined;
  const [programa, orden, ...argumentos] = comando.trim().split(/[ \t]+/);
  if (programa === 'git' && orden === 'push') return ramaDelPush(argumentos);
  if (programa === 'gh' && orden === 'pr' && argumentos[0] === 'create') return ramaDelPr(argumentos.slice(1));
  return undefined;
}

function ramaDelPush(argumentos: readonly string[]): string | undefined {
  const [remoto, rama, ...resto] = argumentos.filter(
    (argumento) => argumento !== '-u' && argumento !== '--set-upstream',
  );
  return remoto === 'origin' && resto.length === 0 ? nombreDeRama(rama) : undefined;
}

function ramaDelPr(argumentos: readonly string[]): string | undefined {
  const ramas = argumentos.flatMap((argumento, indice) => {
    if (argumento === '--head' || argumento === '-H') return [argumentos[indice + 1]];
    return argumento.startsWith('--head=') ? [argumento.slice('--head='.length)] : [];
  });
  return ramas.length === 1 ? nombreDeRama(ramas[0]) : undefined;
}

/** `rama` si puede ser el nombre de una rama, y no una opción: empieza por una letra o un número. */
function nombreDeRama(rama: string | undefined): string | undefined {
  return rama !== undefined && /^[A-Za-z0-9]/.test(rama) ? rama : undefined;
}

export interface PushDeTickets {
  readonly rama: string;
  /** Lo que tienen mal los tickets de la rama, como en npm run tickets; vacío si están bien escritos. */
  readonly problemas: readonly string[];
}

/**
 * Si `comando` sube el PR de un ticket nuevo, su rama y los problemas de sus tickets; undefined si no:
 * ramaQueSube no reconoce el comando, o la rama de `raiz` no solo añade tickets a origin/main.
 */
export function pushDeTickets(raiz: string, comando: string): PushDeTickets | undefined {
  const rama = ramaQueSube(comando);
  if (rama === undefined || !soloAnadeTickets(raiz, rama)) return undefined;
  return { rama, problemas: problemasDeLosTicketsDeLaRama(raiz, rama) };
}

/**
 * ¿El diff de `rama` desde su base común con origin/main (git diff origin/main...rama) tiene algún
 * fichero, y todos son nuevos y de docs/tickets/? No, si git no encuentra la rama.
 */
function soloAnadeTickets(raiz: string, rama: string): boolean {
  const { codigo, salida } = git(raiz, ['diff', '--name-status', '--no-renames', `${RAMA_DE_ORIGEN}...${rama}`]);
  if (codigo !== 0) return false;
  const cambios = salida.split('\n').filter((linea) => linea !== '');
  const ticketNuevo = new RegExp(`^A\t${CARPETA_DE_TICKETS}/[^/]+\\.md$`);
  return cambios.length > 0 && cambios.every((cambio) => ticketNuevo.test(cambio));
}

/**
 * Los problemas de los tickets del commit de `rama` (problemasDeLosTickets), con las áreas cerradas
 * de su config/alcance.json. Las features y las rutas de «toca» salen del árbol de trabajo de `raiz`:
 * en el PR, la CI lo comprueba todo sobre el commit.
 */
function problemasDeLosTicketsDeLaRama(raiz: string, rama: string): string[] {
  const alcance = git(raiz, ['show', `${rama}:config/alcance.json`]);
  const cerradas = areasCerradasDe(alcance.codigo === 0 ? alcance.salida : undefined);
  return problemasDeLosTickets(raiz, ticketsDe(raiz, rama), cerradas);
}

/** Lo que ve Claude cuando sube el PR de un ticket nuevo con sus tickets bien escritos. */
export function avisoDePushDeTickets(rama: string): string {
  return (
    `${rama} solo añade tickets a ${RAMA_DE_ORIGEN}, y están bien escritos: sube sin la comprobación de ` +
    'la fase (docs/plan.md §6, «El PR de un ticket nuevo»).'
  );
}

/** Lo que ve Claude cuando el hook le niega el push del PR de un ticket nuevo. */
export function motivoDeBloqueoDeTickets({ rama, problemas }: PushDeTickets): string {
  return (
    `${rama} solo añade tickets a ${RAMA_DE_ORIGEN}, pero no están bien escritos: no puedes hacer git push ` +
    'ni gh pr create hasta que lo estén. Arréglalos en el carril y vuelve a crear la rama con la receta ' +
    `(CLAUDE.md, «Ticket nuevo»).\n\n${problemas.join('\n')}`
  );
}

// ---------------------------------------------------------------------------
// Hook SubagentStop del implementador
// ---------------------------------------------------------------------------

export interface FalloDelImplementador {
  readonly paso: string;
  /** Salida completa de make. */
  readonly salida: string;
}

/**
 * El hook SubagentStop bloquea al implementador una sola vez: si ya está continuando por un bloqueo
 * (stop_hook_active), le deja devolver el encargo en rojo (exigir-check-implementador.ts).
 */
export function motivoDeBloqueoDelImplementador({ paso, salida }: FalloDelImplementador): string {
  return (
    `make ${OBJETIVO_DEL_IMPLEMENTADOR} falla en el paso «${paso}» y no puedes devolver el encargo ` +
    'hasta que pase. Arregla la causa en los ficheros de tu encargo, no la comprobación. Si la causa está ' +
    'fuera de ellos, en las firmas o en la especificación, explícalo y termina con ' +
    `${MARCA_DECISION_PENDIENTE}. Es tu único intento: antes de cambiar nada, escribe en una sola frase el ` +
    'mecanismo exacto del fallo. Si aun así sigue fallando, devuelve el encargo en ROJO con esa frase.\n\n' +
    `Últimas líneas de make ${OBJETIVO_DEL_IMPLEMENTADOR}:\n\n${ultimasLineas(salida)}`
  );
}
