import assert from 'node:assert/strict';
import type { ItemContenido } from '../../../src/aplicacion/comun/contenido.ts';
import type { ContextoRespuesta, PapelPrevioALaInstruccion, Sesion } from '../../../src/aplicacion/comun/sesiones.ts';
import { responder } from './acciones.ts';
import { presente } from './comprobar.ts';
import { ejemploPorDefecto, respuestaPara } from './contenido.ts';
import { filasDelDominio } from './csv.ts';
import { aceptado } from './mundo.ts';
import type { Mundo } from './mundo.ts';
import { iniciarSesionDePractica, itemsDe } from './sesion.ts';

// Soporte de los pasos de la instrucción, la exploración, la autoexplicación y las prepreguntas (AYUD-4 a 8).

const PROBLEMAS_POR_DEFECTO = 3;
const TEXTO_DE_LA_AUTOEXPLICACION = 'Porque hace falta cumplir lo que dice la instrucción.';
const OPCIONES = { opciones: ['a', 'b', 'c'], correcta: 'a' } as const;

/** El contexto con el que se responde cada ítem previo a la instrucción. */
export const CONTEXTO_PREVIO: Readonly<Record<PapelPrevioALaInstruccion, ContextoRespuesta>> = {
  exploracion: 'exploracion',
  prepregunta: 'prepregunta',
};

// --- El objetivo que llega con MATE --------------------------------------------------------------

/**
 * Mete en el contenido el objetivo que el Antecedentes aprobó (si no está ya): el Antecedentes se encola antes
 * de «la persona está en la fase…», y `llegarAFase` dominaría un objetivo que ya estuviera en el contenido.
 */
export function asegurarObjetivo(actual: Mundo, objetivo: string): void {
  const nuevo = actual.ayuda.objetivoNuevo;
  const contenido = actual.contenido();
  if (nuevo?.id !== objetivo || contenido.objetivos.some((existente) => existente.id === objetivo)) {
    return;
  }
  contenido.objetivos = [
    ...contenido.objetivos,
    { id: objetivo, instruccion: nuevo.instruccion, ejemplos_resueltos: [ejemploPorDefecto(nuevo.ejemplo)] },
  ];
}

/** Deja el objetivo con al menos tres problemas; el objetivo nuevo entra antes en el contenido. */
export function darProblemas(actual: Mundo, objetivo: string): void {
  asegurarObjetivo(actual, objetivo);
  actual.contenido().asegurarProblemas(objetivo, PROBLEMAS_POR_DEFECTO);
}

/** Los ítems del objetivo pasan a ser exactamente `nuevos`; el resto del contenido no cambia. */
export function reemplazarItems(actual: Mundo, objetivo: string, nuevos: readonly Partial<ItemContenido>[]): void {
  asegurarObjetivo(actual, objetivo);
  const contenido = actual.contenido();
  contenido.items = contenido.items.filter((item) => item.objetivo !== objetivo);
  nuevos.forEach((datos, posicion) => {
    contenido.agregarItem({ id: `S${String(posicion + 1)}`, ...datos, objetivo });
  });
}

/** Añade al objetivo ítems de tipo «hecho» (o el tipo indicado) con opciones, con los ids dados. */
export function agregarConOpciones(actual: Mundo, objetivo: string, ids: readonly string[]): void {
  asegurarObjetivo(actual, objetivo);
  ids.forEach((id) => {
    actual.contenido().agregarItem({ id, objetivo, tipo: 'hecho', respuesta: OPCIONES });
  });
}

export function tieneOpciones(item: ItemContenido): boolean {
  return 'opciones' in item.respuesta;
}

// --- Lo que hace la persona antes de la instrucción ----------------------------------------------

/** Responde un ítem recorriendo todo el intento y recuerda lo que vio en cada paso (AYUD-5.8, AYUD-8.13). */
export function responderCapturando(
  actual: Mundo,
  peticion: { item: string; correcta: boolean; contexto: ContextoRespuesta },
): void {
  const app = actual.listo();
  const dominio = actual.dominio;
  const { item, contexto } = peticion;
  actual.presentado = aceptado(app.presentarItem({ dominio, item, contexto }));
  const respuesta = respuestaPara(actual.contenido().item(item), peticion.correcta);
  actual.ayuda.recogida = aceptado(app.responderItem({ dominio, item, contexto, respuesta }));
  actual.ayuda.feedbackFinal = aceptado(app.declararConfianza({ dominio, item, confianza: actual.confianza }));
  actual.ayuda.itemRespondido = item;
}

/** Los ítems de exploración o de prepregunta de la sesión (todos, o solo los del papel indicado). */
export function previosDe(
  sesion: Sesion,
  papel?: PapelPrevioALaInstruccion,
): readonly { readonly id: string; readonly previo: PapelPrevioALaInstruccion }[] {
  return sesion.elementos.flatMap((elemento) =>
    elemento.tipo === 'item' && elemento.previo !== undefined && (papel === undefined || elemento.previo === papel)
      ? [{ id: elemento.item.id, previo: elemento.previo }]
      : [],
  );
}

