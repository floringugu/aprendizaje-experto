// Tests de la lógica de las fichas de estudio (AYUD): qué ficha se ve, adónde lleva cada botón y cada deslizamiento.
import { describe, expect, it } from 'vitest';
import { UMBRAL_DEL_DESLIZAMIENTO_PX } from '../../../../src/interfaz/cliente/constantes.ts';
import {
  fichaTrasElBoton,
  fichaTrasElDeslizamiento,
  vistaDeLasFichas,
} from '../../../../src/interfaz/cliente/fichas.ts';

describe('vistaDeLasFichas', () => {
  it('primera ficha: sin «Anterior», con «Siguiente», un segmento lleno y sin el final', () => {
    expect(vistaDeLasFichas(0, 4)).toEqual({
      visibles: [true, false, false, false],
      segmentosLlenos: 1,
      anterior: false,
      siguiente: true,
      final: false,
    });
  });

  it('ficha intermedia: ambos botones, segmentos hasta ella incluida y sin el final', () => {
    expect(vistaDeLasFichas(2, 4)).toEqual({
      visibles: [false, false, true, false],
      segmentosLlenos: 3,
      anterior: true,
      siguiente: true,
      final: false,
    });
  });

  it('última ficha: sin «Siguiente», todos los segmentos llenos y con el final', () => {
    expect(vistaDeLasFichas(3, 4)).toEqual({
      visibles: [false, false, false, true],
      segmentosLlenos: 4,
      anterior: true,
      siguiente: false,
      final: true,
    });
  });

  it('una sola ficha: es la primera y la última a la vez, sin botones y con el final', () => {
    expect(vistaDeLasFichas(0, 1)).toEqual({
      visibles: [true],
      segmentosLlenos: 1,
      anterior: false,
      siguiente: false,
      final: true,
    });
  });
});

describe('fichaTrasElBoton', () => {
  it('«siguiente» avanza una ficha', () => {
    expect(fichaTrasElBoton(1, 4, 'siguiente')).toBe(2);
  });

  it('«anterior» retrocede una ficha', () => {
    expect(fichaTrasElBoton(2, 4, 'anterior')).toBe(1);
  });

  it('«siguiente» en la última ficha se queda en ella', () => {
    expect(fichaTrasElBoton(3, 4, 'siguiente')).toBe(3);
  });

  it('«anterior» en la primera ficha se queda en ella', () => {
    expect(fichaTrasElBoton(0, 4, 'anterior')).toBe(0);
  });

  it('con una sola ficha, ningún botón mueve', () => {
    expect(fichaTrasElBoton(0, 1, 'siguiente')).toBe(0);
    expect(fichaTrasElBoton(0, 1, 'anterior')).toBe(0);
  });
});

describe('fichaTrasElDeslizamiento', () => {
  const umbral = UMBRAL_DEL_DESLIZAMIENTO_PX;

  it('hacia la izquierda más del umbral: la siguiente ficha', () => {
    expect(fichaTrasElDeslizamiento(1, 4, -(umbral + 1))).toBe(2);
  });

  it('hacia la derecha más del umbral: la ficha anterior', () => {
    expect(fichaTrasElDeslizamiento(2, 4, umbral + 1)).toBe(1);
  });

  it('con el umbral justo, en cualquier sentido, se queda en la misma', () => {
    expect(fichaTrasElDeslizamiento(1, 4, -umbral)).toBe(1);
    expect(fichaTrasElDeslizamiento(1, 4, umbral)).toBe(1);
  });

  it('con un desplazamiento menor que el umbral o nulo, se queda en la misma', () => {
    expect(fichaTrasElDeslizamiento(1, 4, -(umbral - 1))).toBe(1);
    expect(fichaTrasElDeslizamiento(1, 4, umbral - 1)).toBe(1);
    expect(fichaTrasElDeslizamiento(1, 4, 0)).toBe(1);
  });

  it('hacia la izquierda en la última ficha no se pasa de ella', () => {
    expect(fichaTrasElDeslizamiento(3, 4, -(umbral * 3))).toBe(3);
  });

  it('hacia la derecha en la primera ficha no se pasa de ella', () => {
    expect(fichaTrasElDeslizamiento(0, 4, umbral * 3)).toBe(0);
  });

  it('con una sola ficha, ningún deslizamiento mueve', () => {
    expect(fichaTrasElDeslizamiento(0, 1, -(umbral * 2))).toBe(0);
    expect(fichaTrasElDeslizamiento(0, 1, umbral * 2)).toBe(0);
  });
});
