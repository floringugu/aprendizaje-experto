import { describe, expect, it } from 'vitest';
import type { Fase } from '../../../../src/dominio/mast/fases.ts';
import {
  type EntradaPrimeraSesion,
  ordenarPrimeraSesion,
  type PrimeraSesion,
} from '../../../../src/dominio/ayud/primera-sesion.ts';

/** Un ítem de prueba: el tipo es lo único que la regla pregunta, a través de los predicados. */
interface ItemDePrueba {
  readonly id: string;
  readonly tipo: 'problema' | 'hecho' | 'hecho-sin-opciones' | 'otro' | 'mixto';
}

const problema = (id: string): ItemDePrueba => ({ id, tipo: 'problema' });
const hecho = (id: string): ItemDePrueba => ({ id, tipo: 'hecho' });
const hechoSinOpciones = (id: string): ItemDePrueba => ({ id, tipo: 'hecho-sin-opciones' });
// Un ítem que cumple los dos predicados a la vez: solo existe para comprobar que la exploración manda.
const mixto = (id: string): ItemDePrueba => ({ id, tipo: 'mixto' });

/** Una primera sesión de la fase intermedia con 2 prepreguntas, salvo lo que cambie cada test. */
function entrada(cambios: Partial<EntradaPrimeraSesion<ItemDePrueba>>): EntradaPrimeraSesion<ItemDePrueba> {
  return {
    fase: 'intermedio',
    esPrimeraSesion: true,
    numeroPrepreguntas: 2,
    items: [],
    esProblema: (item) => item.tipo === 'problema' || item.tipo === 'mixto',
    esHechoConOpciones: (item) => item.tipo === 'hecho' || item.tipo === 'mixto',
    ...cambios,
  };
}

const p1 = problema('P1');
const p2 = problema('P2');
const h1 = hecho('H1');
const h2 = hecho('H2');
const h3 = hecho('H3');
const sinOpciones = hechoSinOpciones('H0');