/** Responde en orden los ítems previos a la instrucción que presenta la sesión; devuelve sus ids. */
export function responderPrevios(
  actual: Mundo,
  sesion: Sesion,
  respuesta: { papel?: PapelPrevioALaInstruccion; correcta: boolean },
): readonly string[] {
  const previos = previosDe(sesion, respuesta.papel);
  assert.ok(
    previos.length > 0,
    `La sesión no presenta ningún ítem de ${respuesta.papel ?? 'exploración ni de prepregunta'}`,
  );
  previos.forEach(({ id, previo }) => {
    responderCapturando(actual, { item: id, correcta: respuesta.correcta, contexto: CONTEXTO_PREVIO[previo] });
  });
  return previos.map(({ id }) => id);
}

/** El objetivo tiene ítems; si no, se le dan problemas. Los «solo tiene…» ya dejaron los suyos. */
export function darProblemasSiNoHay(actual: Mundo, objetivo: string): void {
  asegurarObjetivo(actual, objetivo);
  if (actual.contenido().itemsDe(objetivo).length === 0) {
    darProblemas(actual, objetivo);
  }
}

/** La persona envía la autoexplicación y se recuerdan la respuesta de la aplicación y las filas de respuestas.csv. */
export function explicarInstruccion(actual: Mundo, peticion: { objetivo: string; texto: string }): void {
  actual.ayuda.respuestasAntes = filasDelDominio(actual, 'respuestas.csv').length;
  actual.ayuda.textoAutoexplicado = peticion.texto;
  actual.ayuda.autoexplicacion = actual
    .listo()
    .escribirAutoexplicacion({ dominio: actual.dominio, objetivo: peticion.objetivo, texto: peticion.texto });
}

/**
 * La persona hizo en una sesión anterior la primera sesión del objetivo: respondió, acertando, todo lo que
 * presentó, escribió la autoexplicación que le pidió y la terminó.
 */
export function practicarEnUnaSesionAnterior(actual: Mundo, objetivo: string): void {
  actual.listo();
  darProblemasSiNoHay(actual, objetivo);
  // La primera sesión solo termina con la práctica: si todo lo respondido fuesen la exploración y las prepreguntas,
  // el objetivo seguiría sin primera sesión (`esPrimeraSesion`). Un problema hace de exploración en las fases
  // intermedia y avanzada, así que hacen falta dos para que quede uno que se responda como práctica.
  actual.contenido().asegurarProblemas(objetivo, 2);
  const sesion = iniciarSesionDePractica(actual, { objetivo });
  for (const elemento of sesion.elementos) {
    if (elemento.tipo === 'item' && elemento.reintento !== true) {
      const contexto = elemento.previo === undefined ? 'practica' : CONTEXTO_PREVIO[elemento.previo];
      responder(actual, { item: elemento.item.id, correcta: true, contexto });
    } else if (elemento.tipo === 'autoexplicacion') {
      aceptado(
        actual
          .aplicacion()
          .escribirAutoexplicacion({ dominio: actual.dominio, objetivo, texto: TEXTO_DE_LA_AUTOEXPLICACION }),
      );
    }
  }
  aceptado(actual.aplicacion().terminarSesion({ dominio: actual.dominio }));
}

/** Lo que le queda por presentar a la sesión en curso. */
export function sesionPendiente(actual: Mundo): Sesion {
  return aceptado(actual.listo().consultarSesion({ dominio: actual.dominio }));
}

/**
 * La persona empieza una sesión de práctica del objetivo. Antes se ejecuta la preparación pendiente, que puede
 * traer el objetivo nuevo; si el objetivo no tiene ningún ítem, se le dan problemas de sobra.
 */
export function empezarPractica(actual: Mundo, objetivo: string): Sesion {
  actual.listo();
  darProblemasSiNoHay(actual, objetivo);
  actual.objetivoEnCurso = objetivo;
  return iniciarSesionDePractica(actual, { objetivo });
}

/** Lo que tiene que ver la persona al declarar su confianza: si acertó, la respuesta correcta y el feedback. */
export function comprobarFeedbackVisto(actual: Mundo): void {
  const item = actual.contenido().item(presente(actual.ayuda.itemRespondido, 'el ítem que respondió'));
  const visto = presente(actual.ayuda.feedbackFinal, 'el feedback');
  assert.deepEqual(
    [visto.correcta, visto.respuestaCorrecta, visto.explicacion],
    [true, respuestaPara(item, true), item.feedback],
  );
}

/** Lo que ve la persona al presentarse el primer problema de la sesión (AYUD-3, AYUD-4: nada de lo oculto). */
export function presentarPrimerProblema(actual: Mundo, sesion: Sesion): unknown {
  const problema = presente(itemsDe(sesion)[0], 'ningún problema en la sesión');
  return aceptado(actual.listo().presentarItem({ dominio: actual.dominio, item: problema.id, contexto: 'practica' }));
}
