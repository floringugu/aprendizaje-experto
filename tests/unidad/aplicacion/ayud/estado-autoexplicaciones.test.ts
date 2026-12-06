import { describe, expect, it } from 'vitest';
import {
  AutoexplicacionesDelDominio,
  type AutoexplicacionEscrita,
} from '../../../../src/aplicacion/ayud/estado-autoexplicaciones.ts';

const PRIMERA: AutoexplicacionEscrita = {
  fecha: new Date('2026-03-02T10:00:00Z'),
  objetivo: 'O1',
  texto: 'Porque hace falta A.',
};
const SEGUNDA: AutoexplicacionEscrita = {
  fecha: new Date('2026-03-02T10:05:00Z'),
  objetivo: 'O2',
  texto: '  No sé.  ',
};
const TERCERA: AutoexplicacionEscrita = {
  fecha: new Date('2026-03-01T09:00:00Z'),
  objetivo: 'O1',
  texto: 'Escrita antes en el calendario, pero después en el registro.',
};

describe('AutoexplicacionesDelDominio', () => {
  it('@AYUD-6.3 al empezar no tiene ninguna autoexplicación ni ningún cambio', () => {
    const autoexplicaciones = new AutoexplicacionesDelDominio();
    expect(autoexplicaciones.todas).toStrictEqual([]);
    expect(autoexplicaciones.cambios).toBe(0);
  });

  it('@AYUD-6.3 registrar apunta la autoexplicación tal cual, con su fecha, objetivo y texto', () => {
    const autoexplicaciones = new AutoexplicacionesDelDominio();
    autoexplicaciones.registrar(SEGUNDA);
    expect(autoexplicaciones.todas).toStrictEqual([SEGUNDA]);
  });

  it('@AYUD-6.3 las da en el orden en que se registraron, no en el de sus fechas', () => {
    const autoexplicaciones = new AutoexplicacionesDelDominio();
    autoexplicaciones.registrar(PRIMERA);
    autoexplicaciones.registrar(SEGUNDA);
    autoexplicaciones.registrar(TERCERA);
    expect(autoexplicaciones.todas).toStrictEqual([PRIMERA, SEGUNDA, TERCERA]);
  });

  it('PANT-2 los cambios que se guardan crecen en uno con cada registro', () => {
    const autoexplicaciones = new AutoexplicacionesDelDominio();
    autoexplicaciones.registrar(PRIMERA);
    expect(autoexplicaciones.cambios).toBe(1);
    autoexplicaciones.registrar(SEGUNDA);
    expect(autoexplicaciones.cambios).toBe(2);
    autoexplicaciones.registrar(PRIMERA);
    expect(autoexplicaciones.cambios).toBe(3);
  });

  it('cada dominio lleva las suyas: dos instancias no comparten el registro', () => {
    const una = new AutoexplicacionesDelDominio();
    const otra = new AutoexplicacionesDelDominio();
    una.registrar(PRIMERA);
    expect(otra.todas).toStrictEqual([]);
    expect(otra.cambios).toBe(0);
  });
});
