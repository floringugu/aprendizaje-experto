import { describe, expect, it } from 'vitest';
import type { RecalculoFsrs } from '../../../../src/aplicacion/comun/puertos.ts';
import {
  CON_FSRS,
  DOMINIO,
  INICIO,
  PARAMETROS_DEL_BUCLE,
  PETICION,
  UN_MILISEGUNDO,
  despues,
  ejecutar,
  prepararBucle,
  sin,
} from './preparacion-bucle.ts';

describe('ejecutarBucle: paso 4, repasos', () => {
  it('@BUCL-2.3 cuenta los repasos hasta ahora más la periodicidad, el último instante incluido', () => {
    const preparado = prepararBucle();
    const { estado } = preparado;
    estado.repasos.programar('H1', { fecha: despues(INICIO, 7, -UN_MILISEGUNDO) });
    estado.repasos.programar('H2', { fecha: despues(INICIO, 7) });
    estado.repasos.programar('H3', { fecha: despues(INICIO, 7, UN_MILISEGUNDO) });
    // Uno atrasado también hay que hacerlo, y un ítem que ya no está en el contenido no se cuenta.
    estado.repasos.programar('H4', { fecha: despues(INICIO, -3) });
    estado.repasos.programar('borrado', { fecha: INICIO });
    expect(ejecutar(preparado).repasos).toStrictEqual({ ventanaDias: 7, cantidad: 3 });
  });

  it('@BUCL-1.4 la ventana es la periodicidad de la configuración en cada presentación', () => {
    const preparado = prepararBucle();
    preparado.estado.repasos.programar('H1', { fecha: despues(INICIO, 8) });
    expect(ejecutar(preparado).repasos).toStrictEqual({ ventanaDias: 7, cantidad: 0 });
    preparado.fijarParametros({ ...PARAMETROS_DEL_BUCLE, periodicidad_bucle_dias: { valor: 9 } });
    expect(ejecutar(preparado).repasos).toStrictEqual({ ventanaDias: 9, cantidad: 1 });
  });

  it('@BUCL-2.3 cuenta también las pruebas de retención que caen en la ventana', () => {
    const preparado = prepararBucle(INICIO, { ...PARAMETROS_DEL_BUCLE, retencion_diferida_semanas: { valor: [1, 2] } });
    preparado.estado.avance.cambiarDominado({ fecha: INICIO, objetivo: 'O1', dominado: true, acierto: 1 });
    // La de una semana cae el último día de la ventana; la de dos, fuera.
    expect(ejecutar(preparado).repasos).toStrictEqual({ ventanaDias: 7, cantidad: 1 });
  });

  it('@BUCL-2.3 con FSRS recalcula cada tarjeta con la retención y la hora de ahora, y cuenta con las fechas nuevas', () => {
    const entradas: RecalculoFsrs[] = [];
    const nuevas = new Map([
      ['T1', despues(INICIO, 20)],
      ['T2', despues(INICIO, 2)],
    ]);
    const preparado = prepararBucle(despues(INICIO, 1), CON_FSRS, {
      programar: () => {
        throw new Error('No programa');
      },
      recalcular: (entrada) => {
        entradas.push(entrada);
        return {
          tarjeta: `${String(entrada.tarjeta)}-nueva`,
          proximoRepaso: nuevas.get(String(entrada.tarjeta)) ?? INICIO,
        };
      },
    });
    const { estado } = preparado;
    const memoria = { repeticiones: 1, intervaloDias: 1, factor: 2.5 };
    const sinFsrs = { fecha: despues(INICIO, 3), sm2: memoria };
    estado.repasos.programar('H1', { fecha: despues(INICIO, 2), fsrs: 'T1', sm2: memoria });
    estado.repasos.programar('H2', { fecha: despues(INICIO, 30), fsrs: 'T2' });
    estado.repasos.programar('H3', sinFsrs);
    const cambios = estado.repasos.cambios;
    const resultado = ejecutar(preparado);
    const ahora = despues(INICIO, 1);
    expect(entradas).toStrictEqual([
      { tarjeta: 'T1', retencionObjetivo: 0.85, ahora },
      { tarjeta: 'T2', retencionObjetivo: 0.85, ahora },
    ]);
    expect(estado.repasos.de('H1')).toStrictEqual({ fecha: despues(INICIO, 20), fsrs: 'T1-nueva', sm2: memoria });
    expect(estado.repasos.de('H2')).toStrictEqual({ fecha: despues(INICIO, 2), fsrs: 'T2-nueva' });
    expect(estado.repasos.de('H3')).toBe(sinFsrs);
    expect(estado.repasos.cambios).toBe(cambios + 2);
    // H1 sale de la ventana (+20), H2 entra (+2) y H3 sigue dentro (+3).
    expect(resultado.repasos).toStrictEqual({ ventanaDias: 7, cantidad: 2 });
  });

  it('@BUCL-2.3 retomar el bucle vuelve a recalcular los repasos, con la configuración de entonces', () => {
    const retenciones: number[] = [];
    const preparado = prepararBucle(INICIO, CON_FSRS, {
      programar: () => {
        throw new Error('No programa');
      },
      recalcular: ({ retencionObjetivo }) => {
        retenciones.push(retencionObjetivo);
        return { tarjeta: 'T', proximoRepaso: INICIO };
      },
    });
    preparado.estado.repasos.programar('H1', { fecha: INICIO, fsrs: 'T' });
    ejecutar(preparado);
    preparado.fijarParametros({ ...CON_FSRS, retencion_objetivo_fsrs: { valor: 0.7 } });
    ejecutar(preparado);
    expect(retenciones).toStrictEqual([0.85, 0.7]);
  });

  it.each(['sm2', 'otro'])('@BUCL-2.3 con %s no recalcula nada ni lee la retención de FSRS', (principal) => {
    const parametros = sin(
      { ...PARAMETROS_DEL_BUCLE, planificador_algoritmo: { valor: { principal, alternativa: 'fsrs' } } },
      'retencion_objetivo_fsrs',
    );
    // El FSRS por defecto de `prepararBucle` falla si alguien lo llama.
    const preparado = prepararBucle(INICIO, parametros);
    const repaso = { fecha: despues(INICIO, 2), fsrs: 'T1' };
    preparado.estado.repasos.programar('H1', repaso);
    const resultado = ejecutar(preparado);
    expect(preparado.estado.repasos.de('H1')).toBe(repaso);
    expect(preparado.estado.repasos.cambios).toBe(1);
    expect(resultado.repasos.cantidad).toBe(1);
  });

  it('@BUCL-2.3 si el contenido deja de ser válido mientras se recalcula, rechaza en vez de presentar', () => {
    const preparado = prepararBucle(INICIO, CON_FSRS, {
      programar: () => {
        throw new Error('No programa');
      },
      recalcular: () => {
        // El contenido se estropea después de que `ejecutarBucle` lo leyera y antes de contar los repasos.
        preparado.ficheros.escribir(`contenido/${DOMINIO}.json`, new TextEncoder().encode('{}'));
        return { tarjeta: 'T', proximoRepaso: INICIO };
      },
    });
    preparado.estado.repasos.programar('H1', { fecha: INICIO, fsrs: 'T' });
    expect(preparado.casos.ejecutarBucle(PETICION).ok).toBe(false);
  });
});
