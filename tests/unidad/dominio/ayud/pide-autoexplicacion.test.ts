import { describe, expect, it } from 'vitest';
import { pideAutoexplicacion } from '../../../../src/dominio/ayud/primera-sesion.ts';

describe('pideAutoexplicacion', () => {
  it('no la pide en la fase novato (AYUD-6.1)', () => {
    expect(pideAutoexplicacion('novato')).toBe(false);
  });

  it.each(['intermedio', 'avanzado_experto'] as const)('la pide en la fase %s (AYUD-6.2)', (fase) => {
    expect(pideAutoexplicacion(fase)).toBe(true);
  });

  it('no la pide mientras dura el diagnóstico', () => {
    expect(pideAutoexplicacion('diagnostico')).toBe(false);
  });
});
