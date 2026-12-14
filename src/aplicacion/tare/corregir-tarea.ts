// La corrección con la IA del trabajo que la persona entrega de una tarea (TARE-1.2, TARE-1.7 a TARE-1.10). Es el
// método de las preguntas abiertas del examen: pedir las pasadas y juntarlas es de `corregir-examen.ts`; la mediana y
// la nota dudosa, del dominio (`correccion-abierta.ts`). Aquí: quién puede entregar, qué se le pide a la IA y qué ve la persona.

import type { CriterioCorregido, AbiertaCorregida } from '../../dominio/tare/correccion-abierta.ts';
import { estaEnBlanco } from '../../dominio/recu/abiertas.ts';
import { AVISO_NOTA_DE_LA_IA } from '../comun/aviso-nota-de-la-ia.ts';
import type { TareaContenido } from '../comun/contenido.ts';
import { enDominio, type Entorno } from '../comun/estado.ts';
import { aceptar, rechazarPorCausa, type Resultado } from '../comun/resultado.ts';
import { cifrasDeLaCorreccion, corregirPregunta, type AbiertaACorregir } from './corregir-examen.ts';
import type { CorreccionDeTarea, CriterioDeTareaCorregido, PeticionDeTrabajo } from './tareas.ts';

/** La `causa` del rechazo de `entregarTrabajoDeTarea` si la tarea no existe en el contenido aprobado. */
export const CAUSA_TAREA_DESCONOCIDA = 'tarea_desconocida';
/** La `causa` del rechazo si la tarea no se le ha presentado a la persona (no la ha practicado). */
export const CAUSA_TAREA_NO_PRACTICADA = 'tarea_no_practicada';
/** La `causa` del rechazo si el trabajo está vacío o solo tiene espacios: no se gasta una corrección en él. */
export const CAUSA_TRABAJO_EN_BLANCO = 'trabajo_en_blanco';
/** La `causa` del rechazo de `consultarCorreccionDeTarea` si la persona aún no ha entregado su trabajo de la tarea. */
export const CAUSA_SIN_CORRECCION = 'sin_correccion';

/**
 * Corrige con la IA el trabajo de una tarea que la persona ya practicó y guarda la corrección en `estado.tareas`
 * (sustituye a la anterior de esa tarea). Rechaza, sin pedir nada a la IA, con `CAUSA_TAREA_DESCONOCIDA`,
 * `CAUSA_TAREA_NO_PRACTICADA` o `CAUSA_TRABAJO_EN_BLANCO`. A la IA le pide, con `corregirPregunta` y
 * `cifrasDeLaCorreccion` (leídas al entregar), `pregunta` = el enunciado, la rúbrica de la tarea, su `referencia` y sus `ejemplos`
 * (`''` y ninguno si no los tiene) y el trabajo; la rúbrica va a la IA sin cambios porque una tarea no tiene `nivel_que_basta`.
 * De cada criterio de la `AbiertaCorregida` hace un `CriterioDeTareaCorregido` en el orden de la rúbrica: si es dudoso,
 * `nivel`, `descriptorNivel` y `justificacion` van a `undefined`. Los avisos siempre llevan `la_nota_de_la_ia_puede_tener_errores`.
 * Nunca rechaza por la IA: sin IA configurada o sin ninguna pasada legible, la corrección queda sin criterios. No toca el
 * dominio, la ayuda ni la fase, ni escribe ficheros.
 */
export async function entregarTrabajoDeTarea(
  entorno: Entorno,
  peticion: PeticionDeTrabajo,
): Promise<Resultado<CorreccionDeTarea>> {
  // Fase 1, dentro de `enDominio` (síncrono): valida la entrega y lee la tarea. Un rechazo no llega a la IA.
  const tarea = enDominio(entorno, peticion.dominio, ({ contenido, estado }) =>
    tareaQueSePuedeEntregar(contenido.tareas, estado.tareas.practicadas, peticion),
  );
  if (!tarea.ok) {
    return tarea;
  }
  // La IA es asíncrona: se espera fuera de `enDominio`.
  // La referencia (`''` si la tarea no la tiene) se calcula al construir lo que va a la IA y es la misma que ve la persona.
  const aCorregir = tareaACorregir(tarea.valor, peticion.trabajo);
  const corregida = await corregirConLaIa(entorno, aCorregir);
  const correccion = correccionDeLaTarea(tarea.valor.id, aCorregir.peticion.respuestaDeReferencia, corregida);
  // Fase 2: la guarda, y sustituye a la anterior. Solo está en memoria: no es un cambio de `progreso.json` (TARE-1.10).
  return enDominio(entorno, peticion.dominio, ({ estado }) => {
    estado.tareas.guardarCorreccion(correccion);
    return aceptar(correccion);
  });
}

