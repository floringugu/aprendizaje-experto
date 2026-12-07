import { describe, expect, it } from 'vitest';
import {
  ExamenDelDominio,
  type ExamenEntregado,
  type ExamenEnCurso,
} from '../../../../src/aplicacion/tare/estado-examen.ts';
import { abiertaComprobada, cerradaComprobada, examenComprobado, modelo } from '../../dominio/tare/examen-auxiliar.ts';

const EMPEZADO = new Date('2026-03-02T10:00:00Z');
const ENTREGADO = new Date('2026-03-02T11:00:00Z');

/** Un examen de dos preguntas, C1 (cerrada de O1) y A1 (abierta de O2). */
const EXAMEN = examenComprobado(
  [modelo({ documento: 'parcial-2024.pdf', minutos: 90 })],
  { minutos: 90, propuesta_por_la_ia: false },
  [cerradaComprobada('C1', 'O1'), abiertaComprobada('A1', 'O2')],
);
/** Otro examen distinto, para ver que uno sustituye al otro. */
const OTRO_EXAMEN = examenComprobado([modelo()], { minutos: 60, propuesta_por_la_ia: true }, [
  cerradaComprobada('C9', 'O3'),
]);

/** Un examen entregado con una sola pregunta, cuyo id y respuesta se eligen. */
function entregado(id: string, respuesta: string | undefined): ExamenEntregado {
  return {
    entregadoEn: ENTREGADO,
    preguntas: [
      { id, objetivo: 'O1', tipo: 'cerrada', enunciado: `Enunciado de ${id}`, respuesta, resultado: 'fallada' },
    ],
  };
}

