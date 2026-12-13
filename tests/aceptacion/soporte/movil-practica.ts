import type { Aplicacion } from '../../../src/aplicacion/comun/aplicacion.ts';
import type { MaterialDelMovil } from '../../../src/aplicacion/movil/movil.ts';
import type { Sesion } from '../../../src/aplicacion/comun/sesiones.ts';
import { responder } from './acciones.ts';
import { presente } from './comprobar.ts';
import { leerCsv } from './csv.ts';
import type { FilaCsv } from './csv.ts';
import { PERSONA_DEL_PC } from './escenario-movil.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { MS_POR_DIA, instanteUtc } from './reloj.ts';

// Ayudas de los pasos de MOVI-4 (practicar en el móvil sin conexión): programar repasos, abrir la sesión de repasos en el móvil
// y en el PC, y leer lo que el móvil tiene registrado.

/** La hora a la que se responde y a la que vence el repaso, como en PANT-2.4. */
const HORA_DEL_REPASO = '09:00:00';

interface RepasosProgramados {
  readonly items: readonly string[];
  readonly fecha: string;
}

/** El material del dominio actual tal como lo tiene el móvil, sin tocar la nube. */
export async function materialDelDominioEnElMovil(actual: Mundo): Promise<MaterialDelMovil> {
  const app = await actual.listoAsincrono();
  return presente(
    app.consultarMaterialDelMovil().find((material) => material.dominio === actual.dominio),
    `el material de «${actual.dominio}» en el móvil`,
  );
}

/** SM-2 y el reloj en el día anterior a `fecha` a esa hora: el primer acierto de un ítem queda programado para `fecha`. */
export function ponerSm2EnElDiaAnterior(actual: Mundo, fecha: string, hora: string): void {
  actual.establecerParametro('planificador_algoritmo', { principal: 'sm2', alternativa: 'fsrs' });
  actual.reloj.fijar(new Date(instanteUtc(fecha, hora).getTime() - MS_POR_DIA));
}

/**
 * Deja un repaso programado para `fecha` de cada ítem, en el móvil y en el PC con los mismos datos: con SM-2 el primer acierto de
 * un ítem de tipo «hecho» lo programa para el día siguiente (PLAN-2.1), así que se responde el día anterior a las 09:00.
 */
export function programarRepasosEnElMovilYEnElPc(actual: Mundo, repasos: RepasosProgramados): void {
  ponerSm2EnElDiaAnterior(actual, repasos.fecha, HORA_DEL_REPASO);
  [0, PERSONA_DEL_PC].forEach((persona) => {
    repasos.items.forEach((item) => {
      responder(actual, { item, correcta: true, persona });
    });
  });
}

/** El reloj, a la hora de los repasos de ese día. */
export function fijarElDiaDeLosRepasos(actual: Mundo, fecha: string): void {
  actual.reloj.fijar(instanteUtc(fecha, HORA_DEL_REPASO));
}

/** La persona abre la sesión de repasos en esa app: la sesión, si se abre, y si no, lo que rechazó, que queda en `ultimoResultado`. */
export function abrirLaSesionDeRepasos(actual: Mundo, app: Aplicacion): void {
  const resultado = app.iniciarSesion({ dominio: actual.dominio, tipo: 'repaso' });
  actual.ultimoResultado = resultado;
  actual.sesion = resultado.ok ? resultado.valor : undefined;
}

/** La sesión de repasos que da el PC con los mismos datos y a la misma hora. */
export function sesionDeRepasosDelPc(actual: Mundo): Sesion {
  return aceptado(actual.aplicacion(PERSONA_DEL_PC).iniciarSesion({ dominio: actual.dominio, tipo: 'repaso' }));
}

/** Los intentos del dominio que el móvil tiene en `respuestas.csv`. */
export function intentosEnElMovil(actual: Mundo): readonly FilaCsv[] {
  const csv = leerCsv(aceptado(actual.aplicacion().exportarCsv({ fichero: 'respuestas.csv' })));
  return csv.filas.filter((fila) => fila['dominio'] === actual.dominio);
}

/** La persona responde `cantidad` ítems del objetivo en el móvil y declara su confianza en cada uno. */
export function practicarEnElMovil(
  actual: Mundo,
  practica: { readonly cantidad: number; readonly objetivo: string; readonly persona?: number },
): void {
  actual.contenido().asegurarItemsPorObjetivo(practica.cantidad);
  actual
    .contenido()
    .itemsDe(practica.objetivo)
    .slice(0, practica.cantidad)
    .forEach((item) => {
      responder(actual, { item: item.id, correcta: true, persona: practica.persona ?? 0 });
    });
}
