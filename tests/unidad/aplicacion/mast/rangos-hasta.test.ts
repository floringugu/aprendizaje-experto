import { describe, expect, it } from 'vitest';
import { enDominio } from '../../../../src/aplicacion/comun/estado.ts';
import { aceptar } from '../../../../src/aplicacion/comun/resultado.ts';
import { rangoDelObjetivo } from '../../../../src/aplicacion/mast/rangos.ts';
import { DOMINIO } from '../tare/preparacion-examen.ts';
import {
  conO1Dominado,
  DOMINADO,
  HOY,
  ITEMS_DE_O1,
  preparar,
  pruebaDeRetencion,
  rangoDeO1,
  responder,
  responderO1,
  SEMANA_1,
  SEMANA_4,
  type Preparado,
} from './preparacion-rangos.ts';

// Los rangos de MAST hasta una fecha (BUCL-4): el rango que tenía un objetivo el día del bucle anterior.

describe('rangoDelObjetivo hasta una fecha', () => {
  const DIA_SIGUIENTE = new Date(DOMINADO.getTime() + 24 * 60 * 60 * 1000);
  const ANTES_DEL_TODO = new Date(DOMINADO.getTime() - 1);

  /** El rango de O1 con la regla de `rangoDelObjetivo`, con `hasta` o sin él. */
  function rangoHasta(preparado: Preparado, hasta?: Date): unknown {
    const resultado = enDominio(preparado.entorno, DOMINIO, (situacion) =>
      aceptar(rangoDelObjetivo(preparado.entorno, situacion, { objetivo: 'O1', hasta })),
    );
    return resultado.ok ? resultado.valor : resultado;
  }

  /** O1 con 8 de 20 aciertos el `DOMINADO` y 17 (ya dominado) desde `SEMANA_1`. */
  function dominadoLaSemana1(): Preparado {
    const preparado = preparar();
    responderO1(preparado, 8);
    ITEMS_DE_O1.slice(8, 17).forEach((id) => {
      responder(preparado, { item: id, fecha: SEMANA_1, correcta: true });
    });
    return preparado;
  }

  it('@BUCL-4 un objetivo dominado después de `hasta` aparece sin dominar: Bronce con el acierto de entonces, no Plata', () => {
    const preparado = dominadoLaSemana1();
    expect(rangoHasta(preparado)).toStrictEqual({ rango: 'Plata' });
    expect(rangoHasta(preparado, DIA_SIGUIENTE)).toStrictEqual({ rango: 'Bronce', nivel: 'I' });
    expect(rangoHasta(preparado, DOMINADO)).toStrictEqual({ rango: 'Bronce', nivel: 'I' });
  });

  it('@BUCL-4 los intentos y el cambio de dominio de la misma fecha de `hasta` sí cuentan', () => {
    expect(rangoHasta(dominadoLaSemana1(), SEMANA_1)).toStrictEqual({ rango: 'Plata' });
  });

  it('@BUCL-4 con `hasta` anterior a todos los intentos, el objetivo no tiene rango', () => {
    expect(rangoHasta(conO1Dominado(), ANTES_DEL_TODO)).toStrictEqual({});
  });

  it('@BUCL-4 un fallo posterior a `hasta` no quita el rango que había: Plata en vez de Bronce', () => {
    const preparado = conO1Dominado();
    responder(preparado, { item: 'I1', fecha: SEMANA_1, correcta: false, contexto: 'repaso' });
    expect(rangoHasta(preparado)).toStrictEqual({ rango: 'Bronce', nivel: 'III' });
    expect(rangoHasta(preparado, DIA_SIGUIENTE)).toStrictEqual({ rango: 'Plata' });
  });

  it('@BUCL-4 una prueba de retención posterior a `hasta` no cuenta', () => {
    const preparado = conO1Dominado();
    pruebaDeRetencion(preparado, SEMANA_1);
    pruebaDeRetencion(preparado, SEMANA_4);
    expect(rangoHasta(preparado, DIA_SIGUIENTE)).toStrictEqual({ rango: 'Plata' });
    expect(rangoHasta(preparado, SEMANA_1)).toStrictEqual({ rango: 'Oro' });
    expect(rangoHasta(preparado, SEMANA_4)).toStrictEqual({ rango: 'Diamante' });
  });

  it('@BUCL-4 un examen final suspendido entregado después de `hasta` no cuenta, y el de la misma fecha sí', () => {
    const preparado = preparar();
    responderO1(preparado, 8);
    const entregadoEn = new Date('2026-03-20T12:00:00Z');
    preparado.estado.examen.registrar({
      entregadoEn,
      preguntas: Array.from({ length: 100 }, (_, posicion) => ({
        id: `P${String(posicion + 1)}`,
        objetivo: 'O1',
        tipo: 'cerrada',
        enunciado: `Enunciado ${String(posicion + 1)}`,
        respuesta: 'b',
        resultado: 'fallada',
      })),
    });
    expect(rangoHasta(preparado)).toStrictEqual({});
    expect(rangoHasta(preparado, entregadoEn)).toStrictEqual({});
    expect(rangoHasta(preparado, new Date(entregadoEn.getTime() - 1))).toStrictEqual({ rango: 'Bronce', nivel: 'I' });
  });

  it('@BUCL-4 sin `hasta`, o con uno posterior a todo, el rango es el de consultarRangoDeObjetivo', () => {
    const preparado = conO1Dominado();
    pruebaDeRetencion(preparado, SEMANA_1);
    expect(rangoHasta(preparado)).toStrictEqual({ rango: 'Oro' });
    expect(rangoHasta(preparado, HOY)).toStrictEqual({ rango: 'Oro' });
    expect(rangoDeO1(preparado)).toStrictEqual({ objetivo: 'O1', rango: 'Oro' });
  });
});
