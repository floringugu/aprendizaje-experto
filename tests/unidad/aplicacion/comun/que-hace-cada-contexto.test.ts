import { describe, expect, it } from 'vitest';
import { QUE_HACE_CADA_CONTEXTO, type ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';

// La tabla de «qué hace cada contexto» (D36): cada columna se prueba por separado, con los contextos
// que dicen las reglas citadas, para que un valor cambiado no pase por la suma de las otras.

const quienes = (campo: 'intentoDelItem' | 'programaRepaso', valor: boolean): ContextoRespuesta[] =>
  (Object.keys(QUE_HACE_CADA_CONTEXTO) as ContextoRespuesta[])
    .filter((contexto) => QUE_HACE_CADA_CONTEXTO[contexto][campo] === valor)
    .toSorted();

describe('QUE_HACE_CADA_CONTEXTO', () => {
  it('@MAST-1.4 @MAST-1.8 @CALI-12.1 los intentos del ítem son los que no vienen antes de la instrucción, ni son reintentos, ni son del experimento', () => {
    expect(quienes('intentoDelItem', false)).toStrictEqual([
      'experimento_estudio',
      'experimento_prueba',
      'exploracion',
      'prepregunta',
      'reintento',
    ]);
  });

  it('@PLAN-1.5 @MAST-8.1 solo programan repaso los contextos que ensenan o miden, no la transferencia ni los experimentos', () => {
    expect(quienes('programaRepaso', true)).toStrictEqual([
      'diagnostico',
      'intercalado',
      'practica',
      'repaso',
      'retencion',
    ]);
  });

  it('@RECU-6.8 la clase en la cola de la sesión: mide, ensena, reintento, previa o no cuenta', () => {
    const clases = Object.fromEntries(
      Object.entries(QUE_HACE_CADA_CONTEXTO).map(([contexto, { clase }]) => [contexto, clase]),
    );
    expect(clases).toStrictEqual({
      diagnostico: 'mide',
      practica: 'ensena',
      repaso: 'ensena',
      intercalado: 'ensena',
      retencion: 'mide',
      transferencia: 'mide',
      exploracion: 'previa',
      prepregunta: 'previa',
      reintento: 'reintento',
      experimento_estudio: undefined,
      experimento_prueba: undefined,
    });
  });

  it('@CALI-2.3 @CALI-12.1 @CALI-13.1 cómo entra cada contexto en el bucle: intento, exploración, prepregunta, reintento o no entra', () => {
    const origenes = Object.fromEntries(
      Object.entries(QUE_HACE_CADA_CONTEXTO).map(([contexto, { origenEnElBucle }]) => [contexto, origenEnElBucle]),
    );
    expect(origenes).toStrictEqual({
      diagnostico: 'intento',
      practica: 'intento',
      repaso: 'intento',
      intercalado: 'intento',
      retencion: 'intento',
      transferencia: 'intento',
      exploracion: 'exploracion',
      prepregunta: 'prepregunta',
      reintento: 'reintento',
      experimento_estudio: undefined,
      experimento_prueba: undefined,
    });
  });
});
