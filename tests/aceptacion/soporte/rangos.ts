import assert from 'node:assert/strict';
import type { RangoDeObjetivo } from '../../../src/aplicacion/mast/dominio.ts';
import { dominarObjetivo, llevarAcierto, progresoCompleto, progresoDe, responder } from './acciones.ts';
import { presente } from './comprobar.ts';
import { sembrarPorAcierto } from './examen-final.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { instanteUtc } from './reloj.ts';
import { itemsDe } from './sesion.ts';

// Soporte de los pasos de los rangos de MAST (MAST-9 a MAST-12): dejar un objetivo dominado en una
// fecha con unas pruebas de retención hechas, y calcular y describir el rango tal como lo escribe el feature.

const HORA_DE_LOS_ESCENARIOS = '09:00:00';
const PRIMER_EXAMEN = '2026-01-15';
const SEGUNDO_EXAMEN = '2026-04-15';
const ACIERTO_DEL_EXAMEN = 0.9;
const FASE_DE_LA_PERSONA_EXPERTA = 'avanzado_experto';
const FECHA = /\d{4}-\d{2}-\d{2}/g;

/** El reloj salta a esa fecha a las 9:00. Puede retroceder: es el día en que la persona hace lo que sigue. */
export function irAlDia(mundo: Mundo, fecha: string): void {
  mundo.reloj.fijar(instanteUtc(fecha, HORA_DE_LOS_ESCENARIOS));
}

/** «ninguna prueba», «la del 2026-03-09» o «las del 2026-03-09 y 2026-03-30» → sus fechas. */
export function fechasDeLasPruebas(texto: string): readonly string[] {
  return [...texto.matchAll(FECHA)].map((fecha) => fecha[0]);
}

/**
 * La persona hace la prueba de retención del objetivo ese día: empieza la sesión y responde cada ítem como
 * lo había respondido en su último intento, para que la prueba no cambie el acierto sin ayuda. Con `soloItems`
 * responde solo esos primeros ítems y deja la prueba incompleta (MAST-9.11).
 */
export function hacerPruebaDeRetencion(
  mundo: Mundo,
  peticion: { objetivo: string; fecha: string; soloItems?: number },
): void {
  irAlDia(mundo, peticion.fecha);
  const app = mundo.listo();
  mundo.sesion = aceptado(
    app.iniciarSesion({ dominio: mundo.dominio, tipo: 'retencion', objetivo: peticion.objetivo }),
  );
  // Sin `soloItems`, `slice` devuelve todos los ítems.
  itemsDe(mundo.sesion)
    .slice(0, peticion.soloItems)
    .forEach((item) => {
      responder(mundo, { item: item.id, correcta: mundo.intentos.get(item.id) ?? true, contexto: 'retencion' });
    });
  mundo.maestria.pruebasHechas.push(peticion.fecha);
}

/** Los ítems de cada objetivo con los que se mide el acierto: los 20 que dice dominio.feature en sus Antecedentes. */
export const ITEMS_POR_OBJETIVO = 20;

/**
 * El objetivo queda dominado ese día con ese acierto sin ayuda; si no lo estuviera, falla aquí y no al calcular el rango. Si el
 * dominio no tiene ítems (pantallas.feature no los pide), se le ponen los 20 de siempre: sin ítems no hay intentos y el objetivo
 * se queda «abierto».
 */
export function dominarEl(mundo: Mundo, peticion: { objetivo: string; fecha: string; acierto: number }): void {
  mundo.contenido().asegurarItemsPorObjetivo(ITEMS_POR_OBJETIVO);
  irAlDia(mundo, peticion.fecha);
  llevarAcierto(mundo, peticion.objetivo, peticion.acierto);
  comprobarDominado(mundo, peticion.objetivo, true);
}

/** El objetivo queda dominado ese día acertando todos sus ítems. */
export function dominarTodoEl(mundo: Mundo, peticion: { objetivo: string; fecha: string }): void {
  irAlDia(mundo, peticion.fecha);
  dominarObjetivo(mundo, peticion.objetivo);
  comprobarDominado(mundo, peticion.objetivo, true);
}

export function comprobarDominado(mundo: Mundo, objetivo: string, dominado: boolean): void {
  const estado = progresoDe(mundo, objetivo).estado;
  assert.equal(estado === 'dominado', dominado, `${objetivo} está «${estado}»`);
}

/** El rango de un objetivo calculado ahora por la aplicación (con el reloj donde esté). */
export function calcularRango(mundo: Mundo, objetivo: string): RangoDeObjetivo {
  const rango = aceptado(mundo.listo().consultarRangoDeObjetivo({ dominio: mundo.dominio, objetivo }));
  mundo.maestria.rangoDeObjetivo = rango;
  return rango;
}

/** El rango del dominio calculado ahora por la aplicación. */
export function calcularRangoDelDominio(mundo: Mundo): string | undefined {
  const rango = aceptado(mundo.listo().consultarRangoDeDominio({ dominio: mundo.dominio }));
  mundo.maestria.rangoDeDominio = rango;
  return rango.rango;
}

/** «Bronce I», «Plata»… como lo escribe el feature; «sin rango» si la persona aún no tiene ninguno. */
export function describirRango(rango: RangoDeObjetivo): string {
  if (rango.rango === undefined) {
    return 'sin rango';
  }
  return rango.nivel === undefined ? rango.rango : `${rango.rango} ${rango.nivel}`;
}

/** Todos los ficheros que ha escrito la aplicación, con lo que tienen ahora, para ver si algo cambia (MAST-9.7). */
export function fotoDeLosFicheros(mundo: Mundo): string {
  const ficheros = mundo.externos.ficheros;
  const rutas = [...new Set(ficheros.escritos.map((escrito) => escrito.ruta))].sort();
  return JSON.stringify(rutas.map((ruta) => [ruta, Buffer.from(ficheros.leer(ruta) ?? []).toString('base64')]));
}

/** La persona falla, en ese contexto, un ítem del objetivo que acertó en su último intento. */
export function fallarUnAcertado(mundo: Mundo, peticion: { objetivo: string; contexto: 'repaso' | 'retencion' }): void {
  const acertado = mundo
    .contenido()
    .itemsDe(peticion.objetivo)
    .find((item) => mundo.intentos.get(item.id) === true);
  responder(mundo, {
    item: presente(acertado, `un ítem acertado de ${peticion.objetivo}`).id,
    correcta: false,
    contexto: peticion.contexto,
  });
}

/** Dos exámenes finales aprobados con más de 3 meses de separación (TARE-3.1): la persona está en la fase experta. */
export function alcanzarElNivelExperto(mundo: Mundo): void {
  assert.equal(progresoCompleto(mundo).fase, FASE_DE_LA_PERSONA_EXPERTA, 'Solo se alcanza en la fase avanzada');
  sembrarPorAcierto(mundo, PRIMER_EXAMEN, ACIERTO_DEL_EXAMEN);
  sembrarPorAcierto(mundo, SEGUNDO_EXAMEN, ACIERTO_DEL_EXAMEN);
}
