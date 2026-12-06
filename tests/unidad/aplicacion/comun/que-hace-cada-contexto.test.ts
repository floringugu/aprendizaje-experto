import { describe, expect, it } from 'vitest';
import { QUE_HACE_CADA_CONTEXTO, type ContextoRespuesta } from '../../../../src/aplicacion/comun/sesiones.ts';

// La tabla de «qué hace cada contexto» (D36): cada columna se prueba por separado, con los contextos
// que dicen las reglas citadas, para que un valor cambiado no pase por la suma de las otras.

const quienes = (campo: 'intentoDelItem' | 'programaRepaso', valor: boolean): ContextoRespuesta[] =>
  (Object.keys(QUE_HACE_CADA_CONTEXTO) as ContextoRespuesta[])
    .filter((contexto) => QUE_HACE_CADA_CONTEXTO[contexto][campo] === valor)
    .toSorted();

describe('QUE_HACE_CADA_CONTEXTO', () => {
  it('@MAST-1.4 @MAST-1.8 los intentos del ítem son los que no vienen antes de la instrucción ni son reintentos', () => {
    expect(quienes('intentoDelItem', false)).toStrictEqual(['exploracion', 'prepregunta', 'reintento']);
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
});