describe('ordenarPrimeraSesion', () => {
  it('@AYUD-4.3 fuera de la primera sesión no hay instrucción, exploración ni prepreguntas', () => {
    const items = [p1, h1, h2, p2];
    for (const fase of ['diagnostico', 'novato', 'intermedio', 'avanzado_experto'] as const) {
      const esperado: PrimeraSesion<ItemDePrueba> = { instruccion: false, prepreguntas: [], resto: items };
      expect(ordenarPrimeraSesion(entrada({ fase, esPrimeraSesion: false, items }))).toEqual(esperado);
    }
  });

  it('@AYUD-4.1 en la fase novato la primera sesión lleva la instrucción y deja todos los ítems en el resto', () => {
    const items = [p1, h1, h2];
    const resultado = ordenarPrimeraSesion(entrada({ fase: 'novato', items }));
    expect(resultado).toEqual({ instruccion: true, prepreguntas: [], resto: items });
    expect('exploracion' in resultado).toBe(false);
  });

  it('@AYUD-4.2 en la fase diagnóstico la primera sesión no explora ni hace prepreguntas', () => {
    const items = [p1, h1];
    const resultado = ordenarPrimeraSesion(entrada({ fase: 'diagnostico', items }));
    expect(resultado).toEqual({ instruccion: true, prepreguntas: [], resto: items });
    expect('exploracion' in resultado).toBe(false);
  });

  it('@AYUD-5.1 en la fase avanzada la exploración es el primer problema y no hay prepreguntas', () => {
    const items = [h1, p1, h2, p2];
    const resultado = ordenarPrimeraSesion(entrada({ fase: 'avanzado_experto', items }));
    expect(resultado).toEqual({ exploracion: p1, instruccion: true, prepreguntas: [], resto: [h1, h2, p2] });
  });

  it('@AYUD-5.7 en la fase avanzada sin problemas no hay exploración y el resto son todos los ítems', () => {
    const items = [h1, h2];
    const resultado = ordenarPrimeraSesion(entrada({ fase: 'avanzado_experto', items }));
    expect(resultado).toEqual({ instruccion: true, prepreguntas: [], resto: items });
    expect('exploracion' in resultado).toBe(false);
  });

  it('@AYUD-5.2 en la fase intermedia la exploración es el primer problema y las prepreguntas los primeros hechos', () => {
    const items = [h1, p1, h2, p2, h3];
    const resultado = ordenarPrimeraSesion(entrada({ items }));
    expect(resultado).toEqual({ exploracion: p1, instruccion: true, prepreguntas: [h1, h2], resto: [p2, h3] });
  });

  it('@AYUD-5.7 en la fase intermedia sin problemas hay prepreguntas pero no exploración', () => {
    const items = [h1, h2, h3];
    const resultado = ordenarPrimeraSesion(entrada({ items }));
    expect(resultado).toEqual({ instruccion: true, prepreguntas: [h1, h2], resto: [h3] });
    expect('exploracion' in resultado).toBe(false);
  });

  it('@AYUD-5.9 en la fase intermedia con un solo problema no hay exploración y el problema queda en el resto', () => {
    const items = [h1, p1, h2, h3];
    const resultado = ordenarPrimeraSesion(entrada({ items }));
    expect(resultado).toEqual({ instruccion: true, prepreguntas: [h1, h2], resto: [p1, h3] });
    expect('exploracion' in resultado).toBe(false);
  });

  it('@AYUD-5.9 en la fase avanzada con un solo problema el resto son todos los ítems', () => {
    const items = [h1, p1];
    const resultado = ordenarPrimeraSesion(entrada({ fase: 'avanzado_experto', items }));
    expect(resultado).toEqual({ instruccion: true, prepreguntas: [], resto: items });
    expect(resultado.exploracion).toBeUndefined();
  });

  it('@AYUD-5.9 con dos problemas sigue habiendo exploración, y el segundo queda para la práctica', () => {
    const items = [p1, p2];
    const resultado = ordenarPrimeraSesion(entrada({ fase: 'avanzado_experto', items }));
    expect(resultado).toEqual({ exploracion: p1, instruccion: true, prepreguntas: [], resto: [p2] });
  });

  it('@AYUD-5.9 un único mixto cuenta como un solo problema: no explora y puede ser prepregunta', () => {
    const m1 = mixto('M1');
    const resultado = ordenarPrimeraSesion(entrada({ items: [m1, h1] }));
    expect(resultado).toEqual({ instruccion: true, prepreguntas: [m1, h1], resto: [] });
  });

  it('@AYUD-8.4 con menos hechos que el número pedido, las prepreguntas son los que hay', () => {
    const items = [p1, h1, p2];
    const resultado = ordenarPrimeraSesion(entrada({ numeroPrepreguntas: 3, items }));
    expect(resultado).toEqual({ exploracion: p1, instruccion: true, prepreguntas: [h1], resto: [p2] });
  });

  it('@AYUD-8.5 con el número justo de hechos, todos son prepreguntas', () => {
    const items = [h1, h2];
    const resultado = ordenarPrimeraSesion(entrada({ items }));
    expect(resultado).toEqual({ instruccion: true, prepreguntas: [h1, h2], resto: [] });
  });

  it('@AYUD-8.6 con el número de prepreguntas a 0 no hay ninguna y los hechos quedan en el resto', () => {
    const items = [h1, p1, h2, p2];
    const resultado = ordenarPrimeraSesion(entrada({ numeroPrepreguntas: 0, items }));
    expect(resultado).toEqual({ exploracion: p1, instruccion: true, prepreguntas: [], resto: [h1, h2, p2] });
  });

  it('@AYUD-8.6 un número de prepreguntas negativo se trata como 0', () => {
    const items = [h1, h2, h3];
    const resultado = ordenarPrimeraSesion(entrada({ numeroPrepreguntas: -1, items }));
    expect(resultado).toEqual({ instruccion: true, prepreguntas: [], resto: items });
  });

  it('@AYUD-8.5 con ítems mezclados, los hechos sin opciones y otros tipos se quedan en el resto en su orden', () => {
    const otro: ItemDePrueba = { id: 'O1', tipo: 'otro' };
    const items = [otro, sinOpciones, h1, p1, h2, h3, p2];
    const resultado = ordenarPrimeraSesion(entrada({ items }));
    expect(resultado).toEqual({
      exploracion: p1,
      instruccion: true,
      prepreguntas: [h1, h2],
      resto: [otro, sinOpciones, h3, p2],
    });
  });

  it('@AYUD-8.5 un ítem que es problema y hecho a la vez sirve de exploración y no de prepregunta', () => {
    const m1 = mixto('M1');
    const items = [m1, p1, h1, h2];
    const resultado = ordenarPrimeraSesion(entrada({ items }));
    expect(resultado).toEqual({ exploracion: m1, instruccion: true, prepreguntas: [h1, h2], resto: [p1] });
  });

  it('@AYUD-8.5 en la fase intermedia el mixto que no es el primer problema puede ser prepregunta', () => {
    const m1 = mixto('M1');
    const items = [p1, m1, h1];
    const resultado = ordenarPrimeraSesion(entrada({ items }));
    expect(resultado).toEqual({ exploracion: p1, instruccion: true, prepreguntas: [m1, h1], resto: [] });
  });

  it('@AYUD-4.2 en la fase avanzada un mixto sirve de exploración aunque no haya prepreguntas', () => {
    const m1 = mixto('M1');
    const resultado = ordenarPrimeraSesion(entrada({ fase: 'avanzado_experto', items: [h1, m1, p1] }));
    expect(resultado).toEqual({ exploracion: m1, instruccion: true, prepreguntas: [], resto: [h1, p1] });
  });

  it('@AYUD-4.3 sin ítems la primera sesión solo lleva la instrucción', () => {
    const fases: Fase[] = ['diagnostico', 'novato', 'intermedio', 'avanzado_experto'];
    for (const fase of fases) {
      expect(ordenarPrimeraSesion(entrada({ fase, items: [] }))).toEqual({
        instruccion: true,
        prepreguntas: [],
        resto: [],
      });
    }
  });

  it('con ítems repetidos (mismos valores) quita del resto solo las posiciones elegidas', () => {
    const resultado = ordenarPrimeraSesion<number>({
      fase: 'intermedio',
      esPrimeraSesion: true,
      numeroPrepreguntas: 1,
      items: [1, 2, 1, 2, 1],
      esProblema: (n) => n === 2,
      esHechoConOpciones: (n) => n === 1,
    });
    expect(resultado).toEqual({ exploracion: 2, instruccion: true, prepreguntas: [1], resto: [1, 2, 1] });
  });

  it('no cambia la lista de entrada y el resto es una lista distinta', () => {
    const items = [h1, p1, h2, p2];
    const copia = [...items];
    const fuera = ordenarPrimeraSesion(entrada({ items }));
    const dentro = ordenarPrimeraSesion(entrada({ items, esPrimeraSesion: false }));
    expect(items).toEqual(copia);
    expect(fuera.resto).not.toBe(items);
    expect(dentro.resto).not.toBe(items);
  });
});
