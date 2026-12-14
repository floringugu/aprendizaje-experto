import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { aciertoDeLaAbierta, estaEnBlanco } from '../../dominio/recu/abiertas.ts';
import type { AbiertaCorregida } from '../../dominio/tare/correccion-abierta.ts';
import { AVISO_NOTA_DE_LA_IA } from '../comun/aviso-nota-de-la-ia.ts';
import { esAbierto, type ItemAbierto } from '../comun/contenido.ts';
import { enDominio, type Entorno, type Situacion } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import { aceptar, rechazar, type Resultado } from '../comun/resultado.ts';
import type { ContextoRespuesta } from '../comun/sesiones.ts';
import type { RespuestaPendiente } from '../diag/estado-respuestas.ts';
import { cifrasDeLaCorreccion, corregirPregunta, type AbiertaACorregir } from '../tare/corregir-examen.ts';
import { criteriosMostrados, type CorreccionDeCriterios } from '../tare/resultado-examen.ts';
import {
  buscarItem,
  itemQueSePuedeResponder,
  rechazoDeConfianzaFueraDeEscala,
  registrarIntento,
} from './respuestas.ts';
import { sesionTrasNoContar } from './sesion-en-curso.ts';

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
 * el aviso de que la nota puede tener errores. Comparte con la del examen final (TARE-4) los criterios, los avisos y la nota dudosa.
 */
export interface CorreccionDeAbierta extends CorreccionDeCriterios {
  readonly item: string;
  readonly resultado: ResultadoDeAbierta;
  readonly respuestaDeReferencia: string;
}

/**
 * Lo que pasa al corregir: la corrección, o que la IA no respondió y la pregunta no cuenta (RECU-7.8). En el móvil, la
 * corrección va por la cola de la nube y la pregunta espera sin intento (`en_cola`, MOVI-3.1).
 */
export type ResultadoDeCorregir =
  | { readonly corregida: true; readonly correccion: CorreccionDeAbierta }
  | { readonly corregida: false; readonly aviso: 'no_se_ha_podido_corregir' | 'en_cola' };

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
  // Fase 1, dentro de `enDominio` (síncrono): valida y guarda la respuesta, o deja lista la que se corrige ya.
  const recogida = enDominio(entorno, peticion.dominio, (situacion) => recogerRespuesta(entorno, situacion, peticion));
  if (!recogida.ok) {
    return recogida;
  }
  if (recogida.valor.esperandoConfianza) {
    return aceptar({ esperandoConfianza: true });
  }
  // Un reintento: la IA contesta fuera de `enDominio` y la fase 2 registra (RECU-7.10).
  const corregida = await corregirYRegistrar(entorno, peticion.dominio, recogida.valor.respondida);
  return corregida.ok ? aceptar({ esperandoConfianza: false, correccion: corregida.valor }) : corregida;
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
  const pendiente = enDominio(entorno, peticion.dominio, (situacion) =>
    respuestaConConfianza(entorno, situacion, peticion),
  );
  if (!pendiente.ok) {
    return pendiente;
  }
  return corregirYRegistrar(entorno, peticion.dominio, pendiente.valor);
}

/** `CasosDePreguntasAbiertas.consultarCorreccionDePreguntaAbierta`: la de `estado.abiertas`, si la IA la corrigió. */
export function consultarCorreccionDePreguntaAbierta(
  entorno: Entorno,
  peticion: Peticion<'consultarCorreccionDePreguntaAbierta'>,
): Resultado<CorreccionDeAbierta> {
  return enDominio(entorno, peticion.dominio, (situacion) => {
    const ultima = situacion.estado.abiertas.correccionDe(peticion.item);
    // Sin corrección guardada, la persona aún no ha declarado su confianza (o ha vuelto a responder): no se enseña nada (RECU-7.4).
    if (ultima === undefined) {
      return rechazar(`Primero hay que declarar la confianza en el ítem ${peticion.item}.`);
    }
    const item = buscarItem(situacion, peticion.item);
    if (ultima.corregida === undefined || item === undefined || !esAbierto(item)) {
      return rechazar(NO_SE_HA_PODIDO_CORREGIR(peticion.item));
    }
    return aceptar(correccionDeLaAbierta(item, ultima.corregida));
  });
}

// --- Lo que comparten los tres casos ---

