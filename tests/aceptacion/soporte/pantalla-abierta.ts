import type {
  ModeloDeHoy,
  ModeloDePantalla,
  ModeloDeProgreso,
  NombreDePantalla,
} from '../../../src/aplicacion/pant/pantallas.ts';
import { presente } from './comprobar.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';

// Lo que comparten los pasos de PANT que abren una pantalla con el móvil emparejado: la clave del QR, el móvil y la pantalla.

/** La clave de un solo uso que lleva el texto del QR (`<dirección>/entrar?clave=<clave>`). */
export function claveDelQr(texto: string): string {
  return presente(new URL(texto).searchParams.get('clave') ?? undefined, 'la clave en el QR');
}

/** El móvil emparejado: si todavía no lo estaba, entra con la clave de un QR nuevo. */
export function movilEmparejado(actual: Mundo): string {
  if (actual.pantallas.movil === undefined) {
    const app = actual.listo();
    const qr = app.abrirEmparejamiento().texto;
    actual.pantallas.movil = aceptado(app.emparejar({ clave: claveDelQr(qr) })).dispositivo;
  }
  return actual.pantallas.movil;
}

/** El modelo de una pantalla que pide el móvil emparejado; `dominio` es el de la que es de uno (`practica`). */
export function modeloDePantalla(actual: Mundo, pantalla: NombrePantallaConDominio): ModeloDePantalla {
  const dispositivo = movilEmparejado(actual);
  return aceptado(actual.listo().abrirPantalla({ dispositivo, pantalla: pantalla.nombre, dominio: pantalla.dominio }));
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
 * Pide una pantalla con el móvil emparejado y la guarda como lo último que se abrió. La Sesión de práctica y «Progreso» son de
 * un dominio: el que diga el escenario y, si no dice ninguno, el del mundo.
 */
export function abrirPantalla(actual: Mundo, peticion: { nombre: string; dominio?: string }): void {
  const pantalla = aPantalla(peticion.nombre);
  const dispositivo = movilEmparejado(actual);
  const dominio = pantalla === 'practica' || pantalla === 'progreso' ? (peticion.dominio ?? actual.dominio) : undefined;
  actual.pantallas.pantalla = actual.listo().abrirPantalla({ dispositivo, pantalla, dominio });
  aceptado(actual.pantallas.pantalla);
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