describe('ExamenDelDominio', () => {
  it('@TARE-2.10 al principio no hay examen en curso, ni entregados, ni cambios', () => {
    const examen = new ExamenDelDominio();
    expect(examen.enCurso).toBeUndefined();
    expect(examen.entregados).toStrictEqual([]);
    expect(examen.cambios).toBe(0);
  });

  it('@TARE-2.10 empezar guarda el examen y el instante, sin respuestas, y suma un cambio', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    expect(examen.enCurso).toStrictEqual({ examen: EXAMEN, empezadoEn: EMPEZADO, respuestas: new Map() });
    expect(examen.entregados).toStrictEqual([]);
    expect(examen.cambios).toBe(1);
  });

  it('@TARE-2.10 empezar sustituye al examen en curso, con sus respuestas, y cuenta otro cambio', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    examen.responder('C1', 'b');
    const despues = new Date(EMPEZADO.getTime() + 1);
    examen.empezar(OTRO_EXAMEN, despues);
    expect(examen.enCurso).toStrictEqual({ examen: OTRO_EXAMEN, empezadoEn: despues, respuestas: new Map() });
    expect(examen.cambios).toBe(3);
  });

  it('@TARE-2.10 responder guarda la respuesta a la pregunta y suma un cambio por cada una', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    examen.responder('C1', 'b');
    examen.responder('A1', 'Mi argumento');
    expect(examen.enCurso?.respuestas).toStrictEqual(
      new Map([
        ['C1', 'b'],
        ['A1', 'Mi argumento'],
      ]),
    );
    expect(examen.enCurso?.examen).toBe(EXAMEN);
    expect(examen.enCurso?.empezadoEn).toBe(EMPEZADO);
    expect(examen.cambios).toBe(3);
  });

  it('@TARE-2.10 la última respuesta a una pregunta sustituye a la anterior, y también cuenta como cambio', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    examen.responder('C1', 'a');
    examen.responder('C1', 'b');
    expect(examen.enCurso?.respuestas).toStrictEqual(new Map([['C1', 'b']]));
    expect(examen.cambios).toBe(3);
  });

  it('@TARE-2.10 responder no cambia el examen en curso que se tenía de antes', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    const antes = examen.enCurso;
    examen.responder('C1', 'b');
    expect(antes?.respuestas.size).toBe(0);
    expect(examen.enCurso).not.toBe(antes);
  });

  it('@TARE-2.10 responder sin examen en curso no inventa uno ni cuenta cambio', () => {
    const examen = new ExamenDelDominio();
    examen.responder('C1', 'b');
    expect(examen.enCurso).toBeUndefined();
    expect(examen.cambios).toBe(0);
  });

  it('@TARE-2.10 entregar quita el examen en curso, lo añade a los entregados y suma un cambio', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    const primero = entregado('C1', 'b');
    examen.entregar(primero);
    expect(examen.enCurso).toBeUndefined();
    expect(examen.entregados).toStrictEqual([primero]);
    expect(examen.cambios).toBe(2);
  });

  it('@TARE-2.10 los entregados quedan del más antiguo al más reciente, también los de entregar y registrar mezclados', () => {
    const examen = new ExamenDelDominio();
    const sembrado = entregado('S1', 'a');
    const primero = entregado('C1', 'b');
    const ultimo = entregado('C2', undefined);
    examen.registrar(sembrado);
    examen.empezar(EXAMEN, EMPEZADO);
    examen.entregar(primero);
    examen.empezar(OTRO_EXAMEN, EMPEZADO);
    examen.entregar(ultimo);
    expect(examen.entregados).toStrictEqual([sembrado, primero, ultimo]);
  });

  it('@TARE-2.10 entregar no cambia la lista de entregados que se tenía de antes', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    const antes = examen.entregados;
    examen.entregar(entregado('C1', 'b'));
    expect(antes).toStrictEqual([]);
    expect(examen.entregados).toHaveLength(1);
  });

  it('@TARE-5 registrar añade un examen entregado sin tocar el que está en curso y suma un cambio', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    examen.responder('C1', 'b');
    const enCurso = examen.enCurso;
    const sembrado = entregado('S1', 'a');
    examen.registrar(sembrado);
    expect(examen.entregados).toStrictEqual([sembrado]);
    expect(examen.enCurso).toBe(enCurso);
    expect(examen.cambios).toBe(3);
  });

  it('@TARE-5 registrar no cambia la lista de entregados que se tenía de antes', () => {
    const examen = new ExamenDelDominio();
    examen.registrar(entregado('S1', 'a'));
    const antes = examen.entregados;
    examen.registrar(entregado('S2', 'a'));
    expect(antes).toHaveLength(1);
    expect(examen.entregados).toHaveLength(2);
  });

  it('@TARE-2.10 restaurar pone el examen en curso y los entregados que se guardaron, sin contar cambio', () => {
    const examen = new ExamenDelDominio();
    const enCurso: ExamenEnCurso = { examen: EXAMEN, empezadoEn: EMPEZADO, respuestas: new Map([['C1', 'b']]) };
    const guardados = [entregado('S1', 'a'), entregado('S2', undefined)];
    examen.restaurar(enCurso, guardados);
    expect(examen.enCurso).toBe(enCurso);
    expect(examen.entregados).toStrictEqual(guardados);
    expect(examen.cambios).toBe(0);
  });

  it('@TARE-2.10 restaurar sin examen en curso lo deja sin examen en curso, y no se pisa con una lista que cambia después', () => {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    const guardados = [entregado('S1', 'a')];
    examen.restaurar(undefined, guardados);
    guardados.push(entregado('S2', 'a'));
    expect(examen.enCurso).toBeUndefined();
    expect(examen.entregados).toStrictEqual([entregado('S1', 'a')]);
    expect(examen.cambios).toBe(1);
  });
});