const NO_ES_ABIERTA = (item: string): string => `El ítem ${item} no es una pregunta abierta.`;
export const EN_BLANCO = (item: string): string =>
  `La respuesta al ítem ${item} está en blanco: escribe algo antes de enviarla.`;
export const NO_SE_HA_PODIDO_CORREGIR = (item: string): string => `La IA no ha podido corregir el ítem ${item}.`;

/** El resultado de una pregunta que la IA no pudo corregir (RECU-7.8). */
const SIN_CORREGIR: ResultadoDeCorregir = { corregida: false, aviso: 'no_se_ha_podido_corregir' };

/**
 * Una pregunta abierta con la respuesta de la persona, leída dentro de `enDominio` para corregirla después, fuera
 * de él: la IA es asíncrona y `enDominio` no.
 */
interface AbiertaRespondida extends RespuestaPendiente {
  readonly item: ItemAbierto;
  /** Solo si se pidió: un reintento no la pide (RECU-7.10). */
  readonly confianza?: number;
}

/** Lo que sigue a una respuesta aceptada: esperar la confianza, o corregirla ya (un reintento). */
type LoQueSigue =
  | { readonly esperandoConfianza: true }
  | { readonly esperandoConfianza: false; readonly respondida: AbiertaRespondida };

/**
 * La fase 1 de `responderPreguntaAbierta`: rechaza sin tocar nada el ítem que no se puede responder, el que no es
 * abierto y la respuesta en blanco (RECU-7.2). Una respuesta aceptada olvida la corrección anterior, para que no se
 * enseñe una vieja antes de la confianza (RECU-7.4); fuera de un reintento se guarda, a la espera de la confianza.
 */
function recogerRespuesta(
  entorno: Entorno,
  situacion: Situacion,
  peticion: Peticion<'responderPreguntaAbierta'>,
): Resultado<LoQueSigue> {
  const encontrado = itemQueSePuedeResponder(situacion, peticion);
  if (!encontrado.ok) {
    return encontrado;
  }
  const item = encontrado.valor;
  if (!esAbierto(item)) {
    return rechazar(NO_ES_ABIERTA(item.id));
  }
  if (estaEnBlanco(peticion.respuesta)) {
    return rechazar(EN_BLANCO(item.id));
  }
  const { estado } = situacion;
  estado.abiertas.olvidarCorreccion(item.id);
  const respuesta = {
    fecha: entorno.dependencias.reloj.ahora(),
    contexto: peticion.contexto,
    respuesta: peticion.respuesta,
  };
  if (peticion.contexto === 'reintento') {
    return aceptar({ esperandoConfianza: false, respondida: { ...respuesta, item } });
  }
  estado.respuestas.guardarRespuesta(item.id, respuesta);
  return aceptar({ esperandoConfianza: true });
}

/** La fase 1 de `declararConfianzaEnPreguntaAbierta`: la respuesta pendiente de una pregunta abierta, con la confianza, si cabe en la escala (@CALI-1.2). */
function respuestaConConfianza(
  entorno: Entorno,
  situacion: Situacion,
  peticion: Peticion<'declararConfianzaEnPreguntaAbierta'>,
): Resultado<AbiertaRespondida> {
  const pendiente = situacion.estado.respuestas.respuestaPendiente(peticion.item);
  if (pendiente === undefined) {
    return rechazar(`Primero hay que responder el ítem ${peticion.item}.`);
  }
  // Con una respuesta pendiente el ítem existe; si no es abierto, su confianza se declara con `declararConfianza`.
  const item = buscarItem(situacion, peticion.item);
  if (item === undefined || !esAbierto(item)) {
    return rechazar(NO_ES_ABIERTA(peticion.item));
  }
  return (
    rechazoDeConfianzaFueraDeEscala(entorno, peticion.confianza) ??
    aceptar({ ...pendiente, item, confianza: peticion.confianza })
  );
}

/**
 * Lo que se le pide a la IA en cada pasada: la rúbrica va sin `nivel_que_basta`, para que la IA no sepa qué nota
 * basta (como en el examen final). La rúbrica entera es con la que se juntan las pasadas.
 */
