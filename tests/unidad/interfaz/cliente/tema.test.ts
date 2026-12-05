// Tests de la elección del tema visible (docs/plan.md §17.3 y PANT-3.1): sin DOM, solo la tabla de
// 3 temas por 2 estados del sistema.
import { describe, expect, it } from 'vitest';
import { temaVisible } from '../../../../src/interfaz/cliente/tema.ts';

describe('temaVisible', () => {
  it('automático sigue al sistema: oscuro si el sistema está en oscuro', () => {
    expect(temaVisible('automatico', true)).toBe('oscuro');
  });

  it('automático sigue al sistema: claro si el sistema no está en oscuro', () => {
    expect(temaVisible('automatico', false)).toBe('claro');
  });

  it('claro se ve claro aunque el sistema esté en oscuro', () => {
    expect(temaVisible('claro', true)).toBe('claro');
    expect(temaVisible('claro', false)).toBe('claro');
  });

  it('oscuro se ve oscuro aunque el sistema no esté en oscuro', () => {
    expect(temaVisible('oscuro', true)).toBe('oscuro');
    expect(temaVisible('oscuro', false)).toBe('oscuro');
  });
});