describe('ExamenDelDominio con un examen que espera a la IA', () => {
  /** Un examen en curso con C1 respondida, listo para dejarlo por corregir. */
  function conC1Respondida(): ExamenDelDominio {
    const examen = new ExamenDelDominio();
    examen.empezar(EXAMEN, EMPEZADO);
    examen.responder('C1', 'b');
    return examen;
  }

  it('@TARE-2.10 al principio no hay examen por corregir', () => {
    expect(new ExamenDelDominio().porCorregir).toBeUndefined();
  });

  it('@TARE-2.10 dejar por corregir quita el examen en curso y lo guarda con sus respuestas y la fecha de entrega', () => {
    const examen = conC1Respondida();
    examen.dejarPorCorregir(ENTREGADO);
    expect(examen.enCurso).toBeUndefined();
    expect(examen.porCorregir).toStrictEqual({
      examen: EXAMEN,
      empezadoEn: EMPEZADO,
      respuestas: new Map([['C1', 'b']]),
      entregadoEn: ENTREGADO,
    });
    // Todavía no es un entregado: su acierto no cuenta para nada hasta que la IA lo corrija.
    expect(examen.entregados).toStrictEqual([]);
  });

  it('@TARE-2.10 dejar por corregir suma un cambio', () => {
    const examen = conC1Respondida();
    const antes = examen.cambios;
    examen.dejarPorCorregir(ENTREGADO);
    expect(examen.cambios).toBe(antes + 1);
  });

  it('@TARE-2.10 dejar por corregir sin examen en curso no inventa uno por corregir ni cuenta cambio', () => {
    const examen = new ExamenDelDominio();
    examen.dejarPorCorregir(ENTREGADO);
    expect(examen.porCorregir).toBeUndefined();
    expect(examen.cambios).toBe(0);
  });

  it('@TARE-2.10 dejar por corregir no cambia el examen en curso que se tenía de antes', () => {
    const examen = conC1Respondida();
    const antes = examen.enCurso;
    examen.dejarPorCorregir(ENTREGADO);
    expect(antes?.respuestas).toStrictEqual(new Map([['C1', 'b']]));
    expect(examen.porCorregir).not.toBe(antes);
  });

  it('@TARE-2.10 con el examen por corregir ya no hay examen en curso al que responder', () => {
    const examen = conC1Respondida();
    examen.dejarPorCorregir(ENTREGADO);
    const cambios = examen.cambios;
    examen.responder('A1', 'Mi argumento');
    expect(examen.porCorregir?.respuestas).toStrictEqual(new Map([['C1', 'b']]));
    expect(examen.cambios).toBe(cambios);
  });

  it('@TARE-2.10 corregir deja de tener el examen por corregir y añade su corrección al final de los entregados', () => {
    const examen = new ExamenDelDominio();
    const anterior = entregado('S1', 'a');
    examen.registrar(anterior);
    examen.empezar(EXAMEN, EMPEZADO);
    examen.dejarPorCorregir(ENTREGADO);
    const corregido = entregado('C1', 'b');
    const antes = examen.cambios;
    examen.corregir(corregido);
    expect(examen.porCorregir).toBeUndefined();
    expect(examen.entregados).toStrictEqual([anterior, corregido]);
    expect(examen.cambios).toBe(antes + 1);
  });

  it('@TARE-2.10 corregir no cambia la lista de entregados que se tenía de antes', () => {
    const examen = conC1Respondida();
    examen.dejarPorCorregir(ENTREGADO);
    const antes = examen.entregados;
    examen.corregir(entregado('C1', 'b'));
    expect(antes).toStrictEqual([]);
    expect(examen.entregados).toHaveLength(1);
  });

  it('@TARE-2.10 restaurar pone también el examen por corregir que se guardó, sin contar cambio', () => {
    const examen = new ExamenDelDominio();
    const porCorregir = {
      examen: EXAMEN,
      empezadoEn: EMPEZADO,
      respuestas: new Map([['A1', 'Mi argumento']]),
      entregadoEn: ENTREGADO,
    };
    const guardados = [entregado('S1', 'a')];
    examen.restaurar(undefined, guardados, porCorregir);
    expect(examen.porCorregir).toBe(porCorregir);
    expect(examen.enCurso).toBeUndefined();
    expect(examen.entregados).toStrictEqual(guardados);
    expect(examen.cambios).toBe(0);
  });

  it('@TARE-2.10 restaurar sin examen por corregir quita el que hubiera', () => {
    const examen = conC1Respondida();
    examen.dejarPorCorregir(ENTREGADO);
    examen.restaurar(undefined, []);
    expect(examen.porCorregir).toBeUndefined();
  });
});
