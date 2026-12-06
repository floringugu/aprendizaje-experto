import type { ModeloDePantalla, NombreDePantalla } from '../../../src/aplicacion/pant/pantallas.ts';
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
