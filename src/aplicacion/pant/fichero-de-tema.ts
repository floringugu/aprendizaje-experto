import { BLOQUES } from '../../dominio/pant/temas-de-fabrica.ts';
import { leerBorrador, motivoDeClaves } from './borrador-de-tema.ts';
import { esObjeto } from './es-objeto.ts';
import type { BorradorDeTema } from './temas.ts';

// El fichero de un tema personal (`docs/areas/PANT.md`, «El fichero de un tema», PANT-7): un JSON con exactamente las claves
// `nombre`, `base`, `fondo`, `acento` y `bloques` (con `melocoton`, `menta`, `cielo` y `limon`); nada más. Los colores van en
// `#rrggbb` en minúsculas o mayúsculas, del modo claro. No hay CSS, ni código, ni nada que no sea un color dentro de un valor.

/** Lo que sale de leer un fichero de tema, antes de comprobar sus colores: el nombre que trae y el borrador, o por qué no vale. */
export type FicheroLeido =
  | { readonly ok: true; readonly nombre: string; readonly borrador: BorradorDeTema }
  | { readonly ok: false; readonly causa: 'fichero_demasiado_grande' | 'fichero_no_valido'; readonly motivo: string };

/** Las claves que lleva el fichero, y nada más. */
const CLAVES_DEL_FICHERO = ['nombre', 'base', 'fondo', 'acento', 'bloques'];

function rechazado(causa: 'fichero_demasiado_grande' | 'fichero_no_valido', motivo: string): FicheroLeido {
  return { ok: false, causa, motivo };
}

/** El texto de los bytes, o `undefined` si no son UTF-8 válido (`fatal` hace que `decode` lance en vez de poner «�»). */
function decodificarTexto(bytes: Uint8Array): string | undefined {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
    return undefined;
  }
}

/** Lo que dice el JSON del texto; el rechazo si no es JSON, no es un objeto o no lleva exactamente las claves del fichero. */
function leerTema(texto: string): FicheroLeido {
  let json: unknown;
  try {
    json = JSON.parse(texto);
  } catch (error) {
    // `JSON.parse` solo lanza `SyntaxError` con un texto que no es JSON.
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    return rechazado('fichero_no_valido', 'El fichero no es un JSON.');
  }
  if (!esObjeto(json)) {
    return rechazado('fichero_no_valido', 'El fichero tiene que ser un objeto JSON con el tema.');
  }
  const motivoDeClave = motivoDeClaves(json, CLAVES_DEL_FICHERO, 'del fichero');
  if (motivoDeClave !== undefined) {
    return rechazado('fichero_no_valido', motivoDeClave);
  }
  return leerNombreYBorrador(json);
}

/** El nombre (texto) y el borrador de un objeto que ya tiene las claves del fichero. */
function leerNombreYBorrador(campos: Readonly<Record<string, unknown>>): FicheroLeido {
  const { nombre } = campos;
  if (typeof nombre !== 'string') {
    return rechazado('fichero_no_valido', 'El nombre del tema tiene que ser un texto.');
  }
  const borrador = leerBorrador(campos);
  return borrador.ok ? { ok: true, nombre, borrador: borrador.valor } : rechazado('fichero_no_valido', borrador.motivo);
}

/** Los bytes del fichero de un tema: JSON con sangría de dos espacios y un salto de línea al final, en UTF-8. */
export function codificarFicheroDeTema(nombre: string, borrador: BorradorDeTema): Uint8Array {
  const contenido = {
    nombre,
    base: borrador.base,
    fondo: borrador.fondo,
    acento: borrador.acento,
    // Los bloques en el orden de `BLOQUES`, el mismo que lee la persona en el editor.
    bloques: Object.fromEntries(BLOQUES.map((bloque) => [bloque, borrador.bloques[bloque]])),
  };
  return new TextEncoder().encode(`${JSON.stringify(contenido, null, '  ')}\n`);
}

/**
 * Lee los bytes de un fichero de tema. Rechaza con `fichero_demasiado_grande` el que pasa de `tamanoMaximo` bytes (4096 pasa, 4097
 * no: PANT-7.9, PANT-7.10), y con `fichero_no_valido`, con un motivo que dice qué falla, el que no es UTF-8 ni JSON, no es un
 * objeto, tiene una clave de más o de menos (también dentro de `bloques`), un `nombre` que no es texto, una `base` que no es uno
 * de los cuatro temas de fábrica o un color que no es `#rrggbb` exacto (PANT-7.4). No mira el contraste: eso es de la comprobación.
 */
export function decodificarFicheroDeTema(bytes: Uint8Array, tamanoMaximo: number): FicheroLeido {
  if (bytes.length > tamanoMaximo) {
    return rechazado(
      'fichero_demasiado_grande',
      `El fichero pesa ${String(bytes.length)} bytes y el máximo es ${String(tamanoMaximo)}.`,
    );
  }
  const texto = decodificarTexto(bytes);
  if (texto === undefined) {
    return rechazado('fichero_no_valido', 'El fichero no es un texto UTF-8.');
  }
  return leerTema(texto);
}
