import { defineParameterType } from '@cucumber/cucumber';
import { formaDeDescarga } from './descarga.ts';
import type { FormaDeDescarga } from './descarga.ts';

// Los tipos de parámetro de los pasos de la descarga (MATE-9).

function textosEntreComillas(texto: string): string[] {
  return [...texto.matchAll(/«([^»]*)»/g)].map((coincidencia) => coincidencia[1] ?? '');
}

// «para leer» o «para Anki» → la forma de descarga.
defineParameterType({
  name: 'forma_de_descarga',
  regexp: /para leer|para Anki/,
  transformer: (frase: string): FormaDeDescarga => formaDeDescarga(frase),
});

/** Las piezas del contenido que pueden citar su fuente en MATE-9.5, tal como las dice el escenario. */
export type PiezaQueCita = 'instruccion' | 'ejemplo' | 'item' | 'tarea';

// Un solo parámetro con la frase entera, para que el paso no pase de tres (max-params).
defineParameterType({
  name: 'pieza_que_cita',
  regexp: /la instrucción de O1|el ejemplo resuelto E1|el ítem I1|la tarea T1/,
  transformer: (frase: string): PiezaQueCita => {
    const piezas: Readonly<Record<string, PiezaQueCita>> = {
      'la instrucción de O1': 'instruccion',
      'el ejemplo resuelto E1': 'ejemplo',
      'el ítem I1': 'item',
      'la tarea T1': 'tarea',
    };
    return piezas[frase] ?? 'item';
  },
});

/** Las opciones de un ítem y la correcta, como las dice el escenario: «a», «b» y «c» y la correcta «b». */
export interface OpcionesYCorrecta {
  readonly opciones: readonly string[];
  readonly correcta: string;
}

const SEPARADOR_CORRECTA = ' y la correcta ';

defineParameterType({
  name: 'opciones_y_correcta',
  regexp: /«[^»]*»(?:(?:, | y )«[^»]*»)* y la correcta «[^»]*»/,
  transformer: (frase: string): OpcionesYCorrecta => {
    const [opciones = '', correcta = ''] = frase.split(SEPARADOR_CORRECTA);
    return { opciones: textosEntreComillas(opciones), correcta: textosEntreComillas(correcta)[0] ?? '' };
  },
});

/** Lo que dice el escenario de una tarjeta: su delante, su detrás y su etiqueta (MATE-9.7). */
export interface DatosDeTarjeta {
  readonly enunciado: string;
  /** `undefined` si el escenario dice «sin opciones». */
  readonly opciones: readonly string[] | undefined;
  readonly respuesta: string;
  readonly dominio: string;
  readonly objetivo: string;
}

const SEPARADOR_DETRAS = ', detrás, entre otras cosas, ';
const SEPARADOR_ETIQUETA = ' y una etiqueta que dice el dominio ';
const SEPARADOR_OPCIONES = ' y las opciones ';

/** El primer texto entre comillas, o vacío. */
function primerTexto(frase: string | undefined): string {
  return textosEntreComillas(frase ?? '')[0] ?? '';
}

defineParameterType({
  name: 'datos_de_tarjeta',
  regexp:
    /«[^»]*»(?: y las opciones «[^»]*»(?:(?:, | y )«[^»]*»)*|, sin opciones), detrás, entre otras cosas, «[^»]*» y una etiqueta que dice el dominio «[^»]*» y el objetivo «[^»]*»/,
  transformer: (frase: string): DatosDeTarjeta => {
    const [delante, detras] = frase.split(SEPARADOR_DETRAS);
    const [respuesta, etiqueta] = (detras ?? '').split(SEPARADOR_ETIQUETA);
    const [enunciado, opciones] = (delante ?? '').split(SEPARADOR_OPCIONES);
    const [dominio = '', objetivo = ''] = textosEntreComillas(etiqueta ?? '');
    return {
      enunciado: primerTexto(enunciado),
      opciones: opciones === undefined ? undefined : textosEntreComillas(opciones),
      respuesta: primerTexto(respuesta),
      dominio,
      objetivo,
    };
  },
});
