// Tests del texto del deslizador de confianza (docs/plan.md §17.7, CALI-1.1): el entero y « %», redondeado y
// acotado de 0 a 100.
import { describe, expect, it } from 'vitest';
import { SIN_DECLARAR, textoDeLaConfianza } from '../../../../src/interfaz/cliente/confianza.ts';

describe('SIN_DECLARAR (§17.7)', () => {
  it('es el texto con el que empieza el deslizador, antes de tocarlo', () => {
    expect(SIN_DECLARAR).toBe('Sin declarar');
  });
});

describe('textoDeLaConfianza (§17.7)', () => {
  it('un entero se escribe tal cual, con « %»', () => {
    expect(textoDeLaConfianza(73)).toBe('73 %');
    expect(textoDeLaConfianza(1)).toBe('1 %');
    expect(textoDeLaConfianza(99)).toBe('99 %');
  });

  it('los extremos de la escala valen lo que valen', () => {
    expect(textoDeLaConfianza(0)).toBe('0 %');
    expect(textoDeLaConfianza(100)).toBe('100 %');
  });

  it('un valor con decimales se redondea: la mitad sube y lo menor que la mitad baja', () => {
    expect(textoDeLaConfianza(72.5)).toBe('73 %');
    expect(textoDeLaConfianza(72.4)).toBe('72 %');
    expect(textoDeLaConfianza(72.6)).toBe('73 %');
  });

  it('por debajo de 0 se lleva a 0, y un decimal que redondea a 0 no sale con signo', () => {
    expect(textoDeLaConfianza(-5)).toBe('0 %');
    expect(textoDeLaConfianza(-1)).toBe('0 %');
    expect(textoDeLaConfianza(-0.4)).toBe('0 %');
  });

  it('por encima de 100 se lleva a 100', () => {
    expect(textoDeLaConfianza(140)).toBe('100 %');
    expect(textoDeLaConfianza(101)).toBe('100 %');
    expect(textoDeLaConfianza(100.4)).toBe('100 %');
  });
});
