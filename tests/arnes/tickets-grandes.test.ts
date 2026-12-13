import { spawnSync } from 'node:child_process';
import { cpSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { avisoDeTicketGrande } from '../../scripts/arnes/comun/estado-tickets.ts';
import { tableroEnTexto } from '../../scripts/arnes/comun/tablero.ts';
import { repositorioConCommit } from './temporal.ts';
import { situacion, texto, ticket } from './tickets-de-prueba.ts';

/** Repositorio con el área MATE en features/ y los tickets `ficheros` (id → texto). */
function repositorioConTickets(ficheros: Readonly<Record<string, string>>): string {
  const feature = '# language: es\n@MATE\nCaracterística: MATE\n\n  @MATE-1.1\n  Escenario: E\n    Dado algo\n';
  const tickets = Object.fromEntries(Object.entries(ficheros).map(([id, t]) => [`docs/tickets/${id}.md`, t]));
  return repositorioConCommit({ 'features/MATE.feature': feature, ...tickets });
}

describe('los tickets grandes', () => {
  const rutas = (cuantas: number): string =>
    `[${Array.from({ length: cuantas }, (_, i) => `src/f${String(i)}.ts`).join(', ')}]`;
  const avisos = (cuantas: number, estado = 'abierto'): string[] =>
    [ticket('uno', { toca: rutas(cuantas), estado })].flatMap((t) => avisoDeTicketGrande(t) ?? []);

  it('un ticket abierto con 11 rutas sale como grande', () => {
    expect(avisos(11)).toHaveLength(1);
    const texto = tableroEnTexto(situacion({ tickets: [ticket('uno', { toca: rutas(11) })] }));
    expect(texto).toMatch(/grande: 11 rutas/);
  });

  it('uno con 10 rutas no, y una carpeta o un patrón cuentan como una entrada', () => {
    expect(avisos(10)).toEqual([]);
    const toca = `[${Array.from({ length: 10 }, () => 'src/carpeta/').join(', ')}, tests/*.ts]`;
    expect(avisoDeTicketGrande(ticket('uno', { toca }))).toMatch(/11 rutas/);
  });

  it('uno hecho o descartado con 11 rutas no se avisa', () => {
    expect(avisos(11, 'hecho')).toEqual([]);
    expect(avisos(11, 'descartado')).toEqual([]);
  });

  it('npm run tickets sale con 0 aunque haya un ticket grande, y lo avisa', () => {
    const raiz = repositorioConTickets({ grande: texto({ toca: rutas(11) }) });
    cpSync(path.join(import.meta.dirname, '..', '..', 'scripts', 'arnes'), path.join(raiz, 'scripts', 'arnes'), {
      recursive: true,
    });
    symlinkSync(path.join(import.meta.dirname, '..', '..', 'node_modules'), path.join(raiz, 'node_modules'));
    const { status, stderr, stdout } = spawnSync('node', ['scripts/arnes/tickets.ts', 'comprobar'], {
      cwd: raiz,
      encoding: 'utf8',
    });
    expect(stderr).toMatch(/Aviso: grande es grande: 11 rutas/);
    expect(stdout).toMatch(/Tickets bien escritos/);
    expect(status).toBe(0);
  });
});
