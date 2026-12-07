import type { Entorno } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import type { ContextoRespuesta } from '../comun/sesiones.ts';
import type { CorreccionDePregunta } from '../tare/examen-final.ts';

// Las preguntas abiertas de la práctica (RECU-7): la persona las responde con texto y las corrige la IA con el
// método del examen final (TARE-4). Se presentan con `presentarItem`, que no enseña la rúbrica ni la referencia
// (RECU-7.1), y entran en la sesión y en los reintentos como cualquier ítem (RECU-6). La corrección de cada
// pregunta es `corregirPregunta`, la del examen; el intento se registra con `registrarIntento`, el de los cerrados.
// La IA es asíncrona y `enDominio` no: cada caso valida y lee en un `enDominio`, espera a la IA fuera, y registra
// en otro `enDominio`.

/** Cómo queda una pregunta abierta tras corregirla: la nota dudosa no cuenta como acierto ni como fallo (RECU-7.6). */
export type ResultadoDeAbierta = 'acertada' | 'fallada' | 'dudosa';

/**
 * La corrección de una pregunta abierta, con lo que enseña la pantalla (RECU-7.9): cada criterio con la mediana
 * de las pasadas de la IA, su descriptor, el del nivel más alto y la justificación, la respuesta de referencia y
 * el aviso de que la nota puede tener errores. Es la de TARE-4 sin el id de la pregunta del examen.
 */
export interface CorreccionDeAbierta extends Omit<CorreccionDePregunta, 'pregunta' | 'resultado'> {
  readonly item: string;
  readonly resultado: ResultadoDeAbierta;
  readonly respuestaDeReferencia: string;
}

/** Lo que pasa al corregir: la corrección, o que la IA no respondió y la pregunta no cuenta (RECU-7.8). */
export type ResultadoDeCorregir =
  | { readonly corregida: true; readonly correccion: CorreccionDeAbierta }
  | { readonly corregida: false; readonly aviso: 'no_se_ha_podido_corregir' };

/** Lo que sigue a la respuesta: declarar la confianza o, en un reintento, la corrección (RECU-7.4, RECU-7.10). */
export type RespuestaDeAbiertaRecogida =
  | { readonly esperandoConfianza: true }
  | { readonly esperandoConfianza: false; readonly correccion: ResultadoDeCorregir };

export interface CasosDePreguntasAbiertas {
  /**
   * Recoge la respuesta a una pregunta abierta. Rechaza una respuesta en blanco, vacía o de solo espacios, sin
   * llamar a la IA y sin darla por respondida (RECU-7.2). En el contexto `reintento` no pide la confianza:
   * corrige ya, `correcciones_por_pregunta_abierta` veces más (RECU-7.10). En los demás, espera la confianza.
   */
  responderPreguntaAbierta(peticion: {
    readonly dominio: string;
    readonly item: string;
    readonly contexto: ContextoRespuesta;
    readonly respuesta: string;
  }): Promise<Resultado<RespuestaDeAbiertaRecogida>>;
  /**
   * Registra la confianza y corrige: la IA, `correcciones_por_pregunta_abierta` veces por separado, y en cada
   * criterio cuenta la mediana (RECU-7.5, RECU-7.11). Una acertada o una fallada registran el intento y dejan
   * una fila en `respuestas.csv`; una nota dudosa, o una pregunta que la IA no pudo corregir, ninguna y el
   * ítem sigue sin intento (RECU-7.6 a RECU-7.8).
   */
  declararConfianzaEnPreguntaAbierta(peticion: {
    readonly dominio: string;
    readonly item: string;
    readonly confianza: number;
  }): Promise<Resultado<ResultadoDeCorregir>>;
  /**
   * La última corrección de la pregunta. Se rechaza mientras la persona no haya declarado su confianza
   * (RECU-7.4) y si la IA no pudo corregirla.
   */
  consultarCorreccionDePreguntaAbierta(
    peticion: PeticionDominio & { readonly item: string },
  ): Resultado<CorreccionDeAbierta>;
}

type Peticion<Caso extends keyof CasosDePreguntasAbiertas> = Parameters<CasosDePreguntasAbiertas[Caso]>[0];

/**
 * `CasosDePreguntasAbiertas.responderPreguntaAbierta`. Rechaza, sin tocar nada: el ítem que no se puede
 * responder en ese contexto (`itemQueSePuedeResponder`), el que no es una pregunta abierta y la respuesta en
 * blanco (`estaEnBlanco`). Una respuesta aceptada olvida la corrección anterior de la pregunta. Fuera de un
 * reintento la guarda con `guardarRespuesta`, como un cerrado, y espera la confianza; en un reintento la corrige
 * y la registra ya, sin confianza (RECU-7.10).
 */
export async function responderPreguntaAbierta(
  entorno: Entorno,
  peticion: Peticion<'responderPreguntaAbierta'>,
): Promise<Resultado<RespuestaDeAbiertaRecogida>> {
  return Promise.reject(new Error(`Sin implementar: ${String(entorno)} ${peticion.item}`));
}

/**
 * `CasosDePreguntasAbiertas.declararConfianzaEnPreguntaAbierta`. Rechaza si no hay respuesta pendiente de la
 * pregunta o si el ítem no es una pregunta abierta. Si no, la corrige: sin IA configurada
 * (`leerIaDeExamenes()` da `undefined`) o si `corregirPregunta` no lee ninguna pasada, `no_se_ha_podido_corregir`.
 * Una acertada o una fallada se registran con `registrarIntento` (con la confianza); una dudosa o una que no se
 * pudo corregir sueltan la respuesta (`soltarRespuesta`) y salen de la cola de la sesión (`sesionTrasNoContar`),
 * sin intento. En todos los casos, el resultado queda como la última corrección de la pregunta (`estado.abiertas`).
 */
export async function declararConfianzaEnPreguntaAbierta(
  entorno: Entorno,
  peticion: Peticion<'declararConfianzaEnPreguntaAbierta'>,
): Promise<Resultado<ResultadoDeCorregir>> {
  return Promise.reject(new Error(`Sin implementar: ${String(entorno)} ${peticion.item}`));
}

/** `CasosDePreguntasAbiertas.consultarCorreccionDePreguntaAbierta`: la de `estado.abiertas`, si la IA la corrigió. */
export function consultarCorreccionDePreguntaAbierta(
  entorno: Entorno,
  peticion: Peticion<'consultarCorreccionDePreguntaAbierta'>,
): Resultado<CorreccionDeAbierta> {
  throw new Error(`Sin implementar: ${String(entorno)} ${peticion.item}`);
}
