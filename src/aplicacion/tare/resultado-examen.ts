import type { CriterioCorregido } from '../../dominio/tare/correccion-abierta.ts';
import {
  aciertoDelExamen,
  corregirEntrega,
  type PreguntaCorregida,
  type ResultadoDePregunta as ResultadoDeLaCorreccion,
} from '../../dominio/tare/examen-final.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import { aceptar, rechazar, type Resultado } from '../comun/resultado.ts';
import type { ExamenEntregado, ExamenPorCorregir } from './estado-examen.ts';

// Lo último que entregó la persona y cómo se ve (TARE-2.10, TARE-4, TARE-5): el resultado del examen y la corrección
// de cada pregunta. Un examen entregado por tiempo con abiertas respondidas espera a la IA y todavía no está entre
// los entregados: aquí se ve como «corrigiendo», sin nada definitivo. `examen-final.ts` expone estos tipos y los casos
// que los usan; viven aquí porque `entregar-examen.ts` y `examen-final.ts` los necesitan a la vez.

export const MOTIVO_SIN_ENTREGADOS = 'Aún no has entregado ningún examen final.';

/**
 * Lo que ve la persona de una pregunta: el resultado de su corrección (`ResultadoDeLaCorreccion`, del dominio) o,
 * en una abierta respondida que aún espera a la IA, `corrigiendo`.
 */
export type ResultadoDePregunta = ResultadoDeLaCorreccion | 'corrigiendo';

/**
 * Con `corrigiendo`, el examen espera a la IA y nada es definitivo: `aprobado` es `false`, `objetivosFallados` está
 * vacío y `acierto` cuenta solo las preguntas ya corregidas.
 */
export interface ResultadoDelExamen {
  readonly corrigiendo: boolean;
  readonly aprobado: boolean;
  /** `cuentan` son las preguntas que no son nota dudosa; sin ninguna, el examen no se aprueba (TARE-4.4). */
  readonly acierto: { readonly acertadas: number; readonly cuentan: number };
  readonly preguntas: readonly {
    readonly id: string;
    readonly objetivo: string;
    readonly tipo: 'cerrada' | 'abierta';
    readonly resultado: ResultadoDePregunta;
  }[];
  /** Los objetivos por debajo de `acierto_examen_final` sin las dudosas: dejan de estar dominados (TARE-5). */
  readonly objetivosFallados: readonly string[];
}

export interface CorreccionDePregunta {
  readonly pregunta: string;
  readonly criterios: readonly {
    readonly criterio: string;
    /** La mediana de las correcciones de la IA. */
    readonly nivel: number;
    readonly descriptorNivel: string;
    readonly descriptorNivelMaximo: string;
    readonly justificacion: string;
    /** Las notas de cada pasada, en orden. */
    readonly notas: readonly number[];
  }[];
  readonly resultado: ResultadoDePregunta;
  readonly avisos: readonly 'la_nota_de_la_ia_puede_tener_errores'[];
  readonly notaDudosa: boolean;
}

/**
 * Las preguntas de un examen por corregir, como se ven mientras espera a la IA: `corregirEntrega` sin abiertas
 * corregidas, salvo que cada abierta con respuesta sale `corrigiendo` (no `dudosa`).
 */
function preguntasPorCorregir(
  porCorregir: ExamenPorCorregir,
): readonly (Omit<PreguntaCorregida, 'resultado'> & { readonly resultado: ResultadoDePregunta })[] {
  const sinCorregir = corregirEntrega(porCorregir.examen, porCorregir.respuestas, new Map());
  // Sin respuesta, `corregirEntrega` ya la da por `fallada` (TARE-2.10): solo espera a la IA la abierta respondida.
  return sinCorregir.map((pregunta) =>
    pregunta.tipo === 'abierta' && pregunta.respuesta !== undefined
      ? { ...pregunta, resultado: 'corrigiendo' as const }
      : pregunta,
  );
}

/** Lo último que entregó la persona, tal como lo ven las pantallas: el por corregir o el último entregado. */
type Visto = NonNullable<ReturnType<typeof ultimoVisto>>;

/** Una pregunta de lo último que entregó la persona; la de un examen por corregir puede estar `corrigiendo`. */
type PreguntaVista = ReturnType<typeof preguntasPorCorregir>[number];

