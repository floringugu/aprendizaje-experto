import { describe, expect, it } from 'vitest';
import {
  colaInicial,
  colaTrasNoContar,
  colaTrasResponder,
  type ColaDeSesion,
} from '../../../../src/dominio/recu/reintentos.ts';
import { enTexto } from './cola-en-texto.ts';

/** Una cola ya empezada: I2 vuelve (reintento) y I1 se presenta por primera vez, con los aciertos que se digan. */
function colaConReintento(aciertos: ReadonlyMap<string, number> = new Map()): ColaDeSesion {
  return {
    pendientes: [
      { item: 'I3', reintento: false },
      { item: 'I2', reintento: true },
      { item: 'I1', reintento: false },
    ],
    aciertos,
  };
}

describe('colaTrasNoContar: sale la entrada y el ítem no vuelve', () => {
  it('@RECU-7.6 quita la del primer intento y el ítem no vuelve', () => {
    const cola = colaTrasNoContar(colaInicial(['I1', 'I2', 'I3', 'I4', 'I5']), 'I1', false);
    expect(enTexto(cola)).toStrictEqual(['I2', 'I3', 'I4', 'I5']);
  });

  it('@RECU-7.8 quita la del reintento y el ítem no vuelve', () => {
    const cola = colaTrasNoContar(colaConReintento(), 'I2', true);
    expect(enTexto(cola)).toStrictEqual(['I3', 'I1']);
  });

  it('@RECU-7.6 no toca los aciertos: son los mismos que había', () => {
    const aciertos = new Map([['I2', 1]]);
    const cola = colaTrasNoContar(colaConReintento(aciertos), 'I2', true);
    expect(cola.aciertos).toBe(aciertos);
    expect(cola.aciertos.get('I2')).toBe(1);
  });

  it('@RECU-7.6 sin aciertos previos, el ítem sigue sin ninguno anotado', () => {
    const cola = colaTrasNoContar(colaInicial(['I1', 'I2']), 'I1', false);
    expect(cola.aciertos.has('I1')).toBe(false);
  });

  it('@RECU-7.8 quita la misma entrada que quitaría colaTrasResponder', () => {
    const entrada = colaConReintento();
    const respondida = colaTrasResponder(
      entrada,
      { item: 'I1', correcta: true, clase: 'mide' },
      { separacion: 3, aciertosParaCerrar: 1 },
    );
    expect(colaTrasNoContar(entrada, 'I1', false).pendientes).toStrictEqual(respondida.pendientes);
  });
});

describe('colaTrasNoContar: si la entrada no está, la cola no cambia', () => {
  it('@RECU-7.6 un ítem que no es de la sesión devuelve la misma cola', () => {
    const cola = colaInicial(['I1', 'I2']);
    expect(colaTrasNoContar(cola, 'I9', false)).toBe(cola);
  });

  it('@RECU-7.8 un ítem que ya salió de la cola devuelve la misma cola', () => {
    const sinEl = colaTrasNoContar(colaInicial(['I1', 'I2']), 'I1', false);
    expect(colaTrasNoContar(sinEl, 'I1', false)).toBe(sinEl);
  });

  it('@RECU-7.6 un ejemplo con el id del ítem no se confunde con él', () => {
    const cola = colaInicial([{ ejemplo: 'I1' }, 'I2']);
    expect(colaTrasNoContar(cola, 'I1', false)).toBe(cola);
  });
});

describe('colaTrasNoContar: el primer intento y el reintento no se confunden', () => {
  const conLosDos = (): ColaDeSesion => ({
    pendientes: [
      { item: 'I1', reintento: false },
      { item: 'I2', reintento: false },
      { item: 'I1', reintento: true },
    ],
    aciertos: new Map(),
  });

  it('@RECU-7.6 como primer intento no quita el reintento del mismo ítem', () => {
    expect(enTexto(colaTrasNoContar(conLosDos(), 'I1', false))).toStrictEqual(['I2', 'I1↺']);
  });

  it('@RECU-7.8 como reintento no quita el primer intento del mismo ítem', () => {
    expect(enTexto(colaTrasNoContar(conLosDos(), 'I1', true))).toStrictEqual(['I1', 'I2']);
  });

  it('@RECU-7.8 como reintento sin que el ítem vuelva, la cola no cambia', () => {
    const cola = colaInicial(['I1', 'I2']);
    expect(colaTrasNoContar(cola, 'I1', true)).toBe(cola);
  });
});
