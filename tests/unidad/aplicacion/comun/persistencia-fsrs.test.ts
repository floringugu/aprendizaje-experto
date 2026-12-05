import { describe, expect, it } from 'vitest';
import { EstadoPersona } from '../../../../src/aplicacion/comun/estado.ts';
import type { CalificacionFsrs } from '../../../../src/aplicacion/comun/puertos.ts';
import { crearPlanificadorFsrs } from '../../../../src/infraestructura/plan/planificador-fsrs.ts';
import { LUNES, MARTES, recargada } from './persistencia-fabricas.ts';

// La tarjeta de FSRS que la aplicación guarda sin interpretar (PANT-2) tiene que volver de `progreso.json` tal
// como la espera el adaptador de `ts-fsrs` (regla que la feature no cubre): se prueba con el adaptador de verdad.

const planificador = crearPlanificadorFsrs();
const RETENCION = 0.9;
const CALIFICACIONES: readonly CalificacionFsrs[] = ['Again', 'Hard', 'Good', 'Easy'];

/** La tarjeta, guardada como `fsrs` del repaso de un ítem en `progreso.json` y vuelta a cargar. */
function porElFichero(tarjeta: unknown): unknown {
  const persona = new EstadoPersona();
  persona.estadoDe('ficticio').repasos.programar('I1', { fecha: LUNES, fsrs: tarjeta });
  return recargada(persona).estadoDe('ficticio').repasos.de('I1')?.fsrs;
}

describe('la tarjeta de FSRS en progreso.json', () => {
  it.each(CALIFICACIONES)(
    'programar con la tarjeta recargada da lo mismo que con la de antes de guardarla (%s)',
    (calificacion) => {
      const primera = planificador.programar({
        tarjeta: undefined,
        calificacion: 'Good',
        retencionObjetivo: RETENCION,
        ahora: LUNES,
      });
      const repaso = { calificacion, retencionObjetivo: RETENCION, ahora: MARTES };
      const sinFichero = planificador.programar({ ...repaso, tarjeta: primera.tarjeta });
      const conFichero = planificador.programar({ ...repaso, tarjeta: porElFichero(primera.tarjeta) });
      expect(conFichero).toStrictEqual(sinFichero);
    },
  );

  it('la tarjeta recién creada, sin ningún repaso, también sobrevive: no pierde su estado', () => {
    const nueva = planificador.programar({
      tarjeta: undefined,
      calificacion: 'Again',
      retencionObjetivo: RETENCION,
      ahora: LUNES,
    });
    expect(porElFichero(nueva.tarjeta)).toStrictEqual(nueva.tarjeta);
  });

  it('tras varios repasos, pasando cada tarjeta por el fichero, sale lo mismo que sin pasar por él', () => {
    const calificaciones: readonly CalificacionFsrs[] = ['Good', 'Hard', 'Again', 'Easy', 'Good'];
    let sinFichero: unknown = undefined;
    let conFichero: unknown = undefined;
    calificaciones.forEach((calificacion, semana) => {
      const ahora = new Date(Date.UTC(2026, 2, 2 + 7 * semana, 9));
      const entrada = { calificacion, retencionObjetivo: RETENCION, ahora };
      const salidaSinFichero = planificador.programar({ ...entrada, tarjeta: sinFichero });
      const salidaConFichero = planificador.programar({ ...entrada, tarjeta: conFichero });
      expect(salidaConFichero).toStrictEqual(salidaSinFichero);
      sinFichero = salidaSinFichero.tarjeta;
      conFichero = porElFichero(salidaConFichero.tarjeta);
    });
    expect(conFichero).toStrictEqual(sinFichero);
  });
});