/**
 * Lo último que entregó la persona: el examen por corregir, si lo hay (mientras lo hay no se puede empezar otro,
 * `escribir-examen.ts`), o el último entregado, o `undefined`.
 */
export function ultimoVisto(
  situacion: Situacion,
): { readonly porCorregir: ExamenPorCorregir } | { readonly entregado: ExamenEntregado } | undefined {
  const { porCorregir, entregados } = situacion.estado.examen;
  if (porCorregir !== undefined) {
    return { porCorregir };
  }
  const entregado = entregados.at(-1);
  return entregado === undefined ? undefined : { entregado };
}

/** Las preguntas de lo último que entregó la persona, y si espera a la IA (`corrigiendo`). */
export function preguntasDe(visto: Visto): {
  readonly preguntas: readonly PreguntaVista[];
  readonly corrigiendo: boolean;
} {
  return 'porCorregir' in visto
    ? { preguntas: preguntasPorCorregir(visto.porCorregir), corrigiendo: true }
    : { preguntas: visto.entregado.preguntas, corrigiendo: false };
}

/**
 * Los criterios de una corrección, tal como los ve la persona: la mediana de las pasadas como `nivel`, con su
 * descriptor, el del nivel más alto y la justificación. La comparten el examen y las preguntas abiertas de la
 * práctica (RECU-7.9).
 */
export function criteriosMostrados(criterios: readonly CriterioCorregido[]): CorreccionDePregunta['criterios'] {
  return criterios.map((criterio) => ({
    criterio: criterio.criterio,
    nivel: criterio.mediana,
    descriptorNivel: criterio.descriptorDeLaMediana,
    descriptorNivelMaximo: criterio.descriptorDelNivelMasAlto,
    justificacion: criterio.justificacion,
    notas: criterio.notas,
  }));
}

/** La corrección de una pregunta, tal como la ve la persona. Una pregunta sin `criterios` no tiene nada que enseñar. */
export function correccionDe(pregunta: PreguntaVista): CorreccionDePregunta {
  return {
    pregunta: pregunta.id,
    criterios: criteriosMostrados(pregunta.criterios ?? []),
    resultado: pregunta.resultado,
    avisos: ['la_nota_de_la_ia_puede_tener_errores'],
    notaDudosa: pregunta.resultado === 'dudosa',
  };
}

/** El resultado de lo último que entregó la persona (`ultimoVisto`), o el rechazo si no ha entregado nada. */
export function resultadoDelUltimo(entorno: Entorno, situacion: Situacion): Resultado<ResultadoDelExamen> {
  const ultimo = ultimoVisto(situacion);
  return ultimo === undefined ? rechazar(MOTIVO_SIN_ENTREGADOS) : aceptar(resultadoDe(entorno, ultimo));
}

/**
 * El resultado de un examen: `aciertoDelExamen` con el acierto mínimo de `acierto_examen_final`, que se lee en cada
 * uso. Si espera a la IA, nada es definitivo: no está aprobado, no falla ningún objetivo y en el acierto no cuentan
 * las preguntas que aún se corrigen.
 */
export function resultadoDe(entorno: Entorno, visto: Visto): ResultadoDelExamen {
  const minimo = parametroNumerico(entorno.dependencias.leerParametros(), 'acierto_examen_final');
  const { preguntas, corrigiendo } = preguntasDe(visto);
  const corregidas = preguntas.flatMap(({ objetivo, resultado }) =>
    resultado === 'corrigiendo' ? [] : [{ objetivo, resultado }],
  );
  const { aprobado, acierto, objetivosFallados } = aciertoDelExamen(corregidas, minimo);
  // Sin la respuesta ni el enunciado: el resultado dice qué salió de cada pregunta, no lo que se contestó.
  const sinRespuesta = preguntas.map(({ id, objetivo, tipo, resultado }) => ({ id, objetivo, tipo, resultado }));
  return {
    corrigiendo,
    aprobado: aprobado && !corrigiendo,
    acierto,
    preguntas: sinRespuesta,
    objetivosFallados: corrigiendo ? [] : objetivosFallados,
  };
}
