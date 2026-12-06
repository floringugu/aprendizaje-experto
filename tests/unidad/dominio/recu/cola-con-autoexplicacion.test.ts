import { describe, expect, it } from 'vitest';
import {
  colaInicial,
  colaTrasAutoexplicar,
  colaTrasEstudiar,
  colaTrasResponder,
  esAutoexplicacionPendiente,
} from '../../../../src/dominio/recu/reintentos.ts';
import { enTexto } from './cola-en-texto.ts';

const primeraSesion = () =>
  colaInicial(['X1', { instruccion: 'O4' }, { autoexplicacion: 'O4' }, { ejemplo: 'E4' }, 'I1', 'I2']);

describe('la cola con la autoexplicación de la instrucción', () => {
  it('@AYUD-6.7 la deja justo detrás de la instrucción y antes del ejemplo', () => {
    expect(enTexto(primeraSesion())).toStrictEqual(['X1', '<O4>', '(O4)', '[E4]', 'I1', 'I2']);
  });

  it('se reconoce solo a sí misma', () => {
    const [item, instruccion, autoexplicacion] = primeraSesion().pendientes;
    expect(
      [item, instruccion, autoexplicacion].map(
        (pendiente) => pendiente !== undefined && esAutoexplicacionPendiente(pendiente),
      ),
    ).toStrictEqual([false, false, true]);
  });

  it('@AYUD-6.8 mientras no se escribe, sigue en la cola aunque se responda o se estudie otra cosa', () => {
    const respondida = colaTrasResponder(
      primeraSesion(),
      { item: 'X1', correcta: true, clase: 'previa' },
      {
        separacion: 2,
        aciertosParaCerrar: 1,
      },
    );
    expect(enTexto(colaTrasEstudiar(respondida, 'E4'))).toStrictEqual(['<O4>', '(O4)', 'I1', 'I2']);
  });

  it('al escribirla sale la del objetivo y no cambia nada más', () => {
    expect(enTexto(colaTrasAutoexplicar(primeraSesion(), 'O4'))).toStrictEqual(['X1', '<O4>', '[E4]', 'I1', 'I2']);
  });

  it('la de otro objetivo no sale, ni la de un objetivo que ya no está', () => {
    const cola = primeraSesion();
    expect(colaTrasAutoexplicar(cola, 'O5')).toBe(cola);
    const sinEllaYa = colaTrasAutoexplicar(cola, 'O4');
    expect(colaTrasAutoexplicar(sinEllaYa, 'O4')).toBe(sinEllaYa);
  });

  it('un ítem con el id del objetivo no se confunde con ella', () => {
    const cola = colaTrasResponder(
      colaInicial(['O4', { autoexplicacion: 'O4' }]),
      { item: 'O4', correcta: true, clase: 'ensena' },
      { separacion: 1, aciertosParaCerrar: 1 },
    );
    expect(enTexto(cola)).toStrictEqual(['(O4)']);
  });

  it('no cuenta como ítem entre un intento y su reintento', () => {
    const cola = colaTrasResponder(
      colaInicial([{ autoexplicacion: 'O4' }, 'I1', 'I2', 'I3']),
      { item: 'I1', correcta: false, clase: 'ensena' },
      { separacion: 2, aciertosParaCerrar: 1 },
    );
    expect(enTexto(cola)).toStrictEqual(['(O4)', 'I2', 'I3', 'I1↺']);
  });
});
