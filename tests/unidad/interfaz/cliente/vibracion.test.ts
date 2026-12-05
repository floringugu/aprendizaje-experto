// Tests del toque de vibración (docs/plan.md §17.4): vibra solo si está encendida y el navegador la admite.
import { describe, expect, it } from 'vitest';
import { toqueDeVibracion } from '../../../../src/interfaz/cliente/vibracion.ts';

describe('toqueDeVibracion (§17.4)', () => {
  it('encendida y admitida: un toque de 15 ms', () => {
    expect(toqueDeVibracion(true, true)).toBe(15);
  });

  it('encendida pero el navegador no la admite: no vibra', () => {
    expect(toqueDeVibracion(true, false)).toBeUndefined();
  });

  it('apagada en Ajustes aunque el navegador la admita: no vibra', () => {
    expect(toqueDeVibracion(false, true)).toBeUndefined();
  });

  it('apagada y no admitida: no vibra', () => {
    expect(toqueDeVibracion(false, false)).toBeUndefined();
  });
});