export function abiertaACorregir(item: ItemAbierto, respuesta: string): AbiertaACorregir {
  const { rubrica, referencia, ejemplos } = item.respuesta;
  return {
    peticion: {
      pregunta: item.enunciado,
      rubrica: rubrica.map(({ criterio, niveles }) => ({ criterio, niveles })),
      respuestaDeReferencia: referencia,
      ejemplosPorNivel: ejemplos.map(({ nivel, ejemplo }) => ({ nivel, ejemplo })),
      respuesta,
    },
    rubrica,
  };
}

/**
 * La IA corrige la pregunta y sale lo que ve la persona: la corrección, o que no se ha podido corregir (RECU-7.8)
 * si no hay IA configurada o no se pudo leer ninguna pasada.
 */
async function corregirConLaIa(
  entorno: Entorno,
  { item, respuesta }: AbiertaRespondida,
): Promise<AbiertaCorregida | undefined> {
  const ia = entorno.dependencias.leerIaDeExamenes();
  // Las cifras se leen solo si hay IA, y en cada uso: un cambio en la configuración cuenta enseguida (RECU-7.11).
  return ia === undefined
    ? undefined
    : corregirPregunta(ia, abiertaACorregir(item, respuesta), cifrasDeLaCorreccion(entorno.dependencias));
}

/**
 * Corrige la pregunta con la IA y registra lo que sale. La comparten el reintento, que corrige al responder, y la
 * confianza, que corrige al declararla. La IA se espera entre dos `enDominio`: la fase 2 anota el resultado.
 */
async function corregirYRegistrar(
  entorno: Entorno,
  dominio: string,
  respondida: AbiertaRespondida,
): Promise<Resultado<ResultadoDeCorregir>> {
  const corregida = await corregirConLaIa(entorno, respondida);
  return enDominio(entorno, dominio, (situacion) => {
    anotarCorreccion(entorno, situacion, { respondida, corregida });
    return aceptar(
      corregida === undefined
        ? SIN_CORREGIR
        : { corregida: true, correccion: correccionDeLaAbierta(respondida.item, corregida) },
    );
  });
}

/** La corrección de la pantalla: la de TARE-4 con el ítem, la referencia y si la nota es dudosa (RECU-7.9). */
export function correccionDeLaAbierta(item: ItemAbierto, corregida: AbiertaCorregida): CorreccionDeAbierta {
  return {
    item: item.id,
    resultado: corregida.resultado,
    criterios: criteriosMostrados(corregida.criterios),
    avisos: [AVISO_NOTA_DE_LA_IA],
    notaDudosa: corregida.resultado === 'dudosa',
    respuestaDeReferencia: item.respuesta.referencia,
  };
}

/** Una pregunta abierta con la respuesta de la persona y lo que salió de corregirla. */
interface AbiertaCorregidaDeLaPersona {
  readonly respondida: AbiertaRespondida;
  /** `undefined` si la IA no pudo corregirla. */
  readonly corregida: AbiertaCorregida | undefined;
}

/**
 * La fase 2: una acertada o una fallada registran el intento con `registrarIntento`, como un cerrado (RECU-7.5,
 * RECU-7.7); una dudosa o una que la IA no pudo corregir no dejan intento y salen de la cola de la sesión
 * (RECU-7.6, RECU-7.8). En todos los casos el resultado queda como la última corrección de la pregunta.
 */
function anotarCorreccion(
  entorno: Entorno,
  situacion: Situacion,
  { respondida, corregida }: AbiertaCorregidaDeLaPersona,
): void {
  const { item, fecha, contexto, confianza } = respondida;
  // `undefined` es la nota dudosa y la pregunta sin corregir: ni acierto ni fallo.
  const acierto = corregida === undefined ? undefined : aciertoDeLaAbierta(corregida.resultado);
  if (acierto === undefined) {
    dejarSinContar(situacion, respondida);
  } else {
    registrarIntento(entorno, situacion, sinIndefinidos({ item, fecha, contexto, correcta: acierto, confianza }));
  }
  situacion.estado.abiertas.guardarCorreccion(item.id, { corregida });
}

/** Suelta la respuesta y saca el ítem de la cola de la sesión sin que vuelva: no hay fallo que reintentar (RECU-6). */
function dejarSinContar({ estado }: Situacion, { item, contexto }: AbiertaRespondida): void {
  estado.respuestas.soltarRespuesta(item.id);
  estado.sesion.cambiar(sesionTrasNoContar(estado.sesion.enCurso, { item: item.id, contexto }));
}
