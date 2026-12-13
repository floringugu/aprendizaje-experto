import assert from 'node:assert/strict';
import { ESTADO_HECHA } from '../../../src/aplicacion/movil/rutas.ts';
import type { PeticionDeLaNube } from '../../../src/aplicacion/movil/rutas.ts';
import { presente } from './comprobar.ts';
import { apagarElServicio, arrancarElServicio, peticionesDeCorregir } from './movil-nube.ts';
import { intentosEnElMovil } from './movil-practica.ts';
import type { Mundo } from './mundo.ts';
import { corregirConNiveles, declararAbierta, responderYDeclarar } from './preguntas-abiertas.ts';
import { instanteUtc } from './reloj.ts';

// Ayudas que comparten los pasos de la cola (MOVI-2), de las preguntas abiertas (MOVI-3) y de las reglas (MOVI-1.2).

const CRITERIO_POR_DEFECTO = 'Argumento';
const HORA_DE_LA_PRACTICA = '09:00:00';
const JUSTIFICACION_POR_DEFECTO = 'Justificación de la IA';
const NIVELES_POR_DEFECTO = [
  { nivel: 0, descriptor: 'Nivel 0' },
  { nivel: 1, descriptor: 'Nivel 1' },
  { nivel: 2, descriptor: 'Nivel 2' },
] as const;

export interface CorreccionEnEspera {
  entregar(criterio: string, niveles: readonly number[]): void;
}

/** Declara una pregunta abierta con la rúbrica de prueba y deja lista una corrección por defecto en la IA del PC. */
export function prepararAbiertaDeMovil(actual: Mundo, id: string, objetivo = 'O1'): void {
  declararAbierta(actual, { id, objetivo, criterio: CRITERIO_POR_DEFECTO, niveles: [...NIVELES_POR_DEFECTO] });
  if (actual.externos.iaDeExamenes.correccion === undefined) {
    corregirConNiveles(actual, CRITERIO_POR_DEFECTO, [2, 2, 2]);
  }
}

/**
 * Deja la IA de exámenes esperando hasta que el escenario diga qué niveles llegan (MOVI-3.5): así el servicio en marcha
 * reclama la petición al recibirla y termina de corregirla mientras la persona responde al siguiente ítem.
 */
export function prepararCorreccionEnEspera(actual: Mundo): CorreccionEnEspera {
  let resolver!: (correccion: { readonly criterio: string; readonly niveles: readonly number[] }) => void;
  const promesa = new Promise<{ readonly criterio: string; readonly niveles: readonly number[] }>((ok) => {
    resolver = ok;
  });
  actual.externos.iaDeExamenes.correccion = async (_peticion, vez) => {
    const { criterio, niveles } = await promesa;
    return { criterios: [{ criterio, nivel: niveles[vez - 1] ?? -1, justificacion: JUSTIFICACION_POR_DEFECTO }] };
  };
  return {
    entregar: (criterio, niveles) => {
      resolver({ criterio, niveles });
    },
  };
}

/** La persona responde la pregunta abierta en el móvil y declara su confianza; si el servicio está en marcha, espera a que repose. */
export async function pedirCorreccionEnElMovil(actual: Mundo, item: string): Promise<void> {
  await actual.listoAsincrono();
  await responderYDeclarar(actual, { item });
  await actual.movil.servicio?.esperarAReposo();
}

/** La persona responde la pregunta abierta en esa fecha (o ahora) y declara su confianza, sin esperar al servicio. */
export async function responderAbiertaEnElMovil(actual: Mundo, item: string, fecha?: string): Promise<void> {
  if (fecha !== undefined) {
    actual.reloj.fijar(instanteUtc(fecha, HORA_DE_LA_PRACTICA));
  }
  await actual.listoAsincrono();
  await responderYDeclarar(actual, { item });
}

/** El servicio del PC arranca un momento para resolver la cola con esos niveles y deja el resultado en la nube. */
export async function resolverCorreccionEnElPc(
  actual: Mundo,
  correccion: { readonly criterio: string; readonly niveles: readonly number[] },
): Promise<void> {
  corregirConNiveles(actual, correccion.criterio, correccion.niveles);
  const servicio = await arrancarElServicio(actual);
  await servicio.esperarAReposo();
  await apagarElServicio(actual);
}

/** La única petición de corregir el ítem en la nube, ya hecha y con resultado. */
export async function peticionDeCorregirHecha(actual: Mundo, item: string): Promise<PeticionDeLaNube> {
  const peticiones = await peticionesDeCorregir(actual, item);
  assert.equal(peticiones.length, 1, `peticiones de corregir ${item} en la nube`);
  const peticion = presente(peticiones[0], `la petición de ${item}`);
  assert.equal(peticion.estado, ESTADO_HECHA, `la petición de ${item} no está hecha`);
  assert.ok(peticion.resultado !== undefined, `la petición de ${item} no tiene resultado en la nube`);
  return peticion;
}

/** Comprueba que el móvil registró un único intento de ese ítem con el resultado y, si se indica, la fecha dada. */
export function comprobarIntentoDeAbiertaEnElMovil(
  actual: Mundo,
  esperado: { readonly item: string; readonly correcta: boolean; readonly fecha?: string },
): void {
  const filas = intentosEnElMovil(actual).filter((fila) => fila['item'] === esperado.item);
  assert.equal(filas.length, 1, `intentos de ${esperado.item} en el móvil`);
  const fila = presente(filas[0], `la fila de ${esperado.item}`);
  assert.equal(fila['correcta'], String(esperado.correcta), `resultado registrado de ${esperado.item}`);
  if (esperado.fecha !== undefined) {
    assert.ok(
      (fila['fecha'] ?? '').startsWith(esperado.fecha),
      `la fecha de ${esperado.item} no es ${esperado.fecha}: ${fila['fecha'] ?? ''}`,
    );
  }
}

/** Comprueba que la app enseña junto al elemento exactamente el aviso esperado. */
export async function comprobarAvisoJuntoA(actual: Mundo, elemento: string, aviso: string): Promise<void> {
  const app = await actual.listoAsincrono();
  assert.equal(app.avisoJuntoA(elemento), aviso, `el aviso junto a ${elemento}`);
}
