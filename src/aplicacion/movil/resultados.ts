import type { Apartada } from '../mate/redaccion.ts';
import type { Revision } from '../mate/revision.ts';
import type { CorreccionDeAbierta } from '../recu/preguntas-abiertas.ts';
import type { ObjetivoConItems } from './movil.ts';

// Lo que el servicio del PC deja en `PeticionDeLaNube.resultado` y la app del móvil lee de vuelta (MOVI-2, MOVI-9, MOVI-10). Son
// los tipos de cada resultado: el servicio los escribe y la app los lee sin volver a inventar los nombres de los campos.
// El estado de la petición dice si salió bien (`hecha`) o no (`error`); un `error` lleva siempre `ResultadoConRechazo`.

/**
 * Por qué no se pudo hacer una petición: `motivo` es uno de los códigos de `rutas.ts` (`ia_no_pudo`, `tipo_desconocido`,
 * `sin_texto`, `pieza_no_encontrada`) o, si es un rechazo de los casos de MATE, su `causa` o su `campo` (`hasta`, `desde`…); `texto`
 * es la frase que ve la persona, la misma que la web. Todo resultado de una petición de redactar lleva además
 * `documentoEnElPc`, también el de un error (MOVI-9.9).
 */
export interface ResultadoConRechazo {
  readonly motivo: string;
  readonly texto: string;
  readonly documentoEnElPc?: boolean;
}

/** El resultado de corregir: la corrección de RECU-7.9, no el intento; el móvil aplica RECU-7.5 y RECU-7.6 con la confianza que declaró. */
export interface ResultadoDeCorregirEnLaNube {
  readonly correccion: CorreccionDeAbierta;
}

/** Lo que enseña la pantalla de una pieza del borrador: la ficha de `FichaEnElMovil` sin las acciones, que pone la app. */
export interface FichaDelBorrador {
  readonly id: string;
  readonly enunciado: string;
  readonly feedback: string;
}

/** Una página citada por el borrador, con su texto entero, para «Ver fuente» en el móvil sin el PC (MOVI-10.4). */
export interface PaginaCitada {
  readonly documento: string;
  readonly lugar: string;
  readonly texto: string;
}

/** El estado de la revisión del borrador de un dominio, que vuelve con redactar y con cada decisión de revisar. */
export interface EstadoDeLaRevisionEnLaNube {
  /** La revisión de MATE (MATE-4.1 a 4.3): sin filtro, con las marcas y los avisos de reservados otra vez calculados. */
  readonly revision: Revision;
  /** Una ficha por cada ítem pendiente del borrador. */
  readonly fichas: readonly FichaDelBorrador[];
  /** Si el PC puede deshacer lo último que se decidió sobre el dominio (MATE-4.9); tras redactar, no. */
  readonly ofreceDeshacer: boolean;
}

/** El resultado de redactar (MOVI-9): el borrador pendiente del dominio, tras añadir el documento y redactar. */
export interface ResultadoDeRedactarEnLaNube extends EstadoDeLaRevisionEnLaNube {
  readonly documento: string;
  /** Verdadero si el PC ya tenía el documento o lo añadió con esta petición (MOVI-9.6, MOVI-9.9). */
  readonly documentoEnElPc: true;
  readonly paginasSinTexto: readonly number[];
  readonly apartadas: readonly Apartada[];
  /** Los objetivos del borrador pendiente con los ids de sus ítems, como `BorradorEnElMovil`. */
  readonly borrador: readonly ObjetivoConItems[];
  /** Cada página citada por una pieza del borrador, una sola vez. */
  readonly paginas: readonly PaginaCitada[];
}

/** El resultado de revisar (MOVI-10): cómo quedó el borrador tras aplicar la decisión. */
export interface ResultadoDeRevisarEnLaNube extends EstadoDeLaRevisionEnLaNube {
  readonly decision: string;
  readonly pieza: string;
}
