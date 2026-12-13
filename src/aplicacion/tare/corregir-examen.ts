// La corrección de las preguntas abiertas del examen con la IA (TARE-4): pedir las pasadas y juntarlas. Lo que se
// calcula sin la IA (leer una pasada, la mediana, la nota dudosa) es del dominio, `correccion-abierta.ts`.

import {
  juntarPasadas,
  leerPasada,
  type AbiertaCorregida,
  type CriterioACorregir,
} from '../../dominio/tare/correccion-abierta.ts';
import type { ExamenComprobado, PreguntaDelExamen } from '../../dominio/tare/examen-final.ts';
import type { Dependencias } from '../comun/dependencias.ts';
import type { Entorno } from '../comun/estado.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import type { IaDeExamenes, PeticionDeCorreccion } from '../comun/puertos.ts';
import type { ExamenEnCurso } from './estado-examen.ts';

/** Las cifras de la corrección, de la configuración. */
export interface CifrasDeCorreccion {
  /** `correcciones_por_pregunta_abierta`. */
  readonly pasadas: number;
  /** `diferencia_maxima_nota_dudosa`. */
  readonly diferenciaMaxima: number;
}

/** Las cifras de la corrección de la IA; se leen en cada uso, para que un cambio en la configuración cuente enseguida. */
export function cifrasDeLaCorreccion(dependencias: Pick<Dependencias, 'leerParametros'>): CifrasDeCorreccion {
  const parametros = dependencias.leerParametros();
  return {
    pasadas: parametroNumerico(parametros, 'correcciones_por_pregunta_abierta'),
    diferenciaMaxima: parametroNumerico(parametros, 'diferencia_maxima_nota_dudosa'),
  };
}

/** Las abiertas respondidas de `examen` corregidas por la IA; sin IA configurada, ninguna: quedarán dudosas. */
export async function corregirConLaIa(
  entorno: Entorno,
  examen: ExamenEnCurso,
  cifras: CifrasDeCorreccion,
): Promise<ReadonlyMap<string, AbiertaCorregida>> {
  const ia = entorno.dependencias.leerIaDeExamenes();
  return ia === undefined ? new Map() : corregirAbiertas(ia, examen, cifras);
}

/**
 * Corrige con la IA cada pregunta abierta de `entrega.examen` que tiene respuesta en `entrega.respuestas` (id → texto): le pide
 * `pasadas` correcciones por separado (`ia.corregirRespuesta`, con el enunciado, la rúbrica sin `nivel_que_basta`, la
 * respuesta de referencia, los ejemplos por nivel y la respuesta), las de una misma pregunta a la vez y las preguntas
 * una tras otra, en su orden. Lee cada pasada con `leerPasada`; una que la IA rechaza o que no se lee no cuenta. Junta
 * las que se leyeron con `juntarPasadas` y `diferenciaMaxima`. Si no se leyó ninguna, la pregunta no entra en el mapa
 * (queda `dudosa`, `corregirEntrega`). Las cerradas y las abiertas sin responder no se le piden a la IA (TARE-4.1).
 * Nunca rechaza: un fallo de la IA solo deja dudosa la pregunta.
 */
export async function corregirAbiertas(
  ia: IaDeExamenes,
  entrega: { readonly examen: ExamenComprobado; readonly respuestas: ReadonlyMap<string, string> },
  cifras: CifrasDeCorreccion,
): Promise<ReadonlyMap<string, AbiertaCorregida>> {
  const corregidas = new Map<string, AbiertaCorregida>();
  for (const pregunta of entrega.examen.preguntas) {
    const respuesta = entrega.respuestas.get(pregunta.id);
    // Una cerrada se corrige sola y una abierta sin responder ya está fallada (`corregirEntrega`): no se piden a la IA.
    if (pregunta.tipo !== 'abierta' || respuesta === undefined) {
      continue;
    }
    // Una pregunta tras otra, y no todas a la vez: la IA recibe las peticiones en el orden del examen.
    const abierta = { peticion: peticionDeLaPasada({ pregunta, respuesta }), rubrica: pregunta.rubrica };
    const corregida = await corregirPregunta(ia, abierta, cifras);
    if (corregida !== undefined) {
      corregidas.set(pregunta.id, corregida);
    }
  }
  return corregidas;
}

/** Una pregunta abierta del examen, con la respuesta de la persona. */
interface AbiertaRespondida {
  readonly pregunta: Extract<PreguntaDelExamen, { readonly tipo: 'abierta' }>;
  readonly respuesta: string;
}

/** Lo que se le pide a la IA en cada pasada: la rúbrica va sin `nivel_que_basta`, para que la IA no sepa qué nota basta. */
function peticionDeLaPasada({ pregunta, respuesta }: AbiertaRespondida): PeticionDeCorreccion {
  return {
    pregunta: pregunta.enunciado,
    rubrica: pregunta.rubrica.map(({ criterio, niveles }) => ({ criterio, niveles })),
    respuestaDeReferencia: pregunta.respuesta_de_referencia,
    ejemplosPorNivel: pregunta.ejemplos_por_nivel,
    respuesta,
  };
}

/**
 * Una pregunta abierta lista para corregir, sea del examen o de la práctica (RECU-7): la petición de cada pasada,
 * con la rúbrica sin `nivel_que_basta`, y la rúbrica entera, con la que se leen y se juntan las pasadas.
 */
export interface AbiertaACorregir {
  readonly peticion: PeticionDeCorreccion;
  readonly rubrica: readonly CriterioACorregir[];
}

/**
 * Las `cifras.pasadas` pasadas de una pregunta, todas a la vez, juntadas con `cifras.diferenciaMaxima`; `undefined`
 * si ninguna se pudo leer. Las pasadas son independientes entre sí (cada una se corrige «por separado»), así que no
 * hace falta esperar a una para pedir la siguiente. Una pasada que la IA rechaza, o que no se lee, no cuenta. Nunca
 * rechaza. La comparten el examen final (TARE-4) y las preguntas abiertas de la práctica (RECU-7.5, RECU-7.11).
 */
export async function corregirPregunta(
  ia: IaDeExamenes,
  { peticion, rubrica }: AbiertaACorregir,
  cifras: CifrasDeCorreccion,
): Promise<AbiertaCorregida | undefined> {
  // `async` convierte en rechazo hasta un fallo que la IA lance sin devolver una promesa: así `allSettled` lo recoge.
  const pedidas = Array.from({ length: cifras.pasadas }, async () => ia.corregirRespuesta(peticion));
  const respuestas = await Promise.allSettled(pedidas);
  const pasadas = respuestas.flatMap((respuesta) => {
    const leida = respuesta.status === 'fulfilled' ? leerPasada(respuesta.value, rubrica) : undefined;
    return leida === undefined ? [] : [leida];
  });
  return pasadas.length === 0 ? undefined : juntarPasadas(rubrica, pasadas, cifras.diferenciaMaxima);
}