/** La última corrección guardada de la tarea; rechaza con `CAUSA_SIN_CORRECCION` si la persona no ha entregado su trabajo. */
export function consultarCorreccionDeTarea(
  entorno: Entorno,
  peticion: { readonly dominio: string; readonly tarea: string },
): Resultado<CorreccionDeTarea> {
  return enDominio(entorno, peticion.dominio, ({ estado }) => {
    const guardada = estado.tareas.correccionDe(peticion.tarea);
    return guardada === undefined
      ? rechazarPorCausa(CAUSA_SIN_CORRECCION, `Aún no has entregado tu trabajo de la tarea ${peticion.tarea}.`)
      : aceptar(guardada);
  });
}

// --- Lo que usa `entregarTrabajoDeTarea` ---

/**
 * La tarea a corregir, o el rechazo: la que no existe en el contenido aprobado, la que la persona aún no ha practicado
 * (no se le presentó) y el trabajo en blanco (como RECU-7.2: no se gasta una corrección en un texto vacío) (TARE-1.2).
 */
function tareaQueSePuedeEntregar(
  tareas: readonly TareaContenido[],
  practicadas: ReadonlySet<string>,
  { tarea, trabajo }: PeticionDeTrabajo,
): Resultado<TareaContenido> {
  const practicada = tareaPracticada(tareas, practicadas, tarea);
  if (!practicada.ok) {
    return practicada;
  }
  if (estaEnBlanco(trabajo)) {
    return rechazarPorCausa(
      CAUSA_TRABAJO_EN_BLANCO,
      `El trabajo de la tarea ${tarea} está en blanco: escribe algo antes de entregarlo.`,
    );
  }
  return aceptar(practicada.valor);
}

/**
 * La tarea del contenido con ese `id`, o el rechazo si no existe (`CAUSA_TAREA_DESCONOCIDA`) o la persona aún no la
 * practicó (`CAUSA_TAREA_NO_PRACTICADA`). Se comparte con `consultarTarea` para que los dos rechacen con el mismo texto.
 */
export function tareaPracticada(
  tareas: readonly TareaContenido[],
  practicadas: ReadonlySet<string>,
  tarea: string,
): Resultado<TareaContenido> {
  const encontrada = tareas.find(({ id }) => id === tarea);
  if (encontrada === undefined) {
    return rechazarPorCausa(CAUSA_TAREA_DESCONOCIDA, `La tarea ${tarea} no existe en este dominio.`);
  }
  if (!practicadas.has(tarea)) {
    return rechazarPorCausa(
      CAUSA_TAREA_NO_PRACTICADA,
      `La tarea ${tarea} aún no se te ha presentado: no puedes entregarla.`,
    );
  }
  return aceptar(encontrada);
}

/**
 * Lo que se le pide a la IA en cada pasada: el enunciado, la rúbrica de la tarea copiada como `{criterio, niveles}` (como
 * en el examen y la práctica, para que no llegue a la IA nada más), la referencia y los ejemplos si los tiene, y el trabajo.
 * La rúbrica es también con la que se leen y se juntan las pasadas.
 */
function tareaACorregir(tarea: TareaContenido, trabajo: string): AbiertaACorregir {
  return {
    peticion: {
      pregunta: tarea.enunciado,
      rubrica: tarea.rubrica.map(({ criterio, niveles }) => ({ criterio, niveles })),
      respuestaDeReferencia: tarea.referencia ?? '',
      ejemplosPorNivel: (tarea.ejemplos ?? []).map(({ nivel, ejemplo }) => ({ nivel, ejemplo })),
      respuesta: trabajo,
    },
    rubrica: tarea.rubrica,
  };
}

/** La IA corrige el trabajo; `undefined` si no hay IA configurada o no se pudo leer ninguna pasada. */
async function corregirConLaIa(entorno: Entorno, aCorregir: AbiertaACorregir): Promise<AbiertaCorregida | undefined> {
  const ia = entorno.dependencias.leerIaDeExamenes();
  // Las cifras se leen solo si hay IA, y en cada uso: un cambio en la configuración cuenta enseguida.
  return ia === undefined ? undefined : corregirPregunta(ia, aCorregir, cifrasDeLaCorreccion(entorno.dependencias));
}

/** La corrección que ve la persona; sin criterios si la IA no pudo corregir. No lleva nota en conjunto (TARE-1.10). */
function correccionDeLaTarea(
  tarea: string,
  respuestaDeReferencia: string,
  corregida: AbiertaCorregida | undefined,
): CorreccionDeTarea {
  return {
    tarea,
    criterios: (corregida?.criterios ?? []).map(criterioDeLaTarea),
    respuestaDeReferencia,
    avisos: [AVISO_NOTA_DE_LA_IA],
  };
}

/** Un criterio corregido; si es «nota dudosa» no se enseña ningún nivel ni lo que depende de él (TARE-1.8). */
function criterioDeLaTarea(criterio: CriterioCorregido): CriterioDeTareaCorregido {
  return {
    criterio: criterio.criterio,
    nivel: criterio.dudosa ? undefined : criterio.mediana,
    notaDudosa: criterio.dudosa,
    descriptorNivel: criterio.dudosa ? undefined : criterio.descriptorDeLaMediana,
    descriptorNivelMaximo: criterio.descriptorDelNivelMasAlto,
    justificacion: criterio.dudosa ? undefined : criterio.justificacion,
    notas: criterio.notas,
  };
}
