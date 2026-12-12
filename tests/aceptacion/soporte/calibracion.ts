import assert from 'node:assert/strict';
import { defineParameterType } from '@cucumber/cucumber';
import type { AperturaSesion, Calibracion, GrupoDeItems, Silueta } from '../../../src/aplicacion/bucl/bucle.ts';
import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import type { ContextoRespuesta, Sesion } from '../../../src/aplicacion/comun/sesiones.ts';
import { cerrarBucleSemanal, ejecutarBucleSemanal, reintentar, responder } from './acciones.ts';
import { presente } from './comprobar.ts';
import { leerCsv } from './csv.ts';
import type { FilaCsv } from './csv.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { objetivoDelContenidoDePrueba } from './nombres-objetivos.ts';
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

/** La calibración que devolvió el último bucle semanal. */
export function calibracionDelBucle(mundo: Mundo): Calibracion {
  return presente(mundo.bucle.resultado, 'el resultado del bucle semanal').calibracion;
}

/** Lo que recuerdan los pasos de la calibración entre el «Entonces» que comprueba una silueta y el que sigue. */
class EscenarioCalibracion {
  /** La última silueta comprobada: «su frase es…» y «el relleno llega justo…» hablan de ella. */
  ultimaSilueta: Silueta | undefined;
}

const escenarios = new WeakMap<Mundo, EscenarioCalibracion>();

/** Estado de calibración del escenario, sin tocar `Mundo`: se crea al pedirlo por primera vez. */
export function escenarioCalibracion(mundo: Mundo): EscenarioCalibracion {
  const existente = escenarios.get(mundo);
  if (existente !== undefined) {
    return existente;
  }
  const nuevo = new EscenarioCalibracion();
  escenarios.set(mundo, nuevo);
  return nuevo;
}

// «los ítems practicados» o «los casos nuevos» (los reservados): los dos grupos que tienen silueta (CALI-4.4).
defineParameterType({
  name: 'grupo_de_items',
  regexp: /los (?:ítems practicados|casos nuevos)/,
  transformer: (texto: string): GrupoDeItems => (texto.endsWith('practicados') ? 'practicados' : 'reservados'),
});

/** Lo que dice un escenario del relleno y del contorno de una silueta, con su frecuencia si la da: «el contorno al 80 % y…». */
export interface Trazo {
  readonly contorno: number;
  readonly relleno: number;
  readonly frecuencia?: string;
}

defineParameterType({
  name: 'trazo',
  regexp: /el contorno al (\d+) % y el relleno al (\d+) %(?:, «([^»]*)»)?/,
  transformer: (contorno: string, relleno: string, frecuencia: string | undefined): Trazo => ({
    contorno: Number(contorno),
    relleno: Number(relleno),
    ...(frecuencia === undefined ? {} : { frecuencia }),
  }),
});

/** Lo que dice un escenario de los ítems que respondió: «con una confianza media del 80 % …, y acertó 6». */
export interface ConfianzaYAciertos {
  readonly confianza: number;
  readonly aciertos: number;
}

defineParameterType({
  name: 'confianza_y_aciertos',
  regexp: /con una confianza media del (\d+) %(?: en su último intento)?, y acertó (\d+)/,
  transformer: (confianza: string, aciertos: string): ConfianzaYAciertos => ({
    confianza: Number(confianza),
    aciertos: Number(aciertos),
  }),
});

/** La silueta del grupo en el objetivo, si el paso de calibración la enseña. */
export function siluetaDe(mundo: Mundo, grupo: GrupoDeItems, objetivo: string): Silueta | undefined {
  return calibracionDelBucle(mundo).siluetas.find(
    (silueta) => silueta.objetivo === objetivo && silueta.grupo === grupo,
  );
}

/** Cómo llama el título de una silueta a su grupo de ítems: los reservados son «casos nuevos» (CALI-6.4). */
const GRUPO_EN_EL_TITULO: Readonly<Record<GrupoDeItems, string>> = {
  practicados: 'ítems practicados',
  reservados: 'casos nuevos',
};

/** Así empieza el título de una silueta: el nombre corto de su objetivo, una coma y su grupo de ítems (CALI-6.4). */
export function inicioDelTitulo(mundo: Mundo, silueta: Pick<Silueta, 'objetivo' | 'grupo'>): string {
  const nombre = presente(
    objetivoDelContenidoDePrueba(mundo, silueta.objetivo).nombre,
    `el nombre corto de ${silueta.objetivo}`,
  );
  return `${nombre}, ${GRUPO_EN_EL_TITULO[silueta.grupo]}`;
}

/** La silueta con su dibujo, y la recuerda para los pasos que hablan de «su» frase o forma. */
export function siluetaConDibujo(mundo: Mundo, grupo: GrupoDeItems, objetivo: string): NonNullable<Silueta['dibujo']> {
  const silueta = presente(siluetaDe(mundo, grupo, objetivo), `la silueta de ${grupo} de ${objetivo}`);
  escenarioCalibracion(mundo).ultimaSilueta = silueta;
  return presente(silueta.dibujo, `el dibujo de la silueta de ${grupo} de ${objetivo}`);
}

