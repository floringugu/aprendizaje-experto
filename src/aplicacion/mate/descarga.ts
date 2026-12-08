import type { CriterioRubrica, Fuente } from '../comun/contenido.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';

// Lo que la persona saca de la aplicación al descargar lo aprobado de un dominio (MATE-9): un documento para
// leer o imprimir y las tarjetas de Anki. Son modelos y no el HTML ni el fichero: la página y el texto con
// tabuladores los escribe la interfaz (`mate-descarga`). Lo que dicen los escenarios de cómo se ve (el
// diagrama como imagen, que un tabulador o un salto de línea no parta una tarjeta) lo comprueban las pruebas
// de esa interfaz, no la aceptación (MATE-9.4, MATE-9.9).

/** De dónde sale una pieza, sin el fragmento citado: el documento y la página, el apartado o la diapositiva. */
export type FuenteCitada = Pick<Fuente, 'documento' | 'lugar'>;

/** Una pregunta del documento, sin su respuesta: esa va en el solucionario, con el mismo `numero`. */
export interface PreguntaParaLeer {
  /** Desde 1, en el orden del documento: los objetivos en su orden y, dentro de cada uno, sus preguntas. */
  readonly numero: number;
  readonly id: string;
  readonly enunciado: string;
  /** Las opciones de un ítem de opciones, sin señalar la correcta; los demás ítems no la llevan. */
  readonly opciones?: readonly string[];
  readonly fuente?: FuenteCitada;
}

interface EjemploParaLeer {
  readonly id: string;
  readonly pasos: readonly string[];
  /** El SVG del ejemplo, aparte de los pasos: la interfaz lo enseña como imagen. */
  readonly diagrama?: string;
  readonly fuente?: FuenteCitada;
}

/** Un objetivo aprobado: su instrucción, sus ejemplos resueltos y sus preguntas (sin los ítems reservados). */
export interface ObjetivoParaLeer {
  readonly id: string;
  /** El nombre y el icono con que se enseña el objetivo (PANT-14.1), de la respuesta única de MATE; el id no se enseña. */
  readonly nombre: string;
  readonly icono: string;
  readonly instruccion: string;
  /** El SVG de la instrucción, aparte del texto: la interfaz lo enseña como imagen. */
  readonly diagrama?: string;
  readonly fuente?: FuenteCitada;
  readonly ejemplos: readonly EjemploParaLeer[];
  readonly preguntas: readonly PreguntaParaLeer[];
}

/** Una tarea con su enunciado y sin su rúbrica, que va en el solucionario. */
interface TareaParaLeer {
  readonly id: string;
  readonly enunciado: string;
  readonly fuente?: FuenteCitada;
}

/** La respuesta de una pregunta, con su explicación, como la persona la ve al corregirse (RECU-2.1). */
interface RespuestaDelSolucionario {
  /** El `numero` de su pregunta. */
  readonly numero: number;
  /** El `id` de su pregunta. */
  readonly pregunta: string;
  /**
   * Todas las respuestas aceptadas, escritas como las escribe la persona: la correcta de un ítem de
   * opciones, las aceptadas de uno escrito, y el valor con coma decimal y su primera unidad en uno numérico.
   */
  readonly respuestas: readonly string[];
  readonly feedback: string;
}

interface RubricaDelSolucionario {
  /** El `id` de su tarea. */
  readonly tarea: string;
  readonly criterios: readonly CriterioRubrica[];
}

/**
 * Lo aprobado de un dominio para leerlo o imprimirlo. La página sigue el orden de los campos: los objetivos,
 * en el orden del contenido; las tareas, en una sección aparte porque no cuelgan de ningún objetivo; y el
 * solucionario, al final, con las respuestas y las rúbricas. Ni el borrador ni los ítems reservados entran.
 */
export interface DocumentoParaLeer {
  readonly dominio: string;
  readonly objetivos: readonly ObjetivoParaLeer[];
  readonly tareas: readonly TareaParaLeer[];
  readonly solucionario: {
    readonly respuestas: readonly RespuestaDelSolucionario[];
    readonly rubricas: readonly RubricaDelSolucionario[];
  };
}

/** Una tarjeta de Anki: una pregunta, con su respuesta detrás. Sin la fuente. */
export interface TarjetaDeAnki {
  /** El `id` del ítem. */
  readonly item: string;
  readonly delante: {
    readonly enunciado: string;
    /** Las opciones de un ítem de opciones, sin señalar la correcta. */
    readonly opciones?: readonly string[];
  };
  readonly detras: {
    /** Todas las respuestas aceptadas, escritas como en `RespuestaDelSolucionario`. */
    readonly respuestas: readonly string[];
    readonly feedback: string;
  };
  /** Una sola etiqueta con el dominio y el objetivo, sin espacios (Anki separa las etiquetas con ellos). */
  readonly etiqueta: string;
}

/** Las tarjetas de Anki de un dominio, una por pregunta aprobada que no sea reservada, en el orden del contenido. */
export interface TarjetasParaAnki {
  readonly dominio: string;
  readonly tarjetas: readonly TarjetaDeAnki[];
}

export interface CasosDeDescarga {
  /**
   * El documento para leer de lo aprobado del dominio. Lo aprobado es `contenido/<dominio>.json`: el borrador
   * no entra (MATE-6), ni los ítems reservados (MAST-8); los ítems del diagnóstico sí (MATE-9.12). Rechaza con
   * `causa` `diagnostico_pendiente` y el motivo «Se puede descargar después del diagnóstico» si la persona no
   * ha terminado el diagnóstico del dominio, también si no lo ha empezado (@MATE-9.13), y con `campo` `dominio`
   * si el dominio no pasa `dominioValido`.
   */
  descargarParaLeer(peticion: PeticionDominio): Resultado<DocumentoParaLeer>;
  /** Las tarjetas de Anki del dominio. Lo aprobado, lo reservado y los rechazos son como en `descargarParaLeer`. */
  descargarParaAnki(peticion: PeticionDominio): Resultado<TarjetasParaAnki>;
}
