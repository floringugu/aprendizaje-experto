import { describe, expect, it } from 'vitest';
import {
  avisoDeModelo,
  FASES,
  OBJETIVO_POR_FASE,
  OBJETIVO_TRAS_CHECK_EN_LA_CI,
} from '../../scripts/arnes/comun/fases.ts';
import { ejecutarObjetivo } from '../../scripts/arnes/comun/make.ts';
import { RAIZ } from '../../scripts/arnes/comun/raiz.ts';

describe('avisoDeModelo', () => {
  it('no avisa si la conversación usa el modelo de la fase, o si no se sabe cuál usa', () => {
    expect(avisoDeModelo('impl', 'claude-sonnet-5-5')).toBeUndefined();
    expect(avisoDeModelo('specs', 'claude-sonnet-5-5')).toBeUndefined();
    expect(avisoDeModelo('aceptacion', undefined)).toBeUndefined();
  });

  it('avisa si la conversación usa otro modelo', () => {
    expect(avisoDeModelo('aceptacion', 'claude-opus-5-5')).toBe(
      'esta conversación usa claude-opus-5-5 y la fase aceptacion pide sonnet (cámbialo con /model)',
    );
  });
});

describe('OBJETIVO_TRAS_CHECK_EN_LA_CI', () => {
  /** Los pasos de package.json que ejecuta un objetivo de make, leídos de «make -n» sin ejecutarlos. */
  function pasosDe(objetivo: string): string[] {
    const lista = /for paso in ([^;]+);/.exec(ejecutarObjetivo(RAIZ, `-n ${objetivo}`).salida)?.[1];
    if (lista === undefined) throw new Error(`make ${objetivo} no ejecuta pasos`);
    return lista.trim().split(/\s+/);
  }

  it('make check y el objetivo de la CI juntos pasan todos los pasos del objetivo de la fase', () => {
    for (const fase of FASES) {
      const tras = OBJETIVO_TRAS_CHECK_EN_LA_CI[fase];
      const pasados = new Set([...pasosDe('check'), ...(tras === undefined ? [] : pasosDe(tras))]);
      const sinPasar = pasosDe(OBJETIVO_POR_FASE[fase]).filter((paso) => !pasados.has(paso));
      expect(sinPasar, `fase ${fase}`).toEqual([]);
    }
  });

  it('no repite en la CI ningún paso de make check', () => {
    const deCheck = new Set(pasosDe('check'));
    for (const fase of FASES) {
      const tras = OBJETIVO_TRAS_CHECK_EN_LA_CI[fase];
      const repetidos = tras === undefined ? [] : pasosDe(tras).filter((paso) => deCheck.has(paso));
      expect(repetidos, `fase ${fase}`).toEqual([]);
    }
  });
});
