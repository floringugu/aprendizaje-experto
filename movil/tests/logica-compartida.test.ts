import { describe, expect, it } from 'vitest';
import { aciertoCalculadoPorElDominio } from '../src/logica/logica-compartida.ts';

describe('la lógica de siempre, importada de src/', () => {
  it('el acierto sale de la regla del dominio y llega envuelto en un Resultado de la aplicación', () => {
    expect(aciertoCalculadoPorElDominio(7, 8)).toEqual({ ok: true, valor: 88 });
    expect(aciertoCalculadoPorElDominio(0, 0)).toEqual({ ok: true, valor: 0 });
  });

  it('rechaza más aciertos que preguntas', () => {
    expect(aciertoCalculadoPorElDominio(3, 2)).toEqual({
      ok: false,
      motivo: 'No puede haber más aciertos que preguntas.',
    });
  });
});
