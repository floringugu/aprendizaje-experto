import assert from 'node:assert/strict';
import type { AperturaSesion, Calibracion } from '../../../src/aplicacion/bucle.ts';
import { parametroNumerico } from '../../../src/aplicacion/parametros.ts';
import type { Sesion } from '../../../src/aplicacion/sesiones.ts';
import { cerrarBucleSemanal, responder } from './acciones.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { instanteUtc } from './reloj.ts';
import { iniciarSesionDePractica } from './sesion.ts';

// Soporte de los datos de las pantallas de calibración: la silueta de un objetivo (CALI-4) y sus tarjetas
// por enseñar tras la prueba de retención (CALI-5). Lo mínimo que usan BUCL-2.5 y 2.6: `cali-pasos` lo amplía.

const HORA = '09:00:00';
/** Las semanas de retención diferida son 1 y 4: dominado el 2 de marzo, la prueba de la semana 4 es el 30. */
const DOMINADO_EL = '2026-03-02';
const BUCLE_ANTERIOR_EL = '2026-03-29';
const PRUEBA_DE_LA_SEMANA_4_EL = '2026-03-30';
/** Por encima de la confianza alta configurada (80): el ítem se da por seguro y tiene tarjeta. */
const CONFIANZA_SEGURA = 95;
const INTENCION_DE_PRUEBA = 'si son las 9:00 y estoy en la mesa, repaso 10 ítems';

function a(fecha: string): Date {
  return instanteUtc(fecha, HORA);
}

/**
 * Lo que enseña la pantalla de calibración del bucle. `Calibracion` aún no lo tiene (lo añade `cali-pasos`
 * con las firmas de CALI-4 a 6): cuando esté, este tipo se sustituye por el de `src/`.
 */
interface PantallaDeCalibracion {
  readonly siluetas?: readonly { readonly objetivo: string }[];
  readonly tarjetas?: readonly { readonly objetivo: string; readonly item: string }[];
}

/** Las siluetas y las tarjetas que enseña el paso de calibración, vacías si el bucle no las devuelve. */
export function pantallaDe(calibracion: Calibracion): Required<PantallaDeCalibracion> {
  const { siluetas = [], tarjetas = [] } = calibracion as Calibracion & PantallaDeCalibracion;
  return { siluetas, tarjetas };
}

/**
 * Deja a la persona con los datos de la silueta de `objetivo` y de sus tarjetas por enseñar: responde con
 * seguridad todos sus ítems el 2 de marzo, hace un bucle el 29 y, el 30, la prueba de retención de la
 * semana 4 con el mínimo de ítems de las pantallas. El diagnóstico se hace el 2 de marzo, para que el
 * siguiente bucle no toque hasta el 5 de abril.
 */
export function prepararSiluetaYTarjetas(mundo: Mundo, objetivo: string): void {
  mundo.diagnosticoPrevio = false;
  mundo.prepararAntes(() => {
    mundo.reloj.fijar(a(DOMINADO_EL));
    mundo.terminarDiagnosticoSinItems();
  });
  mundo.preparar(() => {
    const minimo = parametroNumerico(mundo.parametros, 'minimo_items_calibracion_visual');
    mundo.contenido().asegurarItemsPorObjetivo(minimo);
    const items = mundo.contenido().itemsDe(objetivo);
    assert.ok(
      items.length >= minimo,
      `${objetivo} tiene ${String(items.length)} ítems y hacen falta ${String(minimo)}`,
    );
    for (const item of items) {
      responder(mundo, { item: item.id, correcta: true, confianza: CONFIANZA_SEGURA });
    }
    aceptado(mundo.aplicacion().evaluarObjetivo({ dominio: mundo.dominio, objetivo }));
    mundo.reloj.fijar(a(BUCLE_ANTERIOR_EL));
    cerrarBucleSemanal(mundo, INTENCION_DE_PRUEBA);
    mundo.reloj.fijar(a(PRUEBA_DE_LA_SEMANA_4_EL));
    mundo.sesion = aceptado(mundo.aplicacion().iniciarSesion({ dominio: mundo.dominio, tipo: 'retencion', objetivo }));
    for (const item of items.slice(0, minimo)) {
      responder(mundo, { item: item.id, correcta: true, contexto: 'retencion' });
    }
  });
}

/** La persona abre una sesión de práctica el día siguiente a la prueba, cuando el bucle aún no toca. */
export function abrirSesionDePracticaAntesDelBucle(mundo: Mundo): { apertura: AperturaSesion; sesion: Sesion } {
  mundo.listo();
  mundo.reloj.avanzarDias(1);
  const apertura = aceptado(mundo.aplicacion().abrirSesion({ dominio: mundo.dominio }));
  assert.equal(apertura.bucles, 0, 'El bucle semanal ya toca: no es antes del bucle');
  return { apertura, sesion: iniciarSesionDePractica(mundo) };
}
