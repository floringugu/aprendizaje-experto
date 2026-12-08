import { describe, expect, it } from 'vitest';
import type { ResultadoBucle } from '../../../../src/aplicacion/bucl/bucle.ts';
import { modeloDelBucle } from '../../../../src/aplicacion/pant/pantalla-bucle.ts';
import type { ModeloDeProgreso } from '../../../../src/aplicacion/pant/pantallas.ts';
import { PASOS_DEL_BUCLE } from '../../../../src/dominio/bucl/pasos.ts';
import { TEMA_BASE } from './tema-de-prueba.ts';

// El paso 1 del bucle con la parada y el cambio de rango de cada objetivo (PANT-11, PANT-14, BUCL-4).

function resultadoDePrueba(cambios: Record<string, string> | undefined): ResultadoBucle {
  return {
    pasos: PASOS_DEL_BUCLE,
    pasoActual: 'resultados',
    resultados: {
      aciertoSinAyudaPorObjetivo: { O1: 0.58, O2: 0.9 },
      ...(cambios === undefined ? {} : { cambiosDeRangoPorObjetivo: cambios }),
      nombresPorObjetivo: { O1: 'Límites', O2: 'Derivadas' },
      pideAutoevaluacion: false,
    },
    calibracion: {
      hayRespuestas: false,
      confianzaMedia: 0,
      acierto: 0,
      diferencia: 0,
      siluetas: [],
      tarjetas: [],
      textos: [],
    },
    ajustes: [],
    repasos: { ventanaDias: 7, cantidad: 0 },
    revisionPlan: {
      pideIntencion: true,
      formatoIntencion: 'si X, entonces Y',
      puedeConfirmarAnterior: false,
      recordatorioSueno: false,
    },
  };
}

const PROGRESO: ModeloDeProgreso = {
  pantalla: 'progreso',
  dominio: 'ficticio',
  tema: TEMA_BASE,
  objetivos: [
    {
      objetivo: 'O1',
      nombre: 'Series',
      icono: 'serie',
      color: 'rango-bronce',
      candado: false,
      insignia: { forma: 'medalla', rango: 'Bronce', nivel: 'II' },
      rango: 'Bronce II',
    },
  ],
};

describe('modeloDelBucle: la parada y el cambio de rango', () => {
  it('pone la parada de su fila de «Progreso» y el cambio de rango a cada objetivo', () => {
    const modelo = modeloDelBucle(resultadoDePrueba({ O1: 'Series vuelve a Bronce II' }), PROGRESO);
    expect(modelo.resultados[0]).toEqual({
      objetivo: 'O1',
      porcentaje: 58,
      parada: {
        nombre: 'Series',
        icono: 'serie',
        color: 'rango-bronce',
        candado: false,
        insignia: { forma: 'medalla', rango: 'Bronce', nivel: 'II' },
      },
      cambioDeRango: 'Series vuelve a Bronce II',
    });
  });

  it('un objetivo sin fila en «Progreso» ni cambio queda sin parada y sin cambio', () => {
    const modelo = modeloDelBucle(resultadoDePrueba({ O1: 'x' }), PROGRESO);
    expect(modelo.resultados[1]).toEqual({ objetivo: 'O2', porcentaje: 90 });
    expect(modelo.resultados[1]?.parada).toBeUndefined();
    expect(modelo.resultados[1]?.cambioDeRango).toBeUndefined();
  });

  it('sin «Progreso» ni cambios, los resultados son los de siempre', () => {
    const modelo = modeloDelBucle(resultadoDePrueba(undefined));
    expect(modelo.resultados).toEqual([
      { objetivo: 'O1', porcentaje: 58 },
      { objetivo: 'O2', porcentaje: 90 },
    ]);
  });
});
