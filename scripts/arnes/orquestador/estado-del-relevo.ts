// Lo que el orquestador le pasa a la conversación nueva tras un relevo (docs/plan.md §6): la nota del
// carril y el estado que el programa lee sin IA (commits, git status y PR).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { git } from '../comun/git.ts';
import { RAMA_DE_ORIGEN } from '../comun/ramas.ts';
import { prActual } from './procesos.ts';
import type { PrDelCarril } from './reglas-de-parada.ts';

/** Lo que el programa lee del carril sin IA para quien sigue tras un relevo. */
export interface EstadoDelCarril {
  readonly nota: string;
  readonly commits: string;
  readonly cambios: string;
  readonly pr: PrDelCarril | undefined;
}

function textoDelPr(pr: PrDelCarril | undefined): string {
  if (pr === undefined) return 'sin PR todavía.';
  const ci = { verde: 'en verde', rojo: `en rojo (${pr.rojas.join(', ')})`, pendiente: 'sin terminar' }[pr.ci];
  const fusion = pr.fusionAutomatica ? 'con la fusión automática activada' : 'sin la fusión automática';
  return `#${String(pr.numero)}, ${pr.estado}, CI ${ci}, ${fusion}.`;
}

/** La parte de la petición que sigue a un relevo: la nota y el estado del carril. */
export function peticionConElEstado({ nota, commits, cambios, pr }: EstadoDelCarril): string {
  const vacio = (texto: string, si: string): string => (texto.trim() === '' ? si : texto.trimEnd());
  return [
    'Sigues un carril tras un relevo. El programa ya ha leído esto por ti: no repitas git, gh ni make para saberlo (fíate de la nota).',
    '',
    '## Nota del relevo (reports/relevo.md; bórrala tras leerla)',
    nota.trim(),
    '',
    '## Commits del carril sobre origin/main (git log --oneline origin/main..HEAD)',
    vacio(commits, '(ninguno)'),
    '',
    '## git status --short',
    vacio(cambios, '(limpio)'),
    '',
    `## PR\n${textoDelPr(pr)}`,
  ].join('\n');
}

/** El estado para la sesión nueva tras un relevo; undefined sin nota (la petición queda como siempre). */
export function estadoTrasElRelevo(directorio: string): string | undefined {
  const ruta = path.join(directorio, 'reports', 'relevo.md');
  if (!existsSync(ruta)) return undefined;
  const nota = readFileSync(ruta, 'utf8');
  const commits = git(directorio, ['log', '--oneline', `${RAMA_DE_ORIGEN}..HEAD`]).salida;
  const cambios = git(directorio, ['status', '--short']).salida;
  return peticionConElEstado({ nota, commits, cambios, pr: prActual(directorio) });
}
