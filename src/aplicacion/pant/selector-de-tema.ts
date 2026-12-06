import { calcularColores } from '../../dominio/pant/calculo-de-tema.ts';
import { coloresDeFabrica, esTemaBase, TEMAS_BASE } from '../../dominio/pant/temas-de-fabrica.ts';
import type { Ficheros } from '../comun/puertos.ts';
import { leerTemasGuardados, type TemaPersonalGuardado, type TemasGuardados } from './temas-guardados.ts';
import type { NombreDeTemaBase, OpcionDeTema, SelectorDeTema, TemaVisible } from './temas.ts';

// Los temas tal como los ven las pantallas (PANT-4): de lo que guarda `preferencias.json` salen el tema elegido de cada pantalla
// y el selector de Ajustes.

/** Un tema de fábrica: su base es él mismo y sus colores son los de fábrica (PANT-4.3). */
function temaDeFabrica(nombre: NombreDeTemaBase): TemaVisible {
  return { nombre, base: nombre, personal: false, colores: coloresDeFabrica(nombre) };
}

/** Un tema personal con sus colores calculados: lo guardado es lo que decidió la persona, no los colores (PANT-5). */
export function temaPersonalVisible(guardado: TemaPersonalGuardado): TemaVisible {
  return {
    nombre: guardado.nombre,
    base: guardado.borrador.base,
    personal: true,
    colores: calcularColores(guardado.borrador),
  };
}

/** El tema con ese nombre, de fábrica o personal, o `undefined` si no hay ninguno. */
export function temaVisibleDe(temas: TemasGuardados, nombre: string): TemaVisible | undefined {
  if (esTemaBase(nombre)) {
    return temaDeFabrica(nombre);
  }
  const personal = temas.personales.find((guardado) => guardado.nombre === nombre);
  return personal === undefined ? undefined : temaPersonalVisible(personal);
}

/** Lo que se puede hacer con un tema en Ajustes: solo los personales se borran y se renombran (PANT-8.5). */
function opcionDe(tema: TemaVisible): OpcionDeTema {
  return { ...tema, puedeBorrarse: tema.personal, puedeRenombrarse: tema.personal };
}

/** El selector de Ajustes: los de fábrica, en su orden, y detrás los personales en el orden en que se guardaron. */
export function selectorDeTema(temas: TemasGuardados): SelectorDeTema {
  const opciones = [...TEMAS_BASE.map(temaDeFabrica), ...temas.personales.map(temaPersonalVisible)].map(opcionDe);
  return { opciones, elegido: temas.elegido };
}

/** El tema elegido, con el que se pinta cada pantalla; Base si no hay ninguno (`leerTemasGuardados` ya lo garantiza). */
export function temaElegido(temas: TemasGuardados): TemaVisible {
  return temaVisibleDe(temas, temas.elegido) ?? temaDeFabrica('Base');
}

/** El tema elegido que dicen los ficheros, leído en cada llamada. */
export function leerTemaElegido(ficheros: Ficheros): TemaVisible {
  return temaElegido(leerTemasGuardados(ficheros));
}
