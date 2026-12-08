import { describe, expect, it } from 'vitest';
import type { AjusteAyuda, ResultadoBucle } from '../../../../src/aplicacion/bucl/bucle.ts';
import { modeloDelBucle, numeroDePaso } from '../../../../src/aplicacion/pant/pantalla-bucle.ts';
import { PASOS_DEL_BUCLE } from '../../../../src/dominio/bucl/pasos.ts';

// El modelo de las fichas del bucle semanal (ticket `bucl-pantallas`): las cuentas que hace `modeloDelBucle` y `numeroDePaso`.

interface Variaciones {
  readonly aciertos?: Record<string, number>;
  readonly nombres?: Record<string, string>;
  readonly ajustes?: readonly AjusteAyuda[];
  readonly puedeConfirmarAnterior?: boolean;
}

/** Un `ResultadoBucle` completo; cada prueba cambia solo lo que mira. */
function resultadoDePrueba(variaciones: Variaciones = {}): ResultadoBucle {
  return {
    pasos: PASOS_DEL_BUCLE,
    pasoActual: 'ajuste_ayuda',
    resultados: {
      aciertoSinAyudaPorObjetivo: variaciones.aciertos ?? {},
      nombresPorObjetivo: variaciones.nombres ?? {},
      pideAutoevaluacion: false,
    },
    calibracion: {
      hayRespuestas: true,
      confianzaMedia: 70,
      acierto: 50,
      diferencia: 20,
      siluetas: [],
      tarjetas: [],
      textos: ['uno', 'dos'],
    },
    ajustes: variaciones.ajustes ?? [],
    repasos: { ventanaDias: 7, cantidad: 3 },
    revisionPlan: {
      pideIntencion: true,
      formatoIntencion: 'si X, entonces Y',
      intencionAnterior: 'si llego, entonces repaso',
      puedeConfirmarAnterior: variaciones.puedeConfirmarAnterior ?? true,
      recordatorioSueno: true,
    },
  };
}

describe('modeloDelBucle: nombres', () => {
  it('@PANT-14.1 lleva los nombres con que se enseña cada objetivo, tal cual los da el bucle', () => {
    const nombres = { O1: 'Límites', O2: 'Derivadas' };
    expect(modeloDelBucle(resultadoDePrueba({ nombres })).nombres).toEqual(nombres);
  });
});

describe('modeloDelBucle: resultados', () => {
  it('redondea el porcentaje al entero más cercano, con sus bordes', () => {
    const modelo = modeloDelBucle(resultadoDePrueba({ aciertos: { A: 0.745, B: 0.744, C: 0, D: 1, E: 0.9 } }));
    expect(modelo.resultados).toEqual([
      { objetivo: 'A', porcentaje: 75 },
      { objetivo: 'B', porcentaje: 74 },
      { objetivo: 'C', porcentaje: 0 },
      { objetivo: 'D', porcentaje: 100 },
      { objetivo: 'E', porcentaje: 90 },
    ]);
  });

  it('respeta el orden de las claves, que no es el alfabético', () => {
    const modelo = modeloDelBucle(resultadoDePrueba({ aciertos: { O3: 0.5, O1: 0.2, O2: 0.8 } }));
    expect(modelo.resultados.map((r) => r.objetivo)).toEqual(['O3', 'O1', 'O2']);
  });

  it('sin objetivos con intentos, no hay resultados', () => {
    expect(modeloDelBucle(resultadoDePrueba()).resultados).toEqual([]);
  });
});

describe('modeloDelBucle: ajuste', () => {
  it('marca menos si se retiran más pasos y mas si se devuelven, en el orden de ajustes', () => {
    const modelo = modeloDelBucle(
      resultadoDePrueba({
        ajustes: [
          { objetivo: 'O2', pasosRetiradosAntes: 1, pasosRetiradosDespues: 3 },
          { objetivo: 'O1', pasosRetiradosAntes: 3, pasosRetiradosDespues: 1 },
          { objetivo: 'O3', pasosRetiradosAntes: 0, pasosRetiradosDespues: 1 },
          { objetivo: 'O4', pasosRetiradosAntes: 2, pasosRetiradosDespues: 1 },
        ],
      }),
    );
    expect(modelo.ajuste.cambios).toEqual([
      { objetivo: 'O2', cambio: 'menos' },
      { objetivo: 'O1', cambio: 'mas' },
      { objetivo: 'O3', cambio: 'menos' },
      { objetivo: 'O4', cambio: 'mas' },
    ]);
  });

  it('siguenIgual lleva los objetivos con intentos que no cambian, sin repetir, en el orden de las claves', () => {
    const modelo = modeloDelBucle(
      resultadoDePrueba({
        aciertos: { O4: 0.5, O1: 0.5, O3: 0.5, O2: 0.5 },
        ajustes: [
          { objetivo: 'O1', pasosRetiradosAntes: 0, pasosRetiradosDespues: 1 },
          { objetivo: 'O2', pasosRetiradosAntes: 2, pasosRetiradosDespues: 1 },
          // Un objetivo sin intentos esta semana que cambia: no está en las claves y no aparece en siguenIgual.
          { objetivo: 'O9', pasosRetiradosAntes: 0, pasosRetiradosDespues: 1 },
        ],
      }),
    );
    expect(modelo.ajuste.siguenIgual).toEqual(['O4', 'O3']);
  });

  it('un objetivo sin intentos que tampoco cambia no sale en ningún lado', () => {
    const modelo = modeloDelBucle(resultadoDePrueba({ aciertos: { O1: 0.5 } }));
    expect(modelo.ajuste.cambios).toEqual([]);
    expect(modelo.ajuste.siguenIgual).toEqual(['O1']);
  });

  it('primerBucle es verdadero si no se puede confirmar el plan anterior, y falso si sí', () => {
    expect(modeloDelBucle(resultadoDePrueba({ puedeConfirmarAnterior: false })).ajuste.primerBucle).toBe(true);
    expect(modeloDelBucle(resultadoDePrueba({ puedeConfirmarAnterior: true })).ajuste.primerBucle).toBe(false);
  });
});

describe('modeloDelBucle: lo que sale tal cual', () => {
  it('paso, pasos, calibracion, repasos y plan son los del resultado', () => {
    const resultado = resultadoDePrueba();
    const modelo = modeloDelBucle(resultado);
    expect(modelo.paso).toBe('ajuste_ayuda');
    expect(modelo.pasos).toBe(resultado.pasos);
    expect(modelo.calibracion).toBe(resultado.calibracion);
    expect(modelo.repasos).toEqual({ ventanaDias: 7, cantidad: 3 });
    expect(modelo.plan).toBe(resultado.revisionPlan);
    expect(modelo.plan.intencionAnterior).toBe('si llego, entonces repaso');
  });
});

describe('numeroDePaso', () => {
  it('es la posición en pasos más uno', () => {
    expect(PASOS_DEL_BUCLE.map((paso) => numeroDePaso(PASOS_DEL_BUCLE, paso))).toEqual([1, 2, 3, 4, 5]);
  });

  it('con un paso que no está en pasos, 0', () => {
    expect(numeroDePaso(['resultados', 'calibracion'], 'revision_plan')).toBe(0);
  });
});
