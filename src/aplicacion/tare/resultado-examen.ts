import { enPorcentaje } from '../../dominio/comun/porcentaje.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import type { CriterioCorregido } from '../../dominio/tare/correccion-abierta.ts';
import {
  aciertoDelExamen,
  corregirEntrega,
  type PreguntaCorregida,
  type ResultadoDePregunta as ResultadoDeLaCorreccion,
} from '../../dominio/tare/examen-final.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import { AVISO_NOTA_DE_LA_IA, type AvisoNotaDeLaIa } from '../comun/aviso-nota-de-la-ia.ts';
import { aciertoParaAprobar } from '../comun/parametros.ts';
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
  /** `acierto_examen_final` en porcentaje entero, de 0 a 100: el acierto con el que se aprueba, para los textos de la regla. */
  readonly aciertoParaAprobar: number;
  readonly preguntas: readonly {
    readonly id: string;
    readonly objetivo: string;
    readonly tipo: 'cerrada' | 'abierta';
    readonly resultado: ResultadoDePregunta;
    /** `false`: la persona no la respondió, y su `resultado` es `fallada` (TARE-2.10): «Sin responder», no «Fallada». */
    readonly respondida: boolean;
  }[];
  /** Los objetivos por debajo de `acierto_examen_final` sin las dudosas: dejan de estar dominados (TARE-5). */
  readonly objetivosFallados: readonly string[];
}

/** Lo que tiene en común la corrección de la IA de una respuesta abierta: el examen final y la práctica. */
export interface CorreccionDeCriterios {
  readonly criterios: readonly {
    readonly criterio: string;
    /** La mediana de las correcciones de la IA. */
    readonly nivel: number;
    readonly descriptorNivel: string;
    readonly descriptorNivelMaximo: string;
    /** El nivel que basta en este criterio para acertar la pregunta; sin la propiedad si el criterio no lo tiene. */
    readonly nivelQueBasta?: number;
    readonly justificacion: string;
    /** Las notas de cada pasada, en orden. */
    readonly notas: readonly number[];
  }[];
  readonly avisos: readonly AvisoNotaDeLaIa[];
  readonly notaDudosa: boolean;
}

/** La corrección de una pregunta del examen final: la de `CorreccionDeCriterios` con el id de la pregunta y su `resultado`. */
export interface CorreccionDePregunta extends CorreccionDeCriterios {
  readonly pregunta: string;
  readonly resultado: ResultadoDePregunta;
}

/**
 * La corrección de una pregunta del examen final: la de `CorreccionDePregunta` con su `enunciado` y la `respuesta` de la
 * persona (sin la propiedad si no la respondió). La práctica (`CorreccionDeAbierta`, RECU) comparte con ella `CorreccionDeCriterios`.
 */
export interface CorreccionDelExamen extends CorreccionDePregunta {
  readonly enunciado: string;
  readonly respuesta?: string;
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
 * descriptor, el del nivel más alto, la justificación y, si el criterio lo tiene, el nivel que basta para acertar
 * (`nivelQueBasta`; sin la propiedad si no). La comparten el examen y las preguntas abiertas de la práctica (RECU-7.9).
 */
export function criteriosMostrados(criterios: readonly CriterioCorregido[]): CorreccionDeCriterios['criterios'] {
  return criterios.map((criterio) => ({
    criterio: criterio.criterio,
    nivel: criterio.mediana,
    descriptorNivel: criterio.descriptorDeLaMediana,
    descriptorNivelMaximo: criterio.descriptorDelNivelMasAlto,
    ...sinIndefinidos({ nivelQueBasta: criterio.nivelQueBasta }),
    justificacion: criterio.justificacion,
    notas: criterio.notas,
  }));
}

/**
 * La corrección de una pregunta, tal como la ve la persona, con su `enunciado` y la `respuesta` de la persona (sin la
 * propiedad si no la respondió). Una pregunta sin `criterios` no tiene nada que enseñar.
 */
export function correccionDe(pregunta: PreguntaVista): CorreccionDelExamen {
  return {
    pregunta: pregunta.id,
    enunciado: pregunta.enunciado,
    ...sinIndefinidos({ respuesta: pregunta.respuesta }),
    criterios: criteriosMostrados(pregunta.criterios ?? []),
    resultado: pregunta.resultado,
    avisos: [AVISO_NOTA_DE_LA_IA],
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
 * uso, y que sale también como `aciertoParaAprobar`, en porcentaje entero (0,85 es 85). Si espera a la IA, nada es
 * definitivo: no está aprobado, no falla ningún objetivo y en el acierto no cuentan las preguntas que aún se corrigen.
 * Cada pregunta dice si se respondió (`respondida`) (`respuesta !== undefined`): una sin responder sale `fallada`, pero no es lo
 * mismo que una respondida mal (TARE-2.10).
 */
export function resultadoDe(entorno: Entorno, visto: Visto): ResultadoDelExamen {
  const minimo = aciertoParaAprobar(entorno.dependencias.leerParametros());
  const { preguntas, corrigiendo } = preguntasDe(visto);
  const corregidas = preguntas.flatMap(({ objetivo, resultado }) =>
    resultado === 'corrigiendo' ? [] : [{ objetivo, resultado }],
  );
  const { aprobado, acierto, objetivosFallados } = aciertoDelExamen(corregidas, minimo);
  // Sin la respuesta ni el enunciado: el resultado dice qué salió de cada pregunta, no lo que se contestó.
  const sinRespuesta = preguntas.map(({ id, objetivo, tipo, resultado, respuesta }) => ({
    id,
    objetivo,
    tipo,
    resultado,
    respondida: respuesta !== undefined,
  }));
  return {
    corrigiendo,
    aprobado: aprobado && !corrigiendo,
    acierto,
    aciertoParaAprobar: enPorcentaje(minimo),
    preguntas: sinRespuesta,
    objetivosFallados: corrigiendo ? [] : objetivosFallados,
  };
}
