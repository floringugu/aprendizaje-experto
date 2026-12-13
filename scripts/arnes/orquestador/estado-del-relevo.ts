// Lo que el orquestador le pasa a la conversación nueva tras un relevo (docs/plan.md §6): la nota del
// carril y el estado que el programa lee sin IA (commits, git status y PR).
import { existsSync, readFileSync } from 'node:fs';
import { git } from '../comun/git.ts';
import type { ResultadoGit } from '../comun/git.ts';
import { RAMA_DE_ORIGEN } from '../comun/ramas.ts';
import { rutaDelRelevo } from '../comun/relevo.ts';
import { prActual } from './procesos.ts';
import type { PrDelCarril } from './reglas-de-parada.ts';

/** Lo que el programa lee del carril sin IA para quien sigue tras un relevo. */
export interface EstadoDelCarril {
  readonly nota: string;
  readonly commits: string;
  readonly cambios: string;
  readonly pr: PrDelCarril | undefined;
}

const LOG = ['log', '--oneline', `${RAMA_DE_ORIGEN}..HEAD`];
const STATUS = ['status', '--short'];

function textoDelPr(pr: PrDelCarril | undefined): string {
  if (pr === undefined) return 'sin PR todavía, o gh no pudo leerlo (si lo necesitas, míralo con gh pr view).';
  const ci = { verde: 'en verde', rojo: `en rojo (${pr.rojas.join(', ')})`, pendiente: 'sin terminar' }[pr.ci];
  const fusion = pr.fusionAutomatica ? 'con la fusión automática activada' : 'sin la fusión automática';
  return `#${String(pr.numero)}, ${pr.estado}, CI ${ci}, ${fusion}.`;
}

const MAXIMO_DE_LINEAS = 60;

/** La salida de git recortada; si git falló lo dice, en vez de dejar un texto vacío que se lea como «sin nada». */
export function salidaRecortada({ codigo, salida, errores }: ResultadoGit): string {
  if (codigo !== 0) return `(no se pudo leer: ${errores.trim() || `git terminó con el código ${String(codigo)}`})`;
  const lineas = salida.trimEnd().split('\n');
  if (lineas.length <= MAXIMO_DE_LINEAS) return salida;
  return [...lineas.slice(0, MAXIMO_DE_LINEAS), `… y ${String(lineas.length - MAXIMO_DE_LINEAS)} más`].join('\n');
}

/** La parte de la petición que sigue a un relevo: la nota y el estado del carril. */
export function textoDelEstado({ nota, commits, cambios, pr }: EstadoDelCarril): string {
  const conAvisoSiVacio = (texto: string, si: string): string => (texto.trim() === '' ? si : texto.trimEnd());
  return [
    'Sigues un carril tras un relevo. El programa ya ha leído esto por ti: no repitas git, gh ni make para saberlo (fíate de la nota).',
    '',
    '## Nota del relevo (reports/relevo.md; bórrala tras leerla)',
    nota.trim(),
    '',
    `## Commits del carril sobre ${RAMA_DE_ORIGEN} (git ${LOG.join(' ')})`,
    conAvisoSiVacio(commits, '(ninguno)'),
    '',
    `## git ${STATUS.join(' ')}`,
    conAvisoSiVacio(cambios, '(limpio)'),
    '',
    `## PR\n${textoDelPr(pr)}`,
  ].join('\n');
}

/** El estado para la sesión nueva tras un relevo; undefined sin nota (la petición queda como siempre). */
export function estadoTrasElRelevo(directorio: string): string | undefined {
  const ruta = rutaDelRelevo(directorio);
  if (!existsSync(ruta)) return undefined;
  const nota = readFileSync(ruta, 'utf8');
  const commits = salidaRecortada(git(directorio, LOG));
  const cambios = salidaRecortada(git(directorio, STATUS));
  return textoDelEstado({ nota, commits, cambios, pr: prActual(directorio) });
}
