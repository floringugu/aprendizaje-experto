import { describe, expect, it } from 'vitest';
import type { NombreDeRangoDeDominio, RangoCalculado } from '../../../../src/dominio/mast/rangos.ts';
import { paradaDeUnObjetivo, rangoVisibleDeUnDominio } from '../../../../src/aplicacion/pant/rangos-visibles.ts';

describe('rangoVisibleDeUnDominio (@PANT-10.1, @PANT-10.2)', () => {
  it.each<[NombreDeRangoDeDominio, string]>([
    ['Novato', 'fase-novato'],
    ['Intermedio', 'fase-intermedio'],
    ['Avanzado', 'fase-avanzado'],
    ['Experto', 'fase-experto'],
  ])('%s lleva su nombre y el color %s', (nombre, color) => {
    expect(rangoVisibleDeUnDominio(nombre)).toStrictEqual({ nombre, color });
  });

  it('sin nombre (diagnóstico) sale en gris y no lleva la clave nombre', () => {
    const rango = rangoVisibleDeUnDominio(undefined);
    expect(rango).toStrictEqual({ color: 'sin-rango' });
    expect(Object.keys(rango)).not.toContain('nombre');
  });
});

describe('paradaDeUnObjetivo (@PANT-11.2, @PANT-11.3, @PANT-14)', () => {
  it('cerrado: gris, candado, «Cerrado» y sin insignia', () => {
    const parada = paradaDeUnObjetivo('cerrado', {});
    expect(parada).toStrictEqual({ color: 'sin-rango', candado: true, rango: 'Cerrado' });
    expect(Object.keys(parada)).not.toContain('insignia');
  });

  it('un objetivo cerrado nunca lleva rango, aunque llegue uno calculado', () => {
    expect(paradaDeUnObjetivo('cerrado', { rango: 'Oro' })).toStrictEqual({
      color: 'sin-rango',
      candado: true,
      rango: 'Cerrado',
    });
  });

  it('abierto sin rango: gris, sin candado, «Sin practicar» y sin insignia', () => {
    const parada = paradaDeUnObjetivo('abierto', {});
    expect(parada).toStrictEqual({ color: 'sin-rango', candado: false, rango: 'Sin practicar' });
    expect(Object.keys(parada)).not.toContain('insignia');
  });

  it.each<[RangoCalculado, string]>([
    [{ rango: 'Bronce', nivel: 'I' }, 'Bronce I'],
    [{ rango: 'Bronce', nivel: 'II' }, 'Bronce II'],
    [{ rango: 'Bronce', nivel: 'III' }, 'Bronce III'],
  ])('Bronce con nivel (%j): medalla con nivel', (calculado, rango) => {
    expect(paradaDeUnObjetivo('abierto', calculado)).toStrictEqual({
      color: 'rango-bronce',
      candado: false,
      rango,
      insignia: { forma: 'medalla', rango: 'Bronce', nivel: calculado.nivel },
    });
  });

  it.each<[RangoCalculado, string, string]>([
    [{ rango: 'Plata' }, 'rango-plata', 'Plata'],
    [{ rango: 'Oro' }, 'rango-oro', 'Oro'],
  ])('%j: medalla sin la clave nivel', (calculado, color, rango) => {
    const parada = paradaDeUnObjetivo('dominado', calculado);
    expect(parada).toStrictEqual({ color, candado: false, rango, insignia: { forma: 'medalla', rango } });
    expect(Object.keys(parada.insignia ?? {})).not.toContain('nivel');
  });

  it('Diamante: gema sin la clave nivel', () => {
    const parada = paradaDeUnObjetivo('dominado', { rango: 'Diamante' });
    expect(parada).toStrictEqual({
      color: 'rango-diamante',
      candado: false,
      rango: 'Diamante',
      insignia: { forma: 'gema', rango: 'Diamante' },
    });
    expect(Object.keys(parada.insignia ?? {})).not.toContain('nivel');
  });

  it('Bronce sin nivel no inventa ninguno y cae en el nombre solo', () => {
    expect(paradaDeUnObjetivo('abierto', { rango: 'Bronce' })).toStrictEqual({
      color: 'rango-bronce',
      candado: false,
      rango: 'Bronce',
      insignia: { forma: 'medalla', rango: 'Bronce' },
    });
  });
});
