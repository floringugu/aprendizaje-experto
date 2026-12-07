import { describe, expect, it } from 'vitest';
import {
  colaInicial,
  colaTrasEstudiarInstruccion,
  colaTrasResponder,
} from '../../../../src/dominio/recu/reintentos.ts';
import { enTexto } from './cola-en-texto.ts';

const primeraSesion = () =>
  colaInicial(['X1', { instruccion: 'O4' }, { autoexplicacion: 'O4' }, { ejemplo: 'E4' }, 'I1', 'I2']);

describe('la cola al estudiar la instrucción', () => {
  it('@AYUD-4 sale la instrucción del objetivo', () => {
    const cola = colaTrasEstudiarInstruccion(primeraSesion(), 'O4');
    expect(enTexto(cola)).not.toContain('<O4>');
  });

  it('@AYUD-4 no cambia nada más: la autoexplicación y el ejemplo siguen donde estaban', () => {
    expect(enTexto(colaTrasEstudiarInstruccion(primeraSesion(), 'O4'))).toStrictEqual([
      'X1',
      '(O4)',
      '[E4]',
      'I1',
      'I2',
    ]);
  });

  it('@AYUD-4 la de otro objetivo no sale: devuelve la misma cola', () => {
    const cola = primeraSesion();
    expect(colaTrasEstudiarInstruccion(cola, 'O5')).toBe(cola);
  });

  it('@AYUD-4 si ya no está, devuelve la misma cola', () => {
    const sinEllaYa = colaTrasEstudiarInstruccion(primeraSesion(), 'O4');
    expect(colaTrasEstudiarInstruccion(sinEllaYa, 'O4')).toBe(sinEllaYa);
  });

  it('@AYUD-4 un ítem con el id del objetivo no se confunde con ella', () => {
    const cola = colaInicial(['O4', { instruccion: 'O4' }]);
    expect(enTexto(colaTrasEstudiarInstruccion(cola, 'O4'))).toStrictEqual(['O4']);
    const sinInstruccion = colaInicial(['O4', { autoexplicacion: 'O4' }]);
    expect(colaTrasEstudiarInstruccion(sinInstruccion, 'O4')).toBe(sinInstruccion);
  });

  it('@AYUD-4 conserva los aciertos de la cola', () => {
    const respondida = colaTrasResponder(
      primeraSesion(),
      { item: 'X1', correcta: true, clase: 'previa' },
      { separacion: 2, aciertosParaCerrar: 1 },
    );
    const cola = colaTrasEstudiarInstruccion(respondida, 'O4');
    expect(cola.aciertos).toBe(respondida.aciertos);
  });
});
