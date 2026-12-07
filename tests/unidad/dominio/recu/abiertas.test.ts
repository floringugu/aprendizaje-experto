import { describe, expect, it } from 'vitest';
import { aciertoDeLaAbierta, estaEnBlanco } from '../../../../src/dominio/recu/abiertas.ts';

describe('estaEnBlanco', () => {
  it('@RECU-7.2 la respuesta vacía está en blanco', () => {
    expect(estaEnBlanco('')).toBe(true);
  });

  it('@RECU-7.2 solo con espacios está en blanco', () => {
    expect(estaEnBlanco('   ')).toBe(true);
  });

  it('@RECU-7.2 solo con tabuladores está en blanco', () => {
    expect(estaEnBlanco('\t\t')).toBe(true);
  });

  it('@RECU-7.2 solo con saltos de línea está en blanco', () => {
    expect(estaEnBlanco('\n\r\n')).toBe(true);
  });

  it('@RECU-7.2 con espacios, tabuladores y saltos de línea mezclados está en blanco', () => {
    expect(estaEnBlanco(' \t\n  \r\n\t ')).toBe(true);
  });

  it('@RECU-7.2 con texto no está en blanco', () => {
    expect(estaEnBlanco('La memoria de trabajo es limitada')).toBe(false);
  });

  it('@RECU-7.2 con una sola letra entre espacios no está en blanco', () => {
    expect(estaEnBlanco('  a \n')).toBe(false);
  });

  it('@RECU-7.2 con un solo signo no está en blanco', () => {
    expect(estaEnBlanco('?')).toBe(false);
  });
});

describe('aciertoDeLaAbierta', () => {
  it('@RECU-7.5 acertada deja un intento acertado', () => {
    expect(aciertoDeLaAbierta('acertada')).toBe(true);
  });

  it('@RECU-7.6 fallada deja un intento fallado', () => {
    expect(aciertoDeLaAbierta('fallada')).toBe(false);
  });

  it('@RECU-7.7 dudosa no deja intento: no es ni acierto ni fallo', () => {
    expect(aciertoDeLaAbierta('dudosa')).toBeUndefined();
  });
});
