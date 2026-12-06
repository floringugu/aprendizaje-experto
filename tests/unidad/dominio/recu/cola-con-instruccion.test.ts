import { describe, expect, it } from 'vitest';
import {
  colaInicial,
  colaTrasResponder,
  esEjemploPendiente,
  esInstruccionPendiente,
  type ClaseDeRespuesta,
  type ColaDeSesion,
  type ReglasDeReintento,
} from '../../../../src/dominio/recu/reintentos.ts';

const REGLAS: ReglasDeReintento = { separacion: 3, aciertosParaCerrar: 1 };

/** La cola como texto: el ítem que vuelve lleva ↺, el ejemplo va entre corchetes y la instrucción entre ángulos. */
const enTexto = (cola: ColaDeSesion): string[] =>
  cola.pendientes.map((pendiente) => {
    if (esEjemploPendiente(pendiente)) {
      return `[${pendiente.ejemplo}]`;
    }
    if (esInstruccionPendiente(pendiente)) {
      return `<${pendiente.instruccion}>`;
    }
    return pendiente.reintento ? `${pendiente.item}↺` : pendiente.item;
  });

function responder(
  cola: ColaDeSesion,
  [item, clase, correcta]: readonly [string, ClaseDeRespuesta, boolean],
  reglas = REGLAS,
): ColaDeSesion {
  return colaTrasResponder(cola, { item, correcta, clase }, reglas);
}

describe('la cola con la instrucción de un objetivo nuevo', () => {
  const primeraSesion = () =>
    colaInicial(['X1', 'P1', 'P2', { instruccion: 'O4' }, { ejemplo: 'E4' }, 'I1', 'I2', 'I3']);

  it('@AYUD-5.3 deja la instrucción en su sitio, tras lo que se intenta antes de ella', () => {
    expect(enTexto(primeraSesion())).toStrictEqual(['X1', 'P1', 'P2', '<O4>', '[E4]', 'I1', 'I2', 'I3']);
  });

  it('@AYUD-8.9 una exploración o una prepregunta sale de la cola, la falle o la acierte, y no vuelve', () => {
    const fallada = responder(primeraSesion(), ['X1', 'previa', false]);
    const acertada = responder(fallada, ['P1', 'previa', true]);
    expect(enTexto(fallada)).toStrictEqual(['P1', 'P2', '<O4>', '[E4]', 'I1', 'I2', 'I3']);
    expect(enTexto(acertada)).toStrictEqual(['P2', '<O4>', '[E4]', 'I1', 'I2', 'I3']);
  });

  it('@AYUD-8.9 tras responder todo lo previo, lo siguiente que queda es la instrucción', () => {
    const cola = ['X1', 'P1', 'P2'].reduce(
      (actual, item) => responder(actual, [item, 'previa', false]),
      primeraSesion(),
    );
    expect(enTexto(cola).slice(0, 2)).toStrictEqual(['<O4>', '[E4]']);
  });

  it('@RECU-6.1 la instrucción no cuenta como ítem entre el intento y su reintento', () => {
    const cola = responder(colaInicial([{ instruccion: 'O4' }, 'I1', 'I2', 'I3']), ['I1', 'ensena', false], {
      separacion: 2,
      aciertosParaCerrar: 1,
    });
    expect(enTexto(cola)).toStrictEqual(['<O4>', 'I2', 'I3', 'I1↺']);
  });

  it('@AYUD-4.4 responder un ítem no quita la instrucción', () => {
    expect(enTexto(responder(colaInicial([{ instruccion: 'O4' }, 'I1']), ['I1', 'ensena', true]))).toStrictEqual([
      '<O4>',
    ]);
  });

  it('@AYUD-4.4 un ítem con el id de la instrucción no se confunde con ella', () => {
    const cola = responder(colaInicial([{ instruccion: 'O4' }, 'O4']), ['O4', 'ensena', true]);
    expect(enTexto(cola)).toStrictEqual(['<O4>']);
  });
});
