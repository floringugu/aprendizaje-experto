import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { abrirAlmacen, conCuenta, conTicket, ESTADO_VACIO, sinTicket } from '../../scripts/arnes/orquestador/estado.ts';
import { propio } from './orquestador-de-prueba.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('conTicket, sinTicket y conCuenta', () => {
  const estado = { ...ESTADO_VACIO, tickets: [propio('uno'), propio('dos')] };

  it('conTicket cambia solo el ticket dado', () => {
    const nuevo = conTicket(estado, 'dos', (ticket) => ({ ...ticket, relevos: 3 }));
    expect(nuevo.tickets.map(({ id, relevos }) => [id, relevos])).toEqual([
      ['uno', 0],
      ['dos', 3],
    ]);
    expect(estado.tickets[1]?.relevos).toBe(0);
  });

  it('conTicket con un ticket que no está no cambia nada', () => {
    expect(conTicket(estado, 'tres', (ticket) => ({ ...ticket, relevos: 3 })).tickets).toEqual(estado.tickets);
  });

  it('sinTicket olvida el ticket y deja los demás', () => {
    expect(sinTicket(estado, 'uno').tickets.map(({ id }) => id)).toEqual(['dos']);
  });

  it('conCuenta apunta el estado de la cuenta sin tocar las otras', () => {
    const nuevo = conCuenta(conCuenta(estado, 'oauth-token', { caida: 'x' }), 'oauth-token-2', {
      agotadaHasta: '2026-12-11T22:00:00.000Z',
    });
    expect(nuevo.cuentas).toEqual({
      'oauth-token': { caida: 'x' },
      'oauth-token-2': { agotadaHasta: '2026-12-11T22:00:00.000Z' },
    });
  });
});

