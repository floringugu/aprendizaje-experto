// La orden «parte» (scripts/arnes/orquestador/ordenes.ts): calcula el parte, lo imprime y, salvo en seco,
// lo guarda en partes/<sello>.json. Con una carpeta del orquestador real; lo que mira GitHub y git (gh, el
// fetch, los tickets de origin/main) y el llavero de gh son dobles. La hora está parada: el sello del
// fichero y el «desde» de cada parte salen de ella.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import type { Estado, Situacion } from '../../scripts/arnes/comun/estado-tickets.ts';
import type { Ticket } from '../../scripts/arnes/comun/tickets.ts';
import { anotarEnLaCola } from '../../scripts/arnes/orquestador/cola.ts';
import { abrirAlmacen, selloDeFecha } from '../../scripts/arnes/orquestador/estado.ts';
import { ordenParte } from '../../scripts/arnes/orquestador/ordenes.ts';
import type { Fusionado } from '../../scripts/arnes/orquestador/parte.ts';
import { propio } from './orquestador-de-prueba.ts';
import { directorioTemporal } from './temporal.ts';
import { carril, situacion, ticket } from './tickets-de-prueba.ts';

const dobles = vi.hoisted(() => ({
  prsFusionadosDesde: vi.fn<(directorio: string, desde: Date) => Fusionado[] | undefined>(),
  tokensDeLosHijos: vi.fn<(carpeta: string) => Map<string, string>>(),
  tokenDeGitHub: vi.fn<() => string | undefined>(),
  traerOrigen: vi.fn<(raiz: string) => string | undefined>(),
  prsAbiertos: vi.fn<(raiz: string) => Map<string, number>>(),
  situacionDelRepositorio: vi.fn<(raiz: string, prs: ReadonlyMap<string, number>) => Situacion>(),
  estadoDeLosTickets: vi.fn<(situacion: Situacion) => { ticket: Ticket; estado: Estado }[]>(),
}));

vi.mock('../../scripts/arnes/orquestador/procesos.ts', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  prsFusionadosDesde: dobles.prsFusionadosDesde,
  tokensDeLosHijos: dobles.tokensDeLosHijos,
  tokenDeGitHub: dobles.tokenDeGitHub,
}));
vi.mock('../../scripts/arnes/comun/ramas.ts', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  traerOrigen: dobles.traerOrigen,
}));
vi.mock('../../scripts/arnes/comun/estado-tickets.ts', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  prsAbiertos: dobles.prsAbiertos,
  situacionDelRepositorio: dobles.situacionDelRepositorio,
  estadoDeLosTickets: dobles.estadoDeLosTickets,
}));

const PRINCIPAL = '/principal';
const PRIMERO = new Date('2026-12-12T08:00:00.000Z');
const SEGUNDO = new Date('2026-12-12T09:30:00.000Z');
const TERCERO = new Date('2026-12-12T10:00:00.000Z');

let dicho: MockInstance<typeof console.log>;
let error: MockInstance<typeof console.error>;

/** Los tickets que origin/main tiene listos ahora; otro más, en curso, que no cuenta. */
function conListos(...ids: readonly string[]): void {
  const listos = ids.map((id) => ({ ticket: ticket(id), estado: { tipo: 'listo' } as const }));
  dobles.estadoDeLosTickets.mockReturnValue([...listos, { ticket: ticket('en-curso'), estado: { tipo: 'curso' } }]);
}

/** Hace el parte a la hora dada y devuelve lo que ha impreso. */
function parteA(hora: Date, { carpeta, enSeco }: { carpeta: string; enSeco: boolean }): string {
  vi.setSystemTime(hora);
  dicho.mockClear();
  expect(ordenParte({ principal: PRINCIPAL, carpeta, enSeco })).toBe(0);
  return String(dicho.mock.calls.at(-1)?.[0]);
}

/** Las líneas de la sección del parte que empieza por `titulo`, sin su encabezado. */
function seccion(texto: string, titulo: string): string[] {
  const trozo = texto.split('\n\n').find((otro) => otro.startsWith(`${titulo}:`));
  return (trozo?.split('\n').slice(1) ?? []).map((linea) => linea.trim());
}

