// Tests del gesto de las hojas (docs/plan.md §17.3): umbral de arrastre, resistencia hacia arriba,
// velocidad al soltar, proyección y destino.
import { describe, expect, it } from 'vitest';
import {
  destinoAlSoltar,
  empiezaElArrastre,
  muelleAlCerrar,
  posicionDeLaHoja,
  posicionProyectada,
  velocidadAlSoltar,
} from '../../../../src/interfaz/cliente/hoja.ts';

describe('empiezaElArrastre (§17.3)', () => {
  it('empieza justo en el umbral de 10 px y no antes', () => {
    expect(empiezaElArrastre(10)).toBe(true);
    expect(empiezaElArrastre(9)).toBe(false);
    expect(empiezaElArrastre(0)).toBe(false);
  });

  it('cuenta igual hacia arriba (negativo)', () => {
    expect(empiezaElArrastre(-10)).toBe(true);
    expect(empiezaElArrastre(-9)).toBe(false);
  });
});

describe('posicionDeLaHoja (§17.3)', () => {
  it('hacia abajo la hoja sigue al dedo 1:1', () => {
    expect(posicionDeLaHoja(100)).toBe(100);
    expect(posicionDeLaHoja(1)).toBe(1);
  });

  it('hacia arriba resiste: se mueve 0,55 de lo que se mueve el dedo', () => {
    expect(posicionDeLaHoja(-100)).toBeCloseTo(-55, 10);
    expect(posicionDeLaHoja(-20)).toBeCloseTo(-11, 10);
  });

  it('en 0 se queda en 0', () => {
    expect(posicionDeLaHoja(0)).toBe(0);
  });
});

describe('velocidadAlSoltar (§17.3)', () => {
  it('es la diferencia de posición entre la diferencia de tiempo', () => {
    const muestras = [
      { instanteMs: 950, posicionPx: 0 },
      { instanteMs: 1000, posicionPx: 25 },
    ];
    expect(velocidadAlSoltar(muestras, 1000)).toBe(0.5);
  });

  it('una muestra a justo 100 ms de ahora entra en la ventana', () => {
    const muestras = [
      { instanteMs: 900, posicionPx: 0 },
      { instanteMs: 1000, posicionPx: 50 },
    ];
    expect(velocidadAlSoltar(muestras, 1000)).toBe(0.5);
  });

  it('una muestra a 101 ms de ahora queda fuera de la ventana', () => {
    const muestras = [
      { instanteMs: 899, posicionPx: -1000 },
      { instanteMs: 950, posicionPx: 10 },
      { instanteMs: 1000, posicionPx: 60 },
    ];
    // Sin la de 899, la velocidad sale de las otras dos: 50 px en 50 ms.
    expect(velocidadAlSoltar(muestras, 1000)).toBe(1);
  });

  it('con una sola muestra en la ventana vale 0', () => {
    const muestras = [
      { instanteMs: 800, posicionPx: 0 },
      { instanteMs: 1000, posicionPx: 50 },
    ];
    expect(velocidadAlSoltar(muestras, 1000)).toBe(0);
  });

  it('sin muestras vale 0', () => {
    expect(velocidadAlSoltar([], 1000)).toBe(0);
  });

  it('con dos muestras en el mismo instante vale 0, no infinito', () => {
    const muestras = [
      { instanteMs: 1000, posicionPx: 0 },
      { instanteMs: 1000, posicionPx: 50 },
    ];
    expect(velocidadAlSoltar(muestras, 1000)).toBe(0);
  });

  it('hacia arriba la velocidad es negativa', () => {
    const muestras = [
      { instanteMs: 950, posicionPx: 50 },
      { instanteMs: 1000, posicionPx: 0 },
    ];
    expect(velocidadAlSoltar(muestras, 1000)).toBe(-1);
  });

  it('usa la primera y la última muestra de la ventana, no las del medio', () => {
    const muestras = [
      { instanteMs: 920, posicionPx: 0 },
      { instanteMs: 960, posicionPx: 500 },
      { instanteMs: 1000, posicionPx: 40 },
    ];
    expect(velocidadAlSoltar(muestras, 1000)).toBe(0.5);
  });
});

describe('posicionProyectada (§17.3)', () => {
  it('con velocidad 0 deja la posición donde está', () => {
    expect(posicionProyectada(120, 0)).toBe(120);
  });

  it('suma a la posición la velocidad por 0,998 / 0,002, es decir, por 499', () => {
    expect(posicionProyectada(0, 1)).toBeCloseTo(499, 6);
    expect(posicionProyectada(100, 0.5)).toBeCloseTo(349.5, 6);
  });

  it('con velocidad negativa la proyección retrocede', () => {
    expect(posicionProyectada(100, -0.1)).toBeCloseTo(50.1, 6);
  });
});

describe('destinoAlSoltar (§17.3)', () => {
  const alturaDeLaHojaPx = 400;
  const muelleAlSoltar = { amortiguamiento: 0.8, respuestaS: 0.3 };

  it('justo en la mitad de la altura no cierra', () => {
    expect(destinoAlSoltar(200, alturaDeLaHojaPx).cierra).toBe(false);
  });

  it('un píxel más allá de la mitad sí cierra', () => {
    expect(destinoAlSoltar(201, alturaDeLaHojaPx).cierra).toBe(true);
  });

  it('con la proyección en el punto de partida vuelve a su sitio', () => {
    expect(destinoAlSoltar(0, alturaDeLaHojaPx).cierra).toBe(false);
  });

  it('el muelle es el mismo al cerrar y al volver: 0,8 y 0,3 s', () => {
    expect(destinoAlSoltar(201, alturaDeLaHojaPx).muelle).toEqual(muelleAlSoltar);
    expect(destinoAlSoltar(200, alturaDeLaHojaPx).muelle).toEqual(muelleAlSoltar);
  });
});

describe('muelleAlCerrar (§17.3)', () => {
  it('no rebota (amortiguamiento 1) y tarda 0,35 s', () => {
    expect(muelleAlCerrar()).toEqual({ amortiguamiento: 1, respuestaS: 0.35 });
  });
});
