import { describe, expect, it } from 'vitest';
import { leerPasada } from '../../../../src/dominio/tare/correccion-abierta.ts';
import { ARGUMENTO, criterioDeDosNiveles } from './rubrica-auxiliar.ts';

describe('leerPasada', () => {
  const RUBRICA = [ARGUMENTO];
  const ARGUMENTO_LEIDO = {
    criterio: 'Argumento',
    nivel: 1,
    justificacion: 'Defiende la postura, pero no cita teoría.',
  };
  const ESTRUCTURA_LEIDA = { criterio: 'Estructura', nivel: 0, justificacion: 'No ordena las ideas.' };
  const DOS_CRITERIOS = [ARGUMENTO, criterioDeDosNiveles('Estructura', 1)];

  it('@TARE-4.2 lee el formato válido: una nota por criterio, con su nivel y su justificación', () => {
    expect(leerPasada({ criterios: [ARGUMENTO_LEIDO] }, RUBRICA)).toStrictEqual(
      new Map([['Argumento', { nivel: 1, justificacion: 'Defiende la postura, pero no cita teoría.' }]]),
    );
  });

  it('@TARE-4.2 con varios criterios los lee todos, aunque la IA los dé en otro orden que la rúbrica', () => {
    const pasada = leerPasada({ criterios: [ESTRUCTURA_LEIDA, ARGUMENTO_LEIDO] }, DOS_CRITERIOS);

    expect(pasada?.get('Argumento')).toStrictEqual({
      nivel: 1,
      justificacion: 'Defiende la postura, pero no cita teoría.',
    });
    expect(pasada?.get('Estructura')).toStrictEqual({ nivel: 0, justificacion: 'No ordena las ideas.' });
    expect(pasada?.size).toBe(2);
  });

  it('@TARE-4.2 acepta una justificación vacía: es texto', () => {
    const pasada = leerPasada({ criterios: [{ ...ARGUMENTO_LEIDO, justificacion: '' }] }, RUBRICA);

    expect(pasada?.get('Argumento')?.justificacion).toBe('');
  });

  it('@TARE-4.2 acepta cada uno de los niveles del criterio, también el 0', () => {
    const niveles = [0, 1, 2].map((nivel) => leerPasada({ criterios: [{ ...ARGUMENTO_LEIDO, nivel }] }, RUBRICA));

    expect(niveles.map((pasada) => pasada?.get('Argumento')?.nivel)).toStrictEqual([0, 1, 2]);
  });

  it.each<[string, unknown]>([
    ['null', null],
    ['un texto', 'criterios'],
    ['un número', 3],
    ['una lista en lugar de un objeto', [ARGUMENTO_LEIDO]],
    ['un objeto sin `criterios`', {}],
    ['`criterios` que es un texto', { criterios: 'Argumento' }],
    ['`criterios` que es un objeto, no una lista', { criterios: ARGUMENTO_LEIDO }],
    ['`criterios` vacío: falta el criterio de la rúbrica', { criterios: [] }],
  ])('@TARE-4.2 no es una pasada si el JSON es %s', (_descripcion, json) => {
    expect(leerPasada(json, RUBRICA)).toBeUndefined();
  });

  it.each<[string, unknown]>([
    ['null', null],
    ['un texto', 'Argumento'],
    ['una lista', [ARGUMENTO_LEIDO]],
  ])('@TARE-4.2 no es una pasada si un elemento de `criterios` es %s', (_descripcion, elemento) => {
    expect(leerPasada({ criterios: [ARGUMENTO_LEIDO, elemento] }, RUBRICA)).toBeUndefined();
  });

  it.each<[string, Record<string, unknown>]>([
    ['sin `criterio`', { nivel: 1, justificacion: 'x' }],
    ['con un `criterio` que no es texto', { criterio: 7, nivel: 1, justificacion: 'x' }],
    ['sin `nivel`', { criterio: 'Argumento', justificacion: 'x' }],
    ['con un `nivel` que es texto, aunque parezca un nivel', { criterio: 'Argumento', nivel: '1', justificacion: 'x' }],
    ['con un `nivel` decimal', { criterio: 'Argumento', nivel: 1.5, justificacion: 'x' }],
    ['con un `nivel` que no es de ese criterio', { criterio: 'Argumento', nivel: 3, justificacion: 'x' }],
    ['sin `justificacion`', { criterio: 'Argumento', nivel: 1 }],
    ['con una `justificacion` que no es texto', { criterio: 'Argumento', nivel: 1, justificacion: 5 }],
  ])('@TARE-4.2 no es una pasada si un criterio viene %s', (_descripcion, criterio) => {
    expect(leerPasada({ criterios: [criterio] }, RUBRICA)).toBeUndefined();
  });

  it('@TARE-4.2 no es una pasada si sobra un criterio que no está en la rúbrica', () => {
    const conDeMas = { criterios: [ARGUMENTO_LEIDO, ESTRUCTURA_LEIDA] };

    expect(leerPasada(conDeMas, RUBRICA)).toBeUndefined();
    expect(leerPasada({ criterios: [{ ...ARGUMENTO_LEIDO, criterio: 'argumento' }] }, RUBRICA)).toBeUndefined();
  });

  it('@TARE-4.2 no es una pasada si falta un criterio de la rúbrica', () => {
    expect(leerPasada({ criterios: [ARGUMENTO_LEIDO] }, DOS_CRITERIOS)).toBeUndefined();
  });

  it('@TARE-4.2 no es una pasada si un criterio se repite, aunque no falte ninguno', () => {
    expect(leerPasada({ criterios: [ARGUMENTO_LEIDO, ARGUMENTO_LEIDO] }, RUBRICA)).toBeUndefined();
    expect(
      leerPasada({ criterios: [ARGUMENTO_LEIDO, ARGUMENTO_LEIDO, ESTRUCTURA_LEIDA] }, DOS_CRITERIOS),
    ).toBeUndefined();
  });

  it('@TARE-4.2 el nivel se mira contra los niveles de su propio criterio, no contra los de otro', () => {
    // El nivel 2 es de «Argumento» pero no de «Estructura», que solo tiene el 0 y el 1.
    const estructuraConUnNivelDeOtro = { criterios: [ARGUMENTO_LEIDO, { ...ESTRUCTURA_LEIDA, nivel: 2 }] };

    expect(leerPasada(estructuraConUnNivelDeOtro, DOS_CRITERIOS)).toBeUndefined();
  });
});
