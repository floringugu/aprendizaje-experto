import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { objetivosPendientes } from '../../dominio/mast/ruta.ts';
import {
  aciertoDelExamen,
  corregirEntrega,
  finDelExamen,
  origenDeLaDuracion,
  type CodigoDeFalta,
  type ExamenComprobado,
  type PreguntaCorregida,
  type PreguntaDelExamen,
} from '../../dominio/tare/examen-final.ts';
import type { CriterioRubrica } from '../comun/contenido.ts';
import { enDominio, type Entorno, type Situacion } from '../comun/estado.ts';
import { parametroNumerico } from '../comun/parametros.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import { aceptar, rechazar, rechazarElCampo, type Resultado } from '../comun/resultado.ts';
import type { ExamenDelDominio, ExamenEnCurso, ExamenEntregado } from './estado-examen.ts';

// El «Examen final» (TARE-2 a TARE-5): lo escribe la IA al dominar todos los objetivos, la aplicación
// comprueba lo que se puede comprobar sin leerlo, y lo corrige: las cerradas solas, las abiertas la IA.
// Aquí están los tipos, las firmas y los casos que no esperan a la IA; `empezarExamenFinal` está en
// `escribir-examen.ts`, y la corrección de las abiertas es de `tare-examen-correccion`.

// --- Lo que devuelve la IA (JSON sin validar; la aplicación lo comprueba) ---------------------------

/** Un examen de modelo que el examen cita: uno del material (`documento`) o uno de internet (`universidad`). */
export interface ModeloCitado {
  readonly documento?: string;
  readonly universidad?: string;
  readonly direccion?: string;
  readonly preguntas_cerradas: number;
  readonly preguntas_abiertas: number;
  readonly minutos?: number;
}

export interface PreguntaCerradaDeLaIa {
  readonly tipo: 'cerrada';
  readonly id: string;
  readonly objetivo: string;
  readonly enunciado: string;
  readonly opciones: readonly string[];
  readonly correcta: string;
}

export interface PreguntaAbiertaDeLaIa {
  readonly tipo: 'abierta';
  readonly id: string;
  readonly objetivo: string;
  readonly enunciado: string;
  readonly rubrica: readonly (CriterioRubrica & { readonly nivel_que_basta?: number })[];
  readonly respuesta_de_referencia?: string;
  readonly ejemplos_por_nivel: readonly { readonly nivel: number; readonly ejemplo: string }[];
}

/** El formato que la IA da al escribir el examen. */
export interface ExamenDeLaIa {
  readonly modelos: readonly ModeloCitado[];
  readonly duracion?: { readonly minutos: number; readonly propuesta_por_la_ia: boolean };
  readonly preguntas: readonly (PreguntaCerradaDeLaIa | PreguntaAbiertaDeLaIa)[];
}

// --- Lo que ve la persona --------------------------------------------------------------------------

/** Por qué la aplicación no presenta un examen de la IA (TARE-2.5, TARE-2.7, TARE-3.3); lo decide el dominio. */
export type { CodigoDeFalta };

export interface OfertaDeExamenFinal {
  readonly ofrecido: boolean;
  /** Si no se ofrece: el examen aparece al dominar todos los objetivos (TARE-2.1). */
  readonly avisos: readonly 'el_examen_aparece_al_dominar_todos_los_objetivos'[];
}

interface PreguntaPresentada {
  readonly id: string;
  readonly objetivo: string;
  readonly tipo: 'cerrada' | 'abierta';
  readonly enunciado: string;
  /** Solo las cerradas. */
  readonly opciones: readonly string[];
}

/** Lo que la persona ve al empezar: sin la respuesta correcta ni la rúbrica oculta. */
export interface ExamenPresentado {
  readonly preguntas: readonly PreguntaPresentada[];
  readonly modelos: readonly {
    readonly documento?: string;
    readonly universidad?: string;
    readonly direccion?: string;
  }[];
  readonly duracion: {
    readonly minutos: number;
    /** De dónde sale: de los modelos (`documento` dice de cuál) o propuesta por la IA para `preguntas` preguntas. */
    readonly origen: 'modelo' | 'ia';
    readonly documento?: string;
    readonly preguntas?: number;
  };
  /** Instante en que la persona empezó, ISO 8601: desde ahí cuenta el tiempo (TARE-2.10). */
  readonly empezadoEn: string;
}

export type ResultadoDeEmpezar =
  | { readonly presentado: true; readonly examen: ExamenPresentado }
  | {
      readonly presentado: false;
      readonly faltas: readonly {
        readonly codigo: CodigoDeFalta;
        readonly objetivo?: string;
        readonly pregunta?: string;
      }[];
      /** Sin modelos se ofrece subir un examen al material (TARE-2.5); si no, pedir otro a la IA (TARE-2.7). */
      readonly ofrece: 'pedirlo_otra_vez' | 'subir_examen_al_material';
    };

