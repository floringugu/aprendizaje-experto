import type {
  ContenidoValidado,
  EjemploResueltoContenido,
  Fuente,
  ItemValidado,
  TareaContenido,
} from '../comun/contenido.ts';
import { esAbierto } from '../comun/contenido.ts';
import type { Dependencias } from '../comun/dependencias.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { enDominio } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import { rechazarPorCausa, aceptar, type Resultado } from '../comun/resultado.ts';
import { diagnosticoPendiente } from '../diag/regla-del-diagnostico.ts';
import { respuestaMostrada } from '../../dominio/recu/correccion.ts';
import { sinReservados } from '../../dominio/mast/transferencia.ts';
import { objetivosConNombre, type ObjetivoConNombre } from './nombres-del-contenido.ts';
import type {
  DocumentoParaLeer,
  FuenteCitada,
  ObjetivoParaLeer,
  PreguntaParaLeer,
  TarjetaDeAnki,
  TarjetasParaAnki,
} from './descarga.ts';

// La lógica de la descarga de lo aprobado de un dominio (MATE-9): el documento para leer y las tarjetas de
// Anki. Lo aprobado es `contenido/<dominio>.json` (`enDominio` lo lee), así que el borrador no entra.

/** Una pregunta con el número que lleva en el documento y con el que su respuesta sale en el solucionario. */
interface PreguntaNumerada {
  readonly numero: number;
  readonly item: ItemValidado;
}

// Con una propiedad opcional y `exactOptionalPropertyTypes`, no vale ponerla con valor `undefined`: se omite.
// Estas tres ayudas devuelven `{}` o la propiedad sola, para unirlas con `...`.

/** Solo el documento y el lugar: el fragmento citado no se descarga (MATE-9.5). Es un objeto nuevo, no el del contenido. */
const conFuente = (fuente: Fuente | undefined): { fuente?: FuenteCitada } =>
  fuente === undefined ? {} : { fuente: { documento: fuente.documento, lugar: fuente.lugar } };

const conDiagrama = (diagrama: string | undefined): { diagrama?: string } =>
  diagrama === undefined ? {} : { diagrama };

/**
 * Las opciones de un ítem de opciones, sin decir cuál es la correcta (MATE-9.3). Un ítem numérico no las lleva
 * aunque el contenido las traiga: una respuesta con `valor` es numérica (mira primero `valor`).
 */
function conOpciones(item: ItemValidado): { opciones?: readonly string[] } {
  const { respuesta } = item;
  if ('valor' in respuesta || !('opciones' in respuesta)) {
    return {};
  }
  return { opciones: respuesta.opciones };
}

/**
 * Las respuestas de un ítem como las ve la persona al corregirse (RECU-2.1): la correcta de las opciones, todas
 * las aceptadas de uno escrito, el valor con coma decimal y su primera unidad en uno numérico, y la respuesta de
 * referencia en una pregunta abierta. Lo comparten el documento para leer y las tarjetas de Anki.
 */
function respuestasDe(item: ItemValidado): readonly string[] {
  if (esAbierto(item)) {
    return [item.respuesta.referencia];
  }
  const { respuesta } = item;
  if ('valor' in respuesta) {
    return [respuestaMostrada(respuesta)];
  }
  return 'opciones' in respuesta ? [respuesta.correcta] : respuesta.aceptadas;
}

/** Descarga solo después del diagnóstico, y también si la persona no ha empezado el dominio (MATE-9.13). */
function rechazoPorDiagnostico(situacion: Situacion): Resultado<never> | undefined {
  return diagnosticoPendiente(situacion.estado)
    ? rechazarPorCausa('diagnostico_pendiente', 'Se puede descargar después del diagnóstico')
    : undefined;
}

/**
 * Ejecuta `construir` con lo aprobado del dominio una vez comprobado que se puede descargar. Los rechazos, por
 * este orden: el dominio (y su contenido), que lo hace `enDominio`, y después el diagnóstico pendiente.
 */
function descargando<T>(
  entorno: Entorno,
  peticion: PeticionDominio,
  construir: (contenido: ContenidoValidado, dependencias: Dependencias) => T,
): Resultado<T> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    return rechazoPorDiagnostico(situacion) ?? aceptar(construir(situacion.contenido, entorno.dependencias));
  });
}

// --- Para leer ---------------------------------------------------------------------------------------

/**
 * Las preguntas del documento con su número, desde 1: los objetivos en su orden y, dentro de cada uno, sus
 * ítems en el orden del contenido. Los reservados no entran; los del diagnóstico, sí (MATE-9.12).
 */
