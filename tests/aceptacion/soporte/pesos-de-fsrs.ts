import assert from 'node:assert/strict';
import { reintentar, responder } from './acciones.ts';
import type { DiaOInstante } from './bucle-de-parametros.ts';
import { ejecutarYTerminarElBucle, instanteDe } from './bucle-de-parametros.ts';
import { presente } from './comprobar.ts';
import type { Mundo } from './mundo.ts';
import { crearObjetivo } from './pruebas-de-retencion.ts';
import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';

// Los repasos de hechos que ve el optimizador de los pesos de FSRS y la optimización misma (PLAN-8). Son funciones de
// preparación: las llaman los pasos de PLAN-8 y también INST-5.

const SEGUNDO_MS = 1000;
/** Segundos de más antes de la optimización, para que ningún repaso caiga después de ella. */
const MARGEN_EN_SEGUNDOS = 5;

/** Las respuestas que la persona da a hechos: cuántas son primeros intentos y cuántos de ellos se reintentan en la sesión. */
interface PeticionDeRepasos {
  readonly repasos: number;
  /** Cuántos de los primeros intentos se fallan y se reintentan, bien, en la misma sesión (PLAN-8.4). */
  readonly reintentos?: number;
}

/**
 * La persona responde `repasos` hechos nuevos, uno cada segundo, y los primeros `reintentos` los falla y los reintenta al
 * momento. Cada reintento queda anotado en el escenario con el instante en que se respondió. Crea un objetivo con esos hechos.
 */
export function registrarRepasos(mundo: Mundo, peticion: PeticionDeRepasos): void {
  const reintentos = peticion.reintentos ?? 0;
  const objetivo = crearObjetivo(mundo, { problemas: 0, hechos: peticion.repasos, reservados: 0, ejemplo: false });
  mundo
    .contenido()
    .itemsDe(objetivo)
    .forEach(({ id }, posicion) => {
      const reintentado = posicion < reintentos;
      mundo.reloj.avanzarMs(SEGUNDO_MS);
      responder(mundo, { item: id, correcta: !reintentado, contexto: 'practica' });
      if (reintentado) {
        mundo.reloj.avanzarMs(SEGUNDO_MS);
        mundo.planificador.reintentos.push({ item: id, instante: mundo.reloj.ahora() });
        reintentar(mundo, { item: id, correcta: true });
      }
    });
}

/**
 * Los pesos se han optimizado en esa fecha con `repasos` repasos de hechos: la persona los registra justo antes y el bucle
 * semanal de esa fecha ejecuta el optimizador. Si la persona ya tenía repasos de hechos, solo se registran los que faltan. Falla
 * si el optimizador no se ejecuta, porque entonces el escenario no parte de lo que dice. Deja anotado lo que el escenario necesita
 * para saber qué ocurre después: cuántas veces se había ejecutado y qué pesos usa FSRS.
 */
export function optimizarPesos(mundo: Mundo, peticion: { repasos: number; fecha: DiaOInstante }): void {
  const { repasos, fecha } = peticion;
  const minimo = parametroNumerico(mundo.parametros, 'optimizador_fsrs_repasos_minimos');
  assert.ok(
    repasos >= minimo,
    `Con ${String(repasos)} repasos el optimizador no se ejecuta: hacen falta ${String(minimo)}`,
  );
  const instante = instanteDe(fecha);
  const ejecuciones = mundo.optimizadorFsrs.ejecuciones;
  const antes = ejecuciones.length;
  const nuevos = Math.max(0, repasos - mundo.planificadorFsrs.programaciones.length);
  mundo.reloj.fijar(new Date(instante.getTime() - (nuevos + MARGEN_EN_SEGUNDOS) * SEGUNDO_MS));
  if (nuevos > 0) {
    registrarRepasos(mundo, { repasos: nuevos });
  }
  ejecutarYTerminarElBucle(mundo, instante);
  assert.equal(ejecuciones.length, antes + 1, `El optimizador no se ejecutó con ${String(repasos)} repasos`);
  mundo.planificador.ejecucionesAntes = ejecuciones.length;
  mundo.planificador.pesosAnteriores = [...mundo.optimizadorFsrs.respuesta];
}

/**
 * Los pesos con los que programa ahora FSRS: la persona responde un hecho nuevo y se mira lo que recibió el planificador. Son
 * `undefined` mientras valgan los de la librería. Registra un repaso más.
 */
export function pesosQueUsaFsrs(mundo: Mundo): readonly number[] | undefined {
  const objetivo = crearObjetivo(mundo, { problemas: 0, hechos: 1, reservados: 0, ejemplo: false });
  const hecho = presente(mundo.contenido().itemsDe(objetivo)[0], 'el hecho con el que se comprueban los pesos');
  responder(mundo, { item: hecho.id, correcta: true, contexto: 'practica' });
  return presente(mundo.planificadorFsrs.programaciones.at(-1), 'ninguna llamada a FSRS').pesos;
}