function partesGuardados(carpeta: string): string[] {
  const partes = path.join(carpeta, 'partes');
  return existsSync(partes) ? readdirSync(partes).toSorted() : [];
}

beforeEach(() => {
  for (const doble of Object.values(dobles)) doble.mockReset();
  dobles.traerOrigen.mockReturnValue(undefined);
  dobles.prsAbiertos.mockReturnValue(new Map());
  dobles.situacionDelRepositorio.mockReturnValue(situacion({}));
  dobles.tokensDeLosHijos.mockReturnValue(new Map());
  dobles.prsFusionadosDesde.mockReturnValue([]);
  conListos();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubEnv('GH_TOKEN', 'x');
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  dicho = vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('ordenParte: en seco', () => {
  it('imprime el parte y no escribe nada en la carpeta del orquestador: ni partes/ ni nada', () => {
    const carpeta = directorioTemporal();
    const texto = parteA(PRIMERO, { carpeta, enSeco: true });
    expect(texto).toMatch(/^Parte del /);
    expect(partesGuardados(carpeta)).toEqual([]);
    expect(readdirSync(carpeta)).toEqual([]);
  });

  it('como no guarda nada, el siguiente parte en seco mira otra vez las últimas 24 h', () => {
    const carpeta = directorioTemporal();
    parteA(PRIMERO, { carpeta, enSeco: true });
    parteA(SEGUNDO, { carpeta, enSeco: true });
    const hace24h = new Date('2026-12-11T09:30:00.000Z');
    expect(dobles.prsFusionadosDesde).toHaveBeenLastCalledWith(PRINCIPAL, hace24h);
  });
});

describe('ordenParte: guarda el parte', () => {
  it('guarda partes/<sello>.json con la fecha, los tickets listos y el texto que imprimió', () => {
    const carpeta = directorioTemporal();
    conListos('a', 'b');
    const texto = parteA(PRIMERO, { carpeta, enSeco: false });
    expect(partesGuardados(carpeta)).toEqual([`${selloDeFecha(PRIMERO)}.json`]);
    const guardado = JSON.parse(readFileSync(path.join(carpeta, 'partes', '20261212T080000.json'), 'utf8')) as unknown;
    expect(guardado).toEqual({ fecha: PRIMERO.toISOString(), listos: ['a', 'b'], texto });
  });

  it('el primer parte mira las últimas 24 h, y le pasa a gh la carpeta principal', () => {
    parteA(PRIMERO, { carpeta: directorioTemporal(), enSeco: false });
    expect(dobles.prsFusionadosDesde).toHaveBeenCalledWith(PRINCIPAL, new Date('2026-12-11T08:00:00.000Z'));
    expect(dobles.traerOrigen).toHaveBeenCalledWith(PRINCIPAL);
    expect(dobles.situacionDelRepositorio).toHaveBeenCalledWith(PRINCIPAL, expect.any(Map));
  });

  it('un segundo parte mira desde la fecha del primero y solo da como listos nuevos los que no lo estaban', () => {
    const carpeta = directorioTemporal();
    conListos('a', 'b');
    const primero = parteA(PRIMERO, { carpeta, enSeco: false });
    expect(seccion(primero, 'Tickets que han quedado listos')).toEqual(['a', 'b']);

    conListos('a', 'b', 'c');
    const segundo = parteA(SEGUNDO, { carpeta, enSeco: false });
    expect(dobles.prsFusionadosDesde).toHaveBeenLastCalledWith(PRINCIPAL, PRIMERO);
    expect(seccion(segundo, 'Tickets que han quedado listos')).toEqual(['c']);

    // Lo que se guarda son todos los listos de entonces, no solo los nuevos: el parte siguiente compara con ellos.
    const guardado = JSON.parse(readFileSync(path.join(carpeta, 'partes', '20261212T093000.json'), 'utf8')) as {
      listos: string[];
    };
    expect(guardado.listos).toEqual(['a', 'b', 'c']);

    const tercero = parteA(TERCERO, { carpeta, enSeco: false });
    expect(dobles.prsFusionadosDesde).toHaveBeenLastCalledWith(PRINCIPAL, SEGUNDO);
    expect(seccion(tercero, 'Tickets que han quedado listos')).toEqual(['nada']);
    expect(partesGuardados(carpeta)).toHaveLength(3);
  });

  it('un parte en seco entre dos guardados no cambia desde cuándo mira el siguiente', () => {
    const carpeta = directorioTemporal();
    parteA(PRIMERO, { carpeta, enSeco: false });
    parteA(SEGUNDO, { carpeta, enSeco: true });
    parteA(TERCERO, { carpeta, enSeco: false });
    expect(dobles.prsFusionadosDesde).toHaveBeenLastCalledWith(PRINCIPAL, PRIMERO);
    expect(partesGuardados(carpeta)).toHaveLength(2);
  });
});

describe('ordenParte: lo que lleva el parte', () => {
  it('los PR fusionados que da gh, los carriles abiertos con lo que apunta el orquestador y la cola', () => {
    const carpeta = directorioTemporal();
    dobles.prsFusionadosDesde.mockReturnValue([{ numero: 5, titulo: 'Un PR' }]);
    dobles.situacionDelRepositorio.mockReturnValue(situacion({ carriles: [carril('uno', { pr: 3 })] }));
    abrirAlmacen(carpeta, true).cambiar((estado) => ({
      ...estado,
      tickets: [propio('uno', { situacion: 'cola', motivo: 'espera tus respuestas a 1 dudas' })],
    }));
    anotarEnLaCola(carpeta, { tipo: 'entra', id: 'c1', ticket: 'uno', clase: 'duda', texto: '¿A o B?' });
    const texto = parteA(PRIMERO, { carpeta, enSeco: true });
    expect(seccion(texto, 'PR fusionados')).toEqual(['#5 Un PR']);
    expect(seccion(texto, 'Carriles abiertos')).toEqual(['uno: PR #3; en la cola: espera tus respuestas a 1 dudas']);
    expect(seccion(texto, 'La cola').join(' ')).toContain('c1 · duda · uno');
  });

  it('si gh no lista los PR fusionados, lo dice y sigue con el parte', () => {
    dobles.prsFusionadosDesde.mockReturnValue(undefined);
    const texto = parteA(PRIMERO, { carpeta: directorioTemporal(), enSeco: true });
    expect(dicho).toHaveBeenCalledWith('gh no ha podido listar los PR fusionados.');
    expect(seccion(texto, 'PR fusionados')).toEqual(['nada']);
  });

  it('si no se puede traer origin, lo dice y sigue con lo último que se trajo', () => {
    dobles.traerOrigen.mockReturnValue('git fetch origin ha fallado.');
    parteA(PRIMERO, { carpeta: directorioTemporal(), enSeco: true });
    expect(dicho).toHaveBeenCalledWith('Sigo con lo último que se trajo de origin. git fetch origin ha fallado.');
  });
});

describe('ordenParte: la cuenta de gh', () => {
  it.each(['', undefined])('sin GH_TOKEN (%j) y sin token en el llavero devuelve 1 sin llamar a gh', (valor) => {
    vi.stubEnv('GH_TOKEN', valor);
    dobles.tokenDeGitHub.mockReturnValue(undefined);
    const carpeta = directorioTemporal();
    expect(ordenParte({ principal: PRINCIPAL, carpeta, enSeco: false })).toBe(1);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('gh auth login'));
    expect(dobles.prsAbiertos).not.toHaveBeenCalled();
    expect(dobles.prsFusionadosDesde).not.toHaveBeenCalled();
    expect(dobles.traerOrigen).not.toHaveBeenCalled();
    expect(dicho).not.toHaveBeenCalled();
    expect(readdirSync(carpeta)).toEqual([]);
  });

  it('con GH_TOKEN no mira el llavero', () => {
    parteA(PRIMERO, { carpeta: directorioTemporal(), enSeco: true });
    expect(dobles.tokenDeGitHub).not.toHaveBeenCalled();
  });

  it('sin GH_TOKEN pero con el token de Claude en el llavero, lo usa para gh y hace el parte', () => {
    vi.stubEnv('GH_TOKEN', '');
    dobles.tokenDeGitHub.mockReturnValue('del-llavero');
    parteA(PRIMERO, { carpeta: directorioTemporal(), enSeco: true });
    expect(process.env['GH_TOKEN']).toBe('del-llavero');
    expect(dobles.prsFusionadosDesde).toHaveBeenCalledTimes(1);
  });
});
