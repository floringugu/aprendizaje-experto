import { spawnSync } from 'node:child_process';
import { cpSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { tableroEnTexto } from '../../scripts/arnes/comun/tablero.ts';
import { avisoDeTicketGrande } from '../../scripts/arnes/comun/tickets.ts';
import { repositorioConTickets, situacion, texto, ticket } from './tickets-de-prueba.ts';

describe('los tickets grandes', () => {
  const rutas = (cuantas: number): string =>
    `[${Array.from({ length: cuantas }, (_, i) => `src/f${String(i)}.ts`).join(', ')}]`;
  const avisoCon = (cuantas: number, estado = 'abierto'): string | undefined =>
    avisoDeTicketGrande(ticket('uno', { toca: rutas(cuantas), estado }));

  it('un ticket abierto con 11 rutas sale como grande', () => {
    expect(avisoCon(11)).toBeDefined();
    const tablero = tableroEnTexto(situacion({ tickets: [ticket('uno', { toca: rutas(11) })] }));
    expect(tablero).toMatch(/grande: 11 rutas/);
  });

  it('uno con 10 rutas no, y una carpeta o un patrón cuentan como una entrada', () => {
    expect(avisoCon(10)).toBeUndefined();
    const sin = tableroEnTexto(situacion({ tickets: [ticket('uno', { toca: rutas(10) })] }));
    expect(sin).not.toMatch(/grande/);
    const toca = `[${Array.from({ length: 10 }, () => 'src/carpeta/').join(', ')}, tests/*.ts]`;
    expect(avisoDeTicketGrande(ticket('uno', { toca }))).toMatch(/11 rutas/);
  });

  it('uno hecho o descartado con 11 rutas no se avisa', () => {
    expect(avisoCon(11, 'hecho')).toBeUndefined();
    expect(avisoCon(11, 'descartado')).toBeUndefined();
  });

  it('npm run tickets sale con 0 aunque haya un ticket grande, y lo avisa', () => {
    const raiz = repositorioConTickets({ uno: texto({ toca: rutas(11) }) });
    cpSync(path.join(import.meta.dirname, '..', '..', 'scripts', 'arnes'), path.join(raiz, 'scripts', 'arnes'), {
      recursive: true,
    });
    symlinkSync(path.join(import.meta.dirname, '..', '..', 'node_modules'), path.join(raiz, 'node_modules'));
    const { status, stderr, stdout } = spawnSync('node', ['scripts/arnes/tickets.ts', 'comprobar'], {
      cwd: raiz,
      encoding: 'utf8',
    });
    expect(stderr).toMatch(/Aviso: uno es grande: 11 rutas/);
    expect(stdout).toMatch(/Tickets bien escritos/);
    expect(status).toBe(0);
  });
});
