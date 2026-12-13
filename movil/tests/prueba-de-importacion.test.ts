import { describe, expect, it } from 'vitest';
import { aciertoDeLaPrueba } from '../src/logica/prueba-de-importacion.ts';

describe('la lógica de siempre, importada de src/', () => {
  it('el acierto sale de la regla del dominio y llega envuelto en un Resultado de la aplicación', () => {
    expect(aciertoDeLaPrueba(7, 8)).toEqual({ ok: true, valor: 88 });
    expect(aciertoDeLaPrueba(0, 0)).toEqual({ ok: true, valor: 0 });
  });
});
