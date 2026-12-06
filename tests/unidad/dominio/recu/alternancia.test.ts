import { describe, expect, it } from 'vitest';
import { alternarEjemplosYProblemas, type PiezaAlternada } from '../../../../src/dominio/recu/alternancia.ts';

// Los ítems de prueba: los que empiezan por «P» son problemas y los que empiezan por «H», hechos.
const esProblema = (item: string): boolean => item.startsWith('P');

/** Cada pieza como una etiqueta corta: «E1» para el ejemplo 1 y «P1» o «H1» para el ítem, para leer el orden de un vistazo. */
function etiquetas(piezas: readonly PiezaAlternada<string, string>[]): string[] {
  return piezas.map((pieza) => (pieza.tipo === 'ejemplo' ? pieza.ejemplo : pieza.item));
}

describe('alternarEjemplosYProblemas', () => {
  it('@AYUD-1.1 con un solo ejemplo, lo repite delante de cada problema', () => {
    const piezas = alternarEjemplosYProblemas(['E1'], ['P1', 'P2', 'P3'], esProblema);
    expect(etiquetas(piezas)).toStrictEqual(['E1', 'P1', 'E1', 'P2', 'E1', 'P3']);
  });

  it('@AYUD-1.1 con dos ejemplos y tres problemas, los reparte por turnos y vuelve a empezar', () => {
    const piezas = alternarEjemplosYProblemas(['E1', 'E2'], ['P1', 'P2', 'P3'], esProblema);
    expect(etiquetas(piezas)).toStrictEqual(['E1', 'P1', 'E2', 'P2', 'E1', 'P3']);
  });

  it('@AYUD-1.1 con más ejemplos que problemas, usa los primeros y deja el resto', () => {
    const piezas = alternarEjemplosYProblemas(['E1', 'E2', 'E3'], ['P1', 'P2'], esProblema);
    expect(etiquetas(piezas)).toStrictEqual(['E1', 'P1', 'E2', 'P2']);
  });

  it('@AYUD-1.1 un hecho entre problemas va donde está, sin ejemplo y sin gastar turno', () => {
    const piezas = alternarEjemplosYProblemas(['E1', 'E2'], ['H1', 'P1', 'H2', 'H3', 'P2', 'P3'], esProblema);
    expect(etiquetas(piezas)).toStrictEqual(['H1', 'E1', 'P1', 'H2', 'H3', 'E2', 'P2', 'E1', 'P3']);
  });

  it('@AYUD-1.1 las piezas dicen si son ejemplo o ítem y llevan el valor original', () => {
    const ejemplo = { nombre: 'ejemplo' };
    const item = { nombre: 'problema' };
    const piezas = alternarEjemplosYProblemas([ejemplo], [item], () => true);
    expect(piezas).toStrictEqual([
      { tipo: 'ejemplo', ejemplo },
      { tipo: 'item', item },
    ]);
    expect(piezas[0]).toHaveProperty('ejemplo', ejemplo);
    expect(piezas[1]).toHaveProperty('item', item);
  });

  it('@AYUD-1.3 sin ejemplos devuelve los ítems tal cual', () => {
    const piezas = alternarEjemplosYProblemas<string, string>([], ['H1', 'P1', 'P2'], esProblema);
    expect(piezas).toStrictEqual([
      { tipo: 'item', item: 'H1' },
      { tipo: 'item', item: 'P1' },
      { tipo: 'item', item: 'P2' },
    ]);
  });

  it('@AYUD-1.1 sin ítems no hay nada que alternar', () => {
    expect(alternarEjemplosYProblemas(['E1'], [], esProblema)).toStrictEqual([]);
  });

  it('@AYUD-1.1 solo hechos: no sale ningún ejemplo', () => {
    const piezas = alternarEjemplosYProblemas(['E1'], ['H1', 'H2'], esProblema);
    expect(etiquetas(piezas)).toStrictEqual(['H1', 'H2']);
  });

  it('@AYUD-1.1 no cambia ni los ejemplos ni los ítems', () => {
    const ejemplos = ['E1', 'E2'];
    const items = ['H1', 'P1', 'P2'];
    alternarEjemplosYProblemas(ejemplos, items, esProblema);
    expect(ejemplos).toStrictEqual(['E1', 'E2']);
    expect(items).toStrictEqual(['H1', 'P1', 'P2']);
  });
});
