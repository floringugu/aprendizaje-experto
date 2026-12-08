// Ayudantes compartidos de los tests de `redaccion` (redaccion, redaccion-ids, redaccion-colocacion,
// redaccion-reservados, redaccion-casos y redaccion-documento). No es un fichero de tests: vitest solo recoge
// los *.test.ts, así que aquí no se ejecuta nada.
import type {
  EjemploResueltoContenido,
  Fuente,
  ItemContenido,
  ObjetivoContenido,
} from '../../../../src/aplicacion/comun/contenido.ts';
import type { CatalogoDeIconos, ReglasDeNombre } from '../../../../src/dominio/mate/nombre-e-icono.ts';
import { guardarDocumento } from '../../../../src/aplicacion/mate/material-guardado.ts';
import type { EjemploDeObjetivoAprobado } from '../../../../src/aplicacion/mate/mesa.ts';
import type { Ficheros, ParametrosJson } from '../../../../src/aplicacion/comun/puertos.ts';
import type { EntregaIncorporada } from '../../../../src/aplicacion/mate/redaccion.ts';
import { ejemplo, item, objetivo, reservado } from '../comun/revision-fabricas.ts';

export const DOMINIO = 'ficticio';
export const DOCUMENTO = 'apuntes.pdf';
/** Los bytes de «apuntes.pdf»: no hace falta que sean un PDF de verdad, nadie los lee en estos tests. */
export const BYTES_DEL_PDF = new Uint8Array([1, 2, 3, 4]);
export const RUTA_DEL_APROBADO = `contenido/${DOMINIO}.json`;
export const RUTA_DEL_BORRADOR = `contenido/borradores/${DOMINIO}.json`;
/** Una página web que se añade como documento: la comparten los tests de `redactarBorrador` y de `lecturaDelDocumento`. */
export const URL_TEMA3 = 'https://ejemplo.org/tema3';

/** Da de alta un PDF en el material del dominio, como lo deja `anadirMaterial`. */
export function conPdfEnElMaterial(ficheros: Ficheros, nombre = DOCUMENTO, bytes = BYTES_DEL_PDF): void {
  guardarDocumento(ficheros, DOMINIO, { nombre, bytes, paginas: [`texto de ${nombre}`] });
}

/** Los mismos `ficheros`, apuntando las rutas que se leen y las que se escriben a través de ellos. */
export function ficherosQueApuntan(base: Ficheros) {
  const lecturas: string[] = [];
  const escrituras: string[] = [];
  const ficheros: Ficheros = {
    leer: (ruta) => {
      lecturas.push(ruta);
      return base.leer(ruta);
    },
    escribir: (ruta, bytes) => {
      escrituras.push(ruta);
      base.escribir(ruta, bytes);
    },
  };
  return { ficheros, lecturas, escrituras };
}

/** Las `falta` de lo que se ha apartado, en el orden en que `incorporarEntrega` las da. */
export const faltas = ({ apartadas }: EntregaIncorporada): string[] => apartadas.map(({ falta }) => falta);

/** La misma pieza con otro id: lo que se espera de una pieza a la que `incorporarEntrega` cambia el id. */
export function conId<Pieza extends { readonly id: string }>(pieza: Pieza, id: string): Pieza {
  return { ...pieza, id };
}

/** Un ejemplo que va aparte: lleva el `objetivo` del que cuelga. */
export function ejemploAparte(id: string, objetivoDelEjemplo: string): EjemploDeObjetivoAprobado {
  return { ...ejemplo(id), objetivo: objetivoDelEjemplo };
}

/** Una entrega de la IA con esas listas: el JSON tal como lo da, con un `dominio` que no se lee. */
export const entregaCon = (listas: Record<string, unknown>): Record<string, unknown> => ({
  dominio: 'ficticio',
  ...listas,
});

/** Un ítem como lo entrega la IA al pedir reservados: de ese objetivo (por defecto O1) y con `reservado: true`. */
export const itemReservado = (id: string, objetivoDelItem = 'O1'): ItemContenido =>
  reservado(item(id, undefined, objetivoDelItem));

/** Un icono de prueba: el tema da igual, nadie lo lee en estos tests. */
const iconoDePrueba = (id: string) => ({ id, tema: `tema de ${id}` });

/**
 * Un catálogo pequeño: un ámbito con 12 iconos («i1» a «i12», para ver los 11 sugeridos de «i1»), otro con dos y el
 * de respaldo, el último.
 */
export const CATALOGO_DE_PRUEBA: CatalogoDeIconos = [
  { ambito: 'Ámbito A', iconos: Array.from({ length: 12 }, (_, n) => iconoDePrueba(`i${String(n + 1)}`)) },
  { ambito: 'Ámbito B', iconos: ['b1', 'b2'].map(iconoDePrueba) },
  { ambito: 'Tema general', iconos: [iconoDePrueba('tema-general')] },
];

/** Las reglas que `incorporarEntrega` recibe en estos tests: máximo 30, como `longitud_maxima_nombre_objetivo`. */
export const REGLAS_DE_NOMBRE: ReglasDeNombre = { maximo: 30, catalogo: CATALOGO_DE_PRUEBA };

/** Los parámetros de los que salen esas reglas, como los lee `leerParametros`, para los casos de uso. */
export const PARAMETROS_DE_NOMBRE: ParametrosJson = {
  longitud_maxima_nombre_objetivo: { valor: REGLAS_DE_NOMBRE.maximo },
  catalogo_iconos_objetivo: { valor: CATALOGO_DE_PRUEBA },
  // Redactar un documento comprueba el trozo contra el máximo de páginas por borrador (MATE-2.21).
  maximo_paginas_por_borrador: { valor: 20 },
};

/** El icono que llevan los objetivos de prueba. */
export const ICONO_DE_PRUEBA = 'i1';

/** Los 11 sugeridos de «i1»: los demás de su ámbito, en su orden. Un objetivo que ya los lleva no cambia al incorporarse. */
export const SUGERIDOS_DE_PRUEBA: readonly string[] = Array.from({ length: 11 }, (_, n) => `i${String(n + 2)}`);

/**
 * Un objetivo como lo entrega la IA y como queda en el borrador: con nombre, icono y los 11 sugeridos ya completos,
 * de modo que `incorporarEntrega` lo deja igual (MATE-10).
 */
export function objetivoEntregado(
  id: string,
  ejemplos: EjemploResueltoContenido[] = [],
  fuente?: Fuente,
): ObjetivoContenido {
  return {
    ...objetivo(id, ejemplos, fuente),
    nombre: `Nombre de ${id}`,
    icono: ICONO_DE_PRUEBA,
    iconos_sugeridos: SUGERIDOS_DE_PRUEBA,
  };
}