/** El examen en curso, o ya entregado: por tiempo agotado se entrega solo, y se ve al reabrir (TARE-2.10). */
export type EstadoDelExamen =
  | { readonly entregado: false; readonly examen: ExamenPresentado }
  | { readonly entregado: true; readonly respuestas: number; readonly sinResponder: number };

export type ResultadoDePregunta = 'acertada' | 'fallada' | 'dudosa';

export interface ResultadoDelExamen {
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
 * Un examen ya corregido que las pruebas siembran (ver `registrarExamenEntregado`). Su fecha es la del reloj
 * en ese momento: las pruebas lo ponen antes, y los intentos de después son «posteriores al examen» (TARE-5).
 */
export interface PeticionDeExamenEntregado {
  readonly dominio: string;
  readonly preguntas: readonly {
    readonly id: string;
    readonly objetivo: string;
    readonly enunciado: string;
    readonly resultado: ResultadoDePregunta;
  }[];
}

export interface CasosDeExamenFinal {
  /** Si el dominio ofrece el «Examen final»: solo con todos los objetivos dominados (TARE-2.1, TARE-2.2, TARE-5.1). */
  consultarOfertaExamenFinal(peticion: PeticionDominio): Resultado<OfertaDeExamenFinal>;
  /**
   * Pide el examen a la IA (con los modelos del material o de internet), lo comprueba y lo presenta, o dice
   * qué le falta (TARE-2.3 a TARE-2.9, TARE-3.3). El tiempo cuenta desde ahora.
   */
  empezarExamenFinal(peticion: PeticionDominio): Promise<Resultado<ResultadoDeEmpezar>>;
  /** El examen en curso; si se acabó el tiempo, ya está entregado con lo que había (TARE-2.10). */
  consultarExamenFinal(peticion: PeticionDominio): Resultado<EstadoDelExamen>;
  responderPreguntaDelExamen(peticion: {
    readonly dominio: string;
    readonly pregunta: string;
    readonly respuesta: string;
  }): Resultado<null>;
  /** Entrega el examen: corrige las cerradas solas y las abiertas con la IA, tres veces cada una (TARE-4). */
  entregarExamenFinal(peticion: PeticionDominio): Promise<Resultado<ResultadoDelExamen>>;
  /** El resultado del último examen entregado; se rechaza si la persona aún no ha entregado ninguno. */
  consultarResultadoExamenFinal(peticion: PeticionDominio): Resultado<ResultadoDelExamen>;
  consultarCorreccionDePregunta(peticion: {
    readonly dominio: string;
    readonly pregunta: string;
  }): Resultado<CorreccionDePregunta>;
  /**
   * Solo la llaman las pruebas: deja un examen ya corregido, sin pasar por la IA, entregado ahora. Las
   * consecuencias de TARE-5 (los objetivos fallados dejan de estar dominados) son de `tare-examen-correccion`.
   */
  registrarExamenEntregado(peticion: PeticionDeExamenEntregado): Resultado<ResultadoDelExamen>;
}

// --- Los casos ------------------------------------------------------------------------------------------

/**
 * Los casos del examen que no esperan a la IA. Todos, antes de nada, entregan el examen en curso si ya se acabó su
 * tiempo (`entregarSiSeAcabo`): así el tiempo corre con la aplicación cerrada (TARE-2.10).
 * - `consultarOfertaExamenFinal`: ofrecido si `todosDominados`; si no, con el aviso.
 * - `consultarExamenFinal`: el examen en curso, presentado (`presentar`); si no hay, el último entregado, con
 *   `respuestas` (las preguntas con respuesta) y `sinResponder`; si no hay ninguno, rechaza.
 * - `responderPreguntaDelExamen`: guarda la respuesta. Rechaza si no hay examen en curso o la pregunta no es suya.
 * - `entregarExamenFinal`: entrega el examen en curso (`entregar`) y da su resultado; rechaza si no hay ninguno.
 * - `consultarResultadoExamenFinal`: el resultado del último entregado; rechaza si no hay ninguno.
 * - `registrarExamenEntregado`: añade el examen sembrado como entregado ahora, con sus preguntas como cerradas
 *   respondidas, y da su resultado. No aplica TARE-5 (es de `tare-examen-correccion`).
 * El resultado (`resultadoDe`) usa `aciertoDelExamen` con el parámetro `acierto_examen_final`. Todos rechazan,
 * como `enDominio`, un dominio que no existe.
 */
export function crearCasosDeExamenFinal(
  entorno: Entorno,
): Omit<CasosDeExamenFinal, 'empezarExamenFinal' | 'consultarCorreccionDePregunta'> {
  return {
    consultarOfertaExamenFinal: (peticion) => consultarOferta(entorno, peticion),
    consultarExamenFinal: (peticion) => consultarExamen(entorno, peticion),
    responderPreguntaDelExamen: (peticion) => responderPregunta(entorno, peticion),
    // Corregir las abiertas con la IA será asíncrono (`tare-examen-correccion`): la firma ya lo es.
    entregarExamenFinal: (peticion) => Promise.resolve(entregarExamen(entorno, peticion)),
    consultarResultadoExamenFinal: (peticion) => consultarResultado(entorno, peticion),
    registrarExamenEntregado: (peticion) => sembrarExamen(entorno, peticion),
  };
}

const MOTIVO_SIN_EXAMEN_EN_CURSO = 'No hay ningún examen final en curso: empieza uno desde el dominio.';
const MOTIVO_SIN_EXAMEN = 'Aún no has empezado ningún examen final.';
const MOTIVO_SIN_ENTREGADOS = 'Aún no has entregado ningún examen final.';
// Lo que se guarda como respuesta de una pregunta sembrada: no tiene texto, pero cuenta como respondida.
const RESPUESTA_SEMBRADA = '';

/** Como `enDominio`, y antes de `caso` entrega el examen en curso si ya se acabó su tiempo (TARE-2.10). */
function alDia<T>(entorno: Entorno, dominio: string, caso: (situacion: Situacion) => Resultado<T>): Resultado<T> {
  return enDominio(entorno, dominio, (situacion) => {
    entregarSiSeAcabo(entorno, situacion);
    return caso(situacion);
  });
}

/** Si la persona domina todos los objetivos del dominio: entonces se ofrece el examen (TARE-2.1, TARE-2.2). */
export function todosDominados(situacion: Situacion): boolean {
  const ids = situacion.contenido.objetivos.map((objetivo) => objetivo.id);
  // Es la misma cuenta con la que `criterio-dominio.ts` pasa a la fase avanzada.
  return objetivosPendientes(ids, situacion.estado.avance.dominados).length === 0;
}

/** Si el examen en curso ya llegó a su fin (`finDelExamen`, incluido), lo entrega con lo respondido (`entregar`). */
export function entregarSiSeAcabo(entorno: Entorno, situacion: Situacion): void {
  const { enCurso } = situacion.estado.examen;
  if (enCurso === undefined) return;
  const fin = finDelExamen(enCurso.examen, enCurso.empezadoEn);
  // En el mismo instante del fin ya no hay tiempo: `>=`, no `>`.
  if (entorno.dependencias.reloj.ahora().getTime() >= fin.getTime()) {
    entregar(entorno, situacion.estado.examen, enCurso);
  }
}

/** Corrige el examen en curso con `corregirEntrega` y lo pasa a los entregados con la fecha del reloj. */
function entregar(entorno: Entorno, examen: ExamenDelDominio, enCurso: ExamenEnCurso): void {
  const preguntas = corregirEntrega(enCurso.examen, enCurso.respuestas);
  examen.entregar({ entregadoEn: entorno.dependencias.reloj.ahora(), preguntas });
}

function consultarOferta(entorno: Entorno, peticion: PeticionDominio): Resultado<OfertaDeExamenFinal> {
  return alDia(entorno, peticion.dominio, (situacion) =>
    aceptar<OfertaDeExamenFinal>(
      todosDominados(situacion)
        ? { ofrecido: true, avisos: [] }
        : { ofrecido: false, avisos: ['el_examen_aparece_al_dominar_todos_los_objetivos'] },
    ),
  );
}

function consultarExamen(entorno: Entorno, peticion: PeticionDominio): Resultado<EstadoDelExamen> {
  return alDia(entorno, peticion.dominio, ({ estado }) => {
    const { enCurso, entregados } = estado.examen;
    if (enCurso !== undefined) {
      return aceptar<EstadoDelExamen>({ entregado: false, examen: presentar(enCurso.examen, enCurso.empezadoEn) });
    }
    const ultimo = entregados.at(-1);
    if (ultimo === undefined) {
      return rechazar(MOTIVO_SIN_EXAMEN);
    }
    const respuestas = ultimo.preguntas.filter((pregunta) => pregunta.respuesta !== undefined).length;
    return aceptar<EstadoDelExamen>({
      entregado: true,
      respuestas,
      sinResponder: ultimo.preguntas.length - respuestas,
    });
  });
}

function responderPregunta(
  entorno: Entorno,
  peticion: { readonly dominio: string; readonly pregunta: string; readonly respuesta: string },
): Resultado<null> {
  return alDia(entorno, peticion.dominio, ({ estado }) => {
    const { enCurso } = estado.examen;
    if (enCurso === undefined) {
      return rechazar(MOTIVO_SIN_EXAMEN_EN_CURSO);
    }
    if (!enCurso.examen.preguntas.some((pregunta) => pregunta.id === peticion.pregunta)) {
      return rechazarElCampo('pregunta', `La pregunta «${peticion.pregunta}» no es del examen en curso.`);
    }
    estado.examen.responder(peticion.pregunta, peticion.respuesta);
    return aceptar(null);
  });
}

function entregarExamen(entorno: Entorno, peticion: PeticionDominio): Resultado<ResultadoDelExamen> {
  return alDia(entorno, peticion.dominio, (situacion) => {
    const { examen } = situacion.estado;
    if (examen.enCurso === undefined) {
      return rechazar(MOTIVO_SIN_EXAMEN_EN_CURSO);
    }
    entregar(entorno, examen, examen.enCurso);
    return resultadoDelUltimo(entorno, situacion);
  });
}

function consultarResultado(entorno: Entorno, peticion: PeticionDominio): Resultado<ResultadoDelExamen> {
  return alDia(entorno, peticion.dominio, (situacion) => resultadoDelUltimo(entorno, situacion));
}

/** TARE-5 no se aplica aquí: es de `tare-examen-correccion`. Las preguntas pasan a cerradas respondidas, entregadas ahora. */
function sembrarExamen(entorno: Entorno, peticion: PeticionDeExamenEntregado): Resultado<ResultadoDelExamen> {
  return alDia(entorno, peticion.dominio, (situacion) => {
    const preguntas = peticion.preguntas.map(({ id, objetivo, enunciado, resultado }): PreguntaCorregida => ({
      id,
      objetivo,
      tipo: 'cerrada',
      enunciado,
      respuesta: RESPUESTA_SEMBRADA,
      resultado,
    }));
    situacion.estado.examen.registrar({ entregadoEn: entorno.dependencias.reloj.ahora(), preguntas });
    return resultadoDelUltimo(entorno, situacion);
  });
}

/** El resultado del último examen entregado, o el rechazo si la persona no ha entregado ninguno. */
function resultadoDelUltimo(entorno: Entorno, situacion: Situacion): Resultado<ResultadoDelExamen> {
  const ultimo = situacion.estado.examen.entregados.at(-1);
  return ultimo === undefined ? rechazar(MOTIVO_SIN_ENTREGADOS) : aceptar(resultadoDe(entorno, ultimo));
}

/** El resultado de un examen: `aciertoDelExamen` con el acierto mínimo de `acierto_examen_final`, que se lee en cada uso. */
function resultadoDe(entorno: Entorno, entregado: ExamenEntregado): ResultadoDelExamen {
  const minimo = parametroNumerico(entorno.dependencias.leerParametros(), 'acierto_examen_final');
  const { aprobado, acierto, objetivosFallados } = aciertoDelExamen(entregado.preguntas, minimo);
  // Sin la respuesta ni el enunciado: el resultado dice qué salió de cada pregunta, no lo que se contestó.
  const preguntas = entregado.preguntas.map(({ id, objetivo, tipo, resultado }) => ({ id, objetivo, tipo, resultado }));
  return { aprobado, acierto, preguntas, objetivosFallados };
}

/**
 * Lo que ve la persona: cada pregunta con sus `opciones` (vacías en las abiertas), sin `correcta` ni rúbrica; los
 * modelos con solo `documento`, `universidad` y `direccion` (los que tengan); la duración con su origen
 * (`origenDeLaDuracion`); y `empezadoEn` en ISO 8601.
 */
export function presentar(examen: ExamenComprobado, empezadoEn: Date): ExamenPresentado {
  return {
    preguntas: examen.preguntas.map(presentarPregunta),
    modelos: examen.modelos.map(({ documento, universidad, direccion }) =>
      sinIndefinidos({ documento, universidad, direccion }),
    ),
    duracion: presentarDuracion(examen),
    empezadoEn: empezadoEn.toISOString(),
  };
}

function presentarPregunta(pregunta: PreguntaDelExamen): PreguntaPresentada {
  const { id, objetivo, tipo, enunciado } = pregunta;
  return { id, objetivo, tipo, enunciado, opciones: pregunta.tipo === 'cerrada' ? pregunta.opciones : [] };
}

/** Los minutos del examen y de dónde salen: de un modelo (con su `documento`, si lo tiene) o propuestos por la IA. */
function presentarDuracion(examen: ExamenComprobado): ExamenPresentado['duracion'] {
  const { minutos } = examen.duracion;
  const duracion = origenDeLaDuracion(examen);
  if (duracion.origen === 'ia') {
    return { minutos, origen: 'ia', preguntas: duracion.preguntas };
  }
  // La universidad de un modelo de internet va en `modelos`; aquí solo se dice qué documento marca la duración.
  return { minutos, origen: 'modelo', ...sinIndefinidos({ documento: duracion.documento }) };
}
