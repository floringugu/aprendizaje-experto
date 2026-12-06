import assert from 'node:assert/strict';
import type { BorradorDeTema, FicheroDeTema, LecturaDeFichero } from '../../../src/aplicacion/pant/temas.ts';
import { ajustes, personales } from './acciones-de-temas.ts';
import type { FicheroDePersona } from './escenario-temas.ts';
import { presente } from './comprobar.ts';
import { mundo } from './mundo.ts';

// Los ficheros de tema de PANT-7. El formato lo fija `docs/areas/PANT.md`, «El fichero de un tema»: un JSON con exactamente el
// nombre, el tema base, el fondo, el acento y los bloques. Los pasos los escriben a mano, sin pasar por la aplicación, para que
// lo que lee `leerFicheroDeTema` sea lo que decide el feature y no lo que exporta `exportarTemaPersonal`.

type ObjetoDeFichero = Record<string, unknown>;

/** Lo que lleva el fichero de un tema: lo que decidió la persona, con su nombre. El nombre es `unknown` para probar los que no son texto. */
export function objetoDeFichero(nombre: unknown, borrador: BorradorDeTema): ObjetoDeFichero {
  return { nombre, base: borrador.base, fondo: borrador.fondo, acento: borrador.acento, bloques: borrador.bloques };
}

const CODIFICADOR = new TextEncoder();

/** Los bytes de un texto, rellenados con espacios en blanco al final hasta `tamano` si se pide. */
export function aBytes(contenido: string, tamano?: number): Uint8Array {
  const bytes = CODIFICADOR.encode(contenido);
  if (tamano === undefined) {
    return bytes;
  }
  assert.ok(bytes.length <= tamano, `El fichero ya pasa de ${String(tamano)} bytes`);
  return CODIFICADOR.encode(contenido + ' '.repeat(tamano - bytes.length));
}

/** Un fichero de tema válido con ese nombre y ese borrador, y los bytes que lleva. */
export function ficheroDeTema(nombre: unknown, borrador: BorradorDeTema, tamano?: number): FicheroDePersona {
  return { bytes: aBytes(JSON.stringify(objetoDeFichero(nombre, borrador)), tamano), borrador };
}

function sinLaClave(objeto: ObjetoDeFichero, clave: string): ObjetoDeFichero {
  return Object.fromEntries(Object.entries(objeto).filter(([propia]) => propia !== clave));
}

/** Cómo se estropea un fichero válido en cada fila de PANT-7.4 (menos la primera, que ni es JSON). */
const ESTROPICIOS: Readonly<Record<string, (valido: ObjetoDeFichero) => ObjetoDeFichero>> = {
  'con una regla de CSS': (valido) => ({ ...valido, css: ':root { --papel: #ffffff; }' }),
  'con un fragmento de código': (valido) => ({ ...valido, codigo: "alert('hola');" }),
  'con un valor que no es un color': (valido) => ({ ...valido, acento: 'rojo' }),
  'sin el nombre': (valido) => sinLaClave(valido, 'nombre'),
  'con un nombre que no es un texto': (valido) => ({ ...valido, nombre: 42 }),
  'con un color del acierto o del fallo': (valido) => ({ ...valido, acierto: '#2e7d32' }),
  'sin el fondo': (valido) => sinLaClave(valido, 'fondo'),
  'de un tema base que no existe': (valido) => ({ ...valido, base: 'Cielo' }),
};

/** Los bytes de un fichero que no es solo un tema de colores, tal como lo describe una fila de PANT-7.4. */
export function ficheroNoValido(descripcion: string, valido: ObjetoDeFichero): Uint8Array {
  if (descripcion === 'que no es un fichero de tema') {
    return aBytes('Esto no es un tema: es una nota cualquiera.');
  }
  const estropeo = presente(ESTROPICIOS[descripcion], `ninguna manera de estropear un fichero «${descripcion}»`);
  return aBytes(JSON.stringify(estropeo(valido)));
}

/** El fichero que tiene la persona; si no tiene ninguno, falla el paso. */
export function ficheroDePersona(): FicheroDePersona {
  return presente(mundo().temas.fichero, 'un fichero de tema que importar');
}

/** El nombre que lleva dentro el fichero de la persona. */
export function nombreDelFichero(): string {
  const nombre = (JSON.parse(new TextDecoder().decode(ficheroDePersona().bytes)) as ObjetoDeFichero)['nombre'];
  assert.equal(typeof nombre, 'string');
  return nombre as string;
}

/** Lo que lleva un fichero que exportó la aplicación, ya leído como JSON. */
export function contenidoDe(fichero: FicheroDeTema): ObjetoDeFichero {
  return JSON.parse(new TextDecoder().decode(fichero.bytes)) as ObjetoDeFichero;
}

/** Importa el fichero de la persona: anota cuántos temas había y cómo estaba Ajustes, y recuerda lo que respondió la aplicación. */
export function importar(): LecturaDeFichero {
  const temas = mundo().temas;
  const fichero = ficheroDePersona();
  temas.personalesAntes = personales().length;
  temas.ajustesAntes = JSON.stringify(ajustes());
  const lectura = mundo().listo().leerFicheroDeTema({ bytes: fichero.bytes });
  temas.lectura = lectura;
  temas.ultimo = lectura.ok ? { ok: true } : { ok: false, causa: lectura.causa };
  return lectura;
}

/** La última lectura de un fichero, si la aplicación lo aceptó; si no, falla el paso. */
export function lecturaAceptada(): Extract<LecturaDeFichero, { ok: true }> {
  const lectura = presente(mundo().temas.lectura, 'ninguna lectura de un fichero');
  assert.ok(lectura.ok, `La aplicación no leyó el fichero: ${lectura.ok ? '' : lectura.motivo}`);
  return lectura;
}
