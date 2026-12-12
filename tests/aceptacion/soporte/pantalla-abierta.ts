import type {
  ModeloDeHoy,
  ModeloDePantalla,
  ModeloDeProgreso,
  NombreDePantalla,
} from '../../../src/aplicacion/pant/pantallas.ts';
import { presente } from './comprobar.ts';
import { aTexto } from './externos.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import type { HuellaDelPc } from './escenario-pantallas.ts';

// Lo que comparten los pasos de PANT que abren una pantalla en el propio PC, sin QR ni clave (PANT-1.1): la pantalla y su dominio.

/** El modelo de una pantalla que pide el propio PC; `dominio` es el de la que es de uno (`practica`). */
export function modeloDePantalla(actual: Mundo, pantalla: NombrePantallaConDominio): ModeloDePantalla {
  return aceptado(
    actual.listo().abrirPantalla({ desde: 'propio_pc', pantalla: pantalla.nombre, dominio: pantalla.dominio }),
  );
}

/** Una pantalla y, si es de un dominio, cuál. */
export interface NombrePantallaConDominio {
  readonly nombre: NombreDePantalla;
  readonly dominio?: string | undefined;
}

/** Cómo escribe el feature cada pantalla, y cómo la llama la aplicación. */
const PANTALLAS: Readonly<Record<string, NombreDePantalla>> = {
  Hoy: 'hoy',
  'Sesión de práctica': 'practica',
  Ajustes: 'ajustes',
  Progreso: 'progreso',
};

export function aPantalla(nombre: string): NombreDePantalla {
  return presente(PANTALLAS[nombre], `ninguna pantalla llamada «${nombre}»`);
}

/**
 * Pide una pantalla en el propio PC y la guarda como lo último que se abrió. La Sesión de práctica y «Progreso» son de
 * un dominio: el que diga el escenario y, si no dice ninguno, el del mundo. En los escenarios de MATE-10, abrir cualquier pantalla
 * del dominio hace además que la aplicación pida los nombres y los iconos que falten (provisional: lo decide `mate-iconos-datos`).
 */
export function abrirPantalla(actual: Mundo, peticion: { nombre: string; dominio?: string }): void {
  const pantalla = peticion.nombre === 'Material' ? undefined : aPantalla(peticion.nombre);
  const dominio = dominioDe(actual, pantalla, peticion.dominio);
  if (pantalla !== undefined) {
    actual.pantallas.pantalla = actual.listo().abrirPantalla({ desde: 'propio_pc', pantalla, dominio });
    aceptado(actual.pantallas.pantalla);
  }
  pedirNombresAlAbrir(actual, peticion.dominio ?? actual.dominio);
}

/** El dominio de una pantalla que es de uno (`practica` y `progreso`): el que diga el escenario y, si no, el del mundo. */
export function dominioDe(actual: Mundo, pantalla: NombreDePantalla | undefined, dominio?: string): string | undefined {
  return pantalla === 'practica' || pantalla === 'progreso' ? (dominio ?? actual.dominio) : undefined;
}

/** Lanza la petición de nombres y de iconos sin esperarla: puede que la IA no conteste (MATE-10.8). */
function pedirNombresAlAbrir(actual: Mundo, dominio: string): void {
  if (!actual.nombresEIconos.enUso) {
    return;
  }
  const pedido = actual.listo().pedirNombresEIconos({ dominio });
  actual.nombresEIconos.pedido = pedido;
  pedido.catch(() => undefined);
}

/** El modelo de la última pantalla que se abrió, que tiene que ser Hoy. */
export function hoyAbierto(actual: Mundo): ModeloDeHoy {
  const modelo = aceptado(presente(actual.pantallas.pantalla, 'ninguna pantalla abierta'));
  if (modelo.pantalla !== 'hoy') {
    throw new Error(`La pantalla abierta es «${modelo.pantalla}», no la de «hoy»`);
  }
  return modelo;
}

/** El modelo de la última pantalla que se abrió, que tiene que ser «Progreso». */
export function progresoAbierto(actual: Mundo): ModeloDeProgreso {
  const modelo = aceptado(presente(actual.pantallas.pantalla, 'ninguna pantalla abierta'));
  if (modelo.pantalla !== 'progreso') {
    throw new Error(`La pantalla abierta es «${modelo.pantalla}», no la de «progreso»`);
  }
  return modelo;
}

/** Las causas con que el servidor rechaza lo que no atiende (PANT-1.2, PANT-1.3, PANT-1.5). */
export const CAUSA_OTRO_DISPOSITIVO = 'otro_dispositivo';
export const CAUSA_PRACTICA_EN_LA_APP = 'practica_en_la_app';

/** Lo que guarda el PC del progreso ahora: `progreso.json` y los intentos exportados (PANT-1.3, PANT-1.5). */
export function huellaDelPc(actual: Mundo): HuellaDelPc {
  return {
    progreso: progresoDelPc(actual),
    respuestas: aceptado(actual.listo().exportarCsv({ fichero: 'respuestas.csv' })),
  };
}

/** El `progreso.json` del PC tal como está ahora, o `undefined` si todavía no hay ninguno. */
export function progresoDelPc(actual: Mundo): string | undefined {
  const bytes = actual.externos.ficheros.leer('progreso.json');
  return bytes === undefined ? undefined : aTexto(bytes);
}