/** Contexto con el que se responden los ítems reservados que no dicen otro: son los casos nuevos de la transferencia. */
const CONTEXTO_DE_RESERVADOS: ContextoRespuesta = 'transferencia';

/**
 * La persona responde `total` ítems del grupo de `objetivo` que aún no ha respondido, todos con la misma
 * confianza (así es la media), y acierta los `aciertos` primeros. Crea los ítems que falten; los reservados, con
 * el contexto de la transferencia.
 */
export function responderGrupo(
  mundo: Mundo,
  respuestas: ConfianzaYAciertos & { readonly objetivo: string; readonly grupo: GrupoDeItems; readonly total: number },
): void {
  const contenido = mundo.contenido();
  const reservado = respuestas.grupo === 'reservados';
  const sinResponder = (): string[] =>
    (reservado ? contenido.reservados(respuestas.objetivo) : contenido.itemsDe(respuestas.objetivo))
      .filter((item) => !mundo.intentos.has(item.id))
      .map((item) => item.id);
  const faltan = respuestas.total - sinResponder().length;
  if (faltan > 0) {
    const existentes = new Set(
      [...contenido.itemsDe(respuestas.objetivo), ...contenido.reservados(respuestas.objetivo)].map((item) => item.id),
    );
    contenido.agregarItems(respuestas.objetivo, faltan);
    contenido
      .itemsDe(respuestas.objetivo)
      .filter((item) => reservado && !existentes.has(item.id))
      .forEach((item) => {
        contenido.reservar(item.id);
      });
  }
  sinResponder()
    .slice(0, respuestas.total)
    .forEach((item, posicion) => {
      responder(mundo, {
        item,
        correcta: posicion < respuestas.aciertos,
        confianza: respuestas.confianza,
        contexto: reservado ? CONTEXTO_DE_RESERVADOS : undefined,
      });
    });
}

/**
 * La persona responde los ítems de una tabla («ítem», «confianza», «correcta» y, si lo dice, «contexto»), en
 * el objetivo indicado. Un reintento no declara confianza. La exploración es de problemas.
 */
export function responderFilas(
  mundo: Mundo,
  filas: readonly Readonly<Record<string, string>>[],
  objetivo: string,
): void {
  for (const fila of filas) {
    const id = fila['ítem'] ?? '';
    const contexto = fila['contexto'] ?? 'practica';
    const correcta = fila['correcta'] === 'sí';
    mundo.contenido().asegurarItem(id, objetivo);
    if (contexto === 'reintento') {
      reintentar(mundo, { item: id, correcta });
      continue;
    }
    if (contexto === 'exploracion') {
      mundo.contenido().cambiarItem(id, { tipo: 'problema' });
    }
    responder(mundo, {
      item: id,
      correcta,
      confianza: Number(fila['confianza']),
      contexto: contexto === 'practica' ? undefined : (contexto as ContextoRespuesta),
    });
  }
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
  return { apertura, sesion: iniciarSesionDePractica(mundo, { objetivo: 'O1' }) };
}

/** Las dos personas responden lo mismo: aciertan todo O1 y solo el primer ítem de los demás objetivos. */
export function repetirLaHistoria(mundo: Mundo, persona: number, confianza: number): void {
  mundo.contenido().objetivos.forEach((objetivo, posicion) => {
    mundo
      .contenido()
      .itemsDe(objetivo.id)
      .forEach((item, orden) => {
        const correcta = posicion === 0 || orden === 0;
        responder(mundo, { item: item.id, correcta, confianza, persona });
      });
  });
}

/** Una palabra suelta, sin contar las letras con tilde como separador. */
export function comoPalabra(palabra: string): RegExp {
  return new RegExp(`(?<![\\p{L}])${palabra}(?![\\p{L}])`, 'iu');
}

/** Las dos personas de los escenarios que comparan una con otra (CALI-3, CALI-12, INST-4.1). */
export const PERSONAS: readonly number[] = [0, 1];

/** La confianza con la que las dos personas responden su historia, alta para que haya tarjetas por abrir. */
const CONFIANZA_DE_LA_HISTORIA = 90;

/** Las dos responden lo mismo; la primera ve la pantalla de calibración del bucle y abre todas sus tarjetas. */
export function verLaPantallaYAbrirLasTarjetas(mundo: Mundo): void {
  PERSONAS.forEach((persona) => {
    repetirLaHistoria(mundo, persona, CONFIANZA_DE_LA_HISTORIA);
  });
  ejecutarBucleSemanal(mundo);
  for (const tarjeta of calibracionDelBucle(mundo).tarjetas) {
    aceptado(mundo.aplicacion().abrirTarjeta({ dominio: mundo.dominio, item: tarjeta.item }));
  }
}

/** Las filas de un CSV que exporta cada una de las dos personas, la primera con la primera. */
export function filasDeLasDos(mundo: Mundo, fichero: string): readonly (readonly FilaCsv[])[] {
  return PERSONAS.map((persona) => leerCsv(aceptado(mundo.aplicacion(persona).exportarCsv({ fichero }))).filas);
}