function preguntasNumeradas(contenido: ContenidoValidado): readonly PreguntaNumerada[] {
  const practicables = sinReservados(contenido.items);
  return (
    contenido.objetivos
      // No `itemsDelObjetivo`: devuelve `ItemContenido` y aquí hace falta conservar el `ItemValidado`.
      .flatMap((objetivo) => practicables.filter((item) => item.objetivo === objetivo.id))
      .map((item, indice) => ({ numero: indice + 1, item }))
  );
}

/** La pregunta sin su respuesta, ni la correcta ni el feedback: eso va en el solucionario (MATE-9.3). */
function preguntaParaLeer({ numero, item }: PreguntaNumerada): PreguntaParaLeer {
  return { numero, id: item.id, enunciado: item.enunciado, ...conOpciones(item), ...conFuente(item.fuente) };
}

function ejemploParaLeer(ejemplo: EjemploResueltoContenido): ObjetivoParaLeer['ejemplos'][number] {
  return { id: ejemplo.id, pasos: ejemplo.pasos, ...conDiagrama(ejemplo.diagrama), ...conFuente(ejemplo.fuente) };
}

function objetivoParaLeer(objetivo: ObjetivoConNombre, numeradas: readonly PreguntaNumerada[]): ObjetivoParaLeer {
  return {
    id: objetivo.id,
    nombre: objetivo.nombre,
    icono: objetivo.icono,
    instruccion: objetivo.instruccion,
    ...conDiagrama(objetivo.diagrama),
    ...conFuente(objetivo.fuente),
    ejemplos: objetivo.ejemplos_resueltos.map(ejemploParaLeer),
    preguntas: numeradas.filter(({ item }) => item.objetivo === objetivo.id).map(preguntaParaLeer),
  };
}

/** Una tarea sin su rúbrica: esa va al final, en el solucionario (MATE-9.3). */
function tareaParaLeer(tarea: TareaContenido): DocumentoParaLeer['tareas'][number] {
  return { id: tarea.id, enunciado: tarea.enunciado, ...conFuente(tarea.fuente) };
}

function solucionarioDe(
  contenido: ContenidoValidado,
  numeradas: readonly PreguntaNumerada[],
): DocumentoParaLeer['solucionario'] {
  return {
    respuestas: numeradas.map(({ numero, item }) => ({
      numero,
      pregunta: item.id,
      respuestas: respuestasDe(item),
      feedback: item.feedback,
    })),
    rubricas: contenido.tareas.map((tarea) => ({ tarea: tarea.id, criterios: tarea.rubrica })),
  };
}

/** El documento entero. El orden de sus claves es el de la página: dominio, objetivos, tareas y solucionario. */
function documentoDe(contenido: ContenidoValidado, dependencias: Dependencias): DocumentoParaLeer {
  const numeradas = preguntasNumeradas(contenido);
  const objetivos = objetivosConNombre(dependencias, contenido.dominio, contenido.objetivos);
  return {
    dominio: contenido.dominio,
    objetivos: objetivos.map((objetivo) => objetivoParaLeer(objetivo, numeradas)),
    tareas: contenido.tareas.map(tareaParaLeer),
    solucionario: solucionarioDe(contenido, numeradas),
  };
}

// --- Para Anki ---------------------------------------------------------------------------------------

/**
 * Una sola etiqueta con el dominio y el objetivo. Anki separa las etiquetas con espacios, así que cualquier
 * espacio en blanco pasa a `_`; `::` es su forma de poner una etiqueta dentro de otra (MATE-9.7).
 */
const etiquetaDe = (dominio: string, objetivo: string): string => `${dominio}::${objetivo}`.replace(/\s/g, '_');

function tarjetaDe(item: ItemValidado, dominio: string): TarjetaDeAnki {
  return {
    item: item.id,
    delante: { enunciado: item.enunciado, ...conOpciones(item) },
    detras: { respuestas: respuestasDe(item), feedback: item.feedback },
    etiqueta: etiquetaDe(dominio, item.objetivo),
  };
}

/** Una tarjeta por ítem no reservado, en el orden del contenido y no por objetivo. Sin ejemplos ni tareas. */
function tarjetasDe(contenido: ContenidoValidado): TarjetasParaAnki {
  return {
    dominio: contenido.dominio,
    tarjetas: sinReservados(contenido.items).map((item) => tarjetaDe(item, contenido.dominio)),
  };
}

export const descargarParaLeer = (entorno: Entorno, peticion: PeticionDominio): Resultado<DocumentoParaLeer> =>
  descargando(entorno, peticion, documentoDe);

export const descargarParaAnki = (entorno: Entorno, peticion: PeticionDominio): Resultado<TarjetasParaAnki> =>
  descargando(entorno, peticion, tarjetasDe);