describe('abrirAlmacen', () => {
  it('sin estado.json empieza vacío y crea la carpeta de los streams', () => {
    const carpeta = directorioTemporal();
    expect(abrirAlmacen(carpeta, true).leer()).toEqual(ESTADO_VACIO);
    expect(existsSync(path.join(carpeta, 'streams'))).toBe(true);
  });

  it('escribe estado.json en cada cambio, y otro orquestador sobre la carpeta sabe qué carriles abrió el anterior', () => {
    const carpeta = directorioTemporal();
    const almacen = abrirAlmacen(carpeta, true);
    almacen.cambiar((estado) => ({ ...estado, tickets: [propio('uno', { sesion: 'abc' })] }));
    almacen.cambiar((estado) => conCuenta(estado, 'oauth-token', { caida: 'falla' }));
    const reiniciado = abrirAlmacen(carpeta, true).leer();
    expect(reiniciado.tickets).toEqual([propio('uno', { sesion: 'abc' })]);
    expect(reiniciado.cuentas).toEqual({ 'oauth-token': { caida: 'falla' } });
    expect(almacen.leer()).toEqual(reiniciado);
  });

  it('un estado.json que no se puede leer se aparta como «.roto» y se empieza vacío, avisándolo', () => {
    const aviso = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const carpeta = directorioTemporal();
    escribirFicheros(carpeta, { 'estado.json': '{ esto no es json' });
    expect(abrirAlmacen(carpeta, true).leer()).toEqual(ESTADO_VACIO);
    expect(readFileSync(path.join(carpeta, 'estado.json.roto'), 'utf8')).toBe('{ esto no es json');
    expect(existsSync(path.join(carpeta, 'estado.json'))).toBe(false);
    expect(aviso).toHaveBeenCalledOnce();
  });

  it('un estado.json sin la lista de tickets cuenta como roto', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const carpeta = directorioTemporal();
    escribirFicheros(carpeta, { 'estado.json': '{"cuentas":{}}' });
    expect(abrirAlmacen(carpeta, true).leer()).toEqual(ESTADO_VACIO);
    expect(existsSync(path.join(carpeta, 'estado.json.roto'))).toBe(true);
  });

  it('un estado.json antiguo sin «vetados» ni «cuentas» se completa con lo vacío', () => {
    const carpeta = directorioTemporal();
    escribirFicheros(carpeta, { 'estado.json': JSON.stringify({ tickets: [propio('uno')] }) });
    expect(abrirAlmacen(carpeta, true).leer()).toEqual({ ...ESTADO_VACIO, tickets: [propio('uno')] });
  });

  it('un ticket de un estado.json antiguo sin «revisiones» empieza con 0', () => {
    const carpeta = directorioTemporal();
    const antiguo: Record<string, unknown> = { ...propio('uno', { revisiones: 3 }) };
    delete antiguo['revisiones'];
    escribirFicheros(carpeta, {
      'estado.json': JSON.stringify({ tickets: [antiguo, propio('dos', { revisiones: 1 })] }),
    });
    const { tickets } = abrirAlmacen(carpeta, true).leer();
    expect(tickets.map(({ revisiones }) => revisiones)).toEqual([0, 1]);
  });

  it('entrar apunta en cola.jsonl la entrada con su id, su fecha y su clase, una línea cada vez', () => {
    const carpeta = directorioTemporal();
    const almacen = abrirAlmacen(carpeta, true);
    almacen.entrar({ ticket: 'uno', clase: 'fallo', texto: 'paró con una decisión pendiente' });
    almacen.entrar({ ticket: 'dos', clase: 'visto-bueno', texto: 'el PR #7 espera tu aprobación' });
    const lineas = readFileSync(path.join(carpeta, 'cola.jsonl'), 'utf8').trimEnd().split('\n');
    expect(lineas).toHaveLength(2);
    const anotadas = lineas.map((linea) => JSON.parse(linea) as { fecha: string });
    expect(anotadas.every(({ fecha }) => !Number.isNaN(Date.parse(fecha)))).toBe(true);
    expect(almacen.leerLaCola()).toMatchObject([
      { tipo: 'entra', id: 'c1', ticket: 'uno', clase: 'fallo', texto: 'paró con una decisión pendiente' },
      { tipo: 'entra', id: 'c2', ticket: 'dos', clase: 'visto-bueno', texto: 'el PR #7 espera tu aprobación' },
    ]);
  });

  it('entrar guarda la pregunta preparada de una duda', () => {
    const almacen = abrirAlmacen(directorioTemporal(), true);
    const pregunta = {
      pregunta: '¿Cuál?',
      opciones: [
        { texto: 'A', porque: 'por esto', fuente: 'docs/plan.md:1' },
        { texto: 'B', porque: 'por lo otro', fuente: 'docs/plan.md:2' },
      ],
    };
    almacen.entrar({ ticket: 'uno', clase: 'duda', texto: 'la duda', pregunta });
    expect(almacen.leerLaCola()).toMatchObject([{ id: 'c1', clase: 'duda', pregunta }]);
  });

  it('anotarEnLaCola añade otro suceso a la cola, y leerLaCola lo devuelve tras las entradas', () => {
    const almacen = abrirAlmacen(directorioTemporal(), true);
    almacen.entrar({ ticket: 'uno', clase: 'fallo', texto: 'motivo' });
    almacen.anotarEnLaCola({ tipo: 'cerrada', ticket: 'uno' });
    expect(almacen.leerLaCola().map(({ tipo }) => tipo)).toEqual(['entra', 'cerrada']);
  });

  it('rutaDelStream es un «.tsv» de streams/ con el ticket y la hora, sin los signos que molestan en un nombre', () => {
    const carpeta = directorioTemporal();
    const ruta = abrirAlmacen(carpeta, true).rutaDelStream('mi-ticket');
    expect(path.dirname(ruta)).toBe(path.join(carpeta, 'streams'));
    expect(path.basename(ruta)).toMatch(/^mi-ticket-\d{8}T\d{6}\.tsv$/);
  });
});

describe('abrirAlmacen en seco', () => {
  it('lee el estado que hay, lo cambia en memoria y no escribe nada: ni estado, ni cola, ni streams', () => {
    const carpeta = directorioTemporal();
    writeFileSync(path.join(carpeta, 'estado.json'), JSON.stringify({ ...ESTADO_VACIO, tickets: [propio('uno')] }));
    const almacen = abrirAlmacen(carpeta, false);
    almacen.cambiar((estado) => sinTicket(estado, 'uno'));
    almacen.entrar({ ticket: 'uno', clase: 'fallo', texto: 'motivo' });
    almacen.anotarEnLaCola({ tipo: 'cerrada', ticket: 'uno' });
    expect(almacen.leer().tickets).toEqual([]);
    expect(almacen.leerLaCola()).toEqual([]);
    expect(readdirSync(carpeta)).toEqual(['estado.json']);
    expect(JSON.parse(readFileSync(path.join(carpeta, 'estado.json'), 'utf8'))).toMatchObject({
      tickets: [{ id: 'uno' }],
    });
  });

  it('un estado.json roto no se aparta: el modo en seco no toca el disco', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const carpeta = directorioTemporal();
    escribirFicheros(carpeta, { 'estado.json': 'roto' });
    expect(abrirAlmacen(carpeta, false).leer()).toEqual(ESTADO_VACIO);
    expect(readdirSync(carpeta)).toEqual(['estado.json']);
  });
});
