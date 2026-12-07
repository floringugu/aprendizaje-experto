import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { objetivosPendientes } from '../../dominio/mast/ruta.ts';
import {
  origenDeLaDuracion,
  type CodigoDeFalta,
  type ExamenComprobado,
  type PreguntaCorregida,
  type PreguntaDelExamen,
  type ResultadoDePregunta as ResultadoDeLaCorreccion,
} from '../../dominio/tare/examen-final.ts';
import type { CriterioRubrica } from '../comun/contenido.ts';
import type { Entorno, Situacion } from '../comun/estado.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import { aceptar, rechazar, rechazarElCampo, type Resultado } from '../comun/resultado.ts';
import {
  alDia,
  corregirPendiente,
  devolverAPractica,
  entregarExamen,
  entregarSiSeAcabo,
  MOTIVO_SIN_EXAMEN_EN_CURSO,
} from './entregar-examen.ts';
import {
  correccionDe,
  MOTIVO_SIN_ENTREGADOS,
  preguntasDe,
  resultadoDe,
  resultadoDelUltimo,
  ultimoVisto,
  type CorreccionDePregunta,
  type CorreccionDelExamen,
  type ResultadoDelExamen,
  type ResultadoDePregunta,
} from './resultado-examen.ts';

// El «Examen final» (TARE-2 a TARE-5): lo escribe la IA al dominar todos los objetivos, la aplicación
// comprueba lo que se puede comprobar sin leerlo, y lo corrige: las cerradas solas, las abiertas la IA.
// Aquí están los tipos del contrato y los casos de consulta; `empezarExamenFinal` está en `escribir-examen.ts`, pedir
// la corrección de las abiertas a la IA, en `corregir-examen.ts`, entregar y corregir lo pendiente, en
// `entregar-examen.ts`, y el resultado y la corrección de lo entregado, en `resultado-examen.ts`: este fichero no
// cabe entero en el límite de líneas. Los tipos y `entregarSiSeAcabo` se siguen importando de aquí.
export type { CorreccionDePregunta, CorreccionDelExamen, ResultadoDelExamen, ResultadoDePregunta };
export { entregarSiSeAcabo };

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
  /** Lo que la persona lleva respondido; sin la propiedad si no la ha respondido. */
  readonly respuesta?: string;
}

/** Una falta del examen de la IA, con lo que dicen sus líneas (TARE-2.7): `Falta` del dominio con la fecha en AAAA-MM-DD. */
export interface FaltaPresentada {
  readonly codigo: CodigoDeFalta;
  readonly objetivo?: string;
  readonly pregunta?: string;
  /** Solo `abiertas_fuera_de_proporcion`: las abiertas que tiene y entre cuántas debería tener. */
  readonly abiertas?: number;
  readonly minimo?: number;
  readonly maximo?: number;
  /** Solo `repite_enunciado_de_examen_anterior`: el día, AAAA-MM-DD (UTC), del examen más reciente con ese enunciado. */
  readonly examenDel?: string;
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
      readonly faltas: readonly FaltaPresentada[];
      /** Sin modelos se ofrece subir un examen al material (TARE-2.5); si no, pedir otro a la IA (TARE-2.7). */
      readonly ofrece: 'pedirlo_otra_vez' | 'subir_examen_al_material';
    };

/**
 * El examen en curso, o ya entregado: por tiempo agotado se entrega solo, y se ve al reabrir (TARE-2.10). `corrigiendo`:
 * se entregó por tiempo y sus abiertas respondidas esperan a la IA (`corregirExamenFinalPendiente`).
 */
export type EstadoDelExamen =
  | { readonly entregado: false; readonly examen: ExamenPresentado }
  | {
      readonly entregado: true;
      readonly respuestas: number;
      readonly sinResponder: number;
      readonly corrigiendo: boolean;
    };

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
    readonly resultado: ResultadoDeLaCorreccion;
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
  /**
   * Corrige con la IA las abiertas respondidas del examen que se entregó solo al acabarse el tiempo, como
   * `entregarExamenFinal`. Lo llaman las pantallas al abrir la aplicación (TARE-2.10).
   */
  corregirExamenFinalPendiente(peticion: PeticionDominio): Promise<Resultado<null>>;
  /** El resultado del último examen entregado; se rechaza si la persona aún no ha entregado ninguno. */
  consultarResultadoExamenFinal(peticion: PeticionDominio): Resultado<ResultadoDelExamen>;
  consultarCorreccionDePregunta(peticion: {
    readonly dominio: string;
    readonly pregunta: string;
  }): Resultado<CorreccionDelExamen>;
  /**
   * Solo la llaman las pruebas: deja un examen ya corregido, sin pasar por la IA, entregado ahora, con las
   * consecuencias de TARE-5 (los objetivos fallados dejan de estar dominados).
   */
  registrarExamenEntregado(peticion: PeticionDeExamenEntregado): Resultado<ResultadoDelExamen>;
}

// --- Los casos ------------------------------------------------------------------------------------------

/**
 * Los casos del examen, salvo `empezarExamenFinal` (`escribir-examen.ts`). Todos, antes de nada, entregan el examen en
 * curso si ya se acabó su tiempo (`entregarSiSeAcabo`): así el tiempo corre con la aplicación cerrada (TARE-2.10).
 * - `consultarOfertaExamenFinal`: ofrecido si `todosDominados`; si no, con el aviso.
 * - `consultarExamenFinal`: el examen en curso, presentado (`presentar`, con las respuestas que lleva); si no hay, el último entregado (el por
 *   corregir, si lo hay: `ultimoVisto`), con `respuestas` (las preguntas con respuesta), `sinResponder` y
 *   `corrigiendo`; si no hay ninguno, rechaza.
 * - `responderPreguntaDelExamen`: guarda la respuesta. Rechaza si no hay examen en curso o la pregunta no es suya.
 * - `entregarExamenFinal`: rechaza si no hay examen en curso. Si lo hay, toma el instante del reloj, corrige las
 *   abiertas con la IA (`corregirAbiertas`, con `correcciones_por_pregunta_abierta` y `diferencia_maxima_nota_dudosa`;
 *   si `leerIaDeExamenes` da `undefined`, ninguna se corrige), y después, si ese mismo examen sigue en curso, lo
 *   entrega (`entregar`) con la fecha tomada al principio y da su resultado. Si mientras esperaba a la IA el examen
 *   dejó de estar en curso (otra entrega, o se acabó el tiempo: `entregarSiSeAcabo`), no lo toca y da el resultado
 *   del último (`ultimoVisto`).
 * - `corregirExamenFinalPendiente`: si no hay examen por corregir, acepta `null` y no hace nada. Si lo hay, corrige sus
 *   abiertas como `entregarExamenFinal` (`corregirAbiertas`, o ninguna sin IA) y después, si ese mismo examen
 *   (`===`) sigue por corregir, lo corrige con `corregirEntrega` (`estado.examen.corregir`, con su `entregadoEn`) y
 *   aplica TARE-5 (`devolverAPractica`). Si otra llamada ya lo corrigió, no hace nada. Acepta `null`.
 * - `consultarResultadoExamenFinal`: el resultado del último (`ultimoVisto`); rechaza si no hay ninguno.
 * - `consultarCorreccionDePregunta`: la corrección de la pregunta en el último (`consultarCorreccion`).
 * - `registrarExamenEntregado`: añade el examen sembrado como entregado ahora, con sus preguntas como cerradas
 *   respondidas, aplica TARE-5 (`devolverAPractica`) y da su resultado.
 * El resultado (`resultadoDe`) usa `aciertoDelExamen` con el parámetro `acierto_examen_final`; el de un examen por
 * corregir sale de `preguntasPorCorregir`, con `corrigiendo` y nada definitivo. Todos rechazan,
 * como `enDominio`, un dominio que no existe.
 */
export function crearCasosDeExamenFinal(entorno: Entorno): Omit<CasosDeExamenFinal, 'empezarExamenFinal'> {
  return {
    consultarOfertaExamenFinal: (peticion) => consultarOferta(entorno, peticion),
    consultarExamenFinal: (peticion) => consultarExamen(entorno, peticion),
    responderPreguntaDelExamen: (peticion) => responderPregunta(entorno, peticion),
    entregarExamenFinal: (peticion) => entregarExamen(entorno, peticion),
    corregirExamenFinalPendiente: (peticion) => corregirPendiente(entorno, peticion),
    consultarResultadoExamenFinal: (peticion) => consultarResultado(entorno, peticion),
    consultarCorreccionDePregunta: (peticion) => consultarCorreccion(entorno, peticion),
    registrarExamenEntregado: (peticion) => sembrarExamen(entorno, peticion),
  };
}

const MOTIVO_SIN_EXAMEN = 'Aún no has empezado ningún examen final.';
// Lo que se guarda como respuesta de una pregunta sembrada: no tiene texto, pero cuenta como respondida.
const RESPUESTA_SEMBRADA = '';

/** Si la persona domina todos los objetivos del dominio: entonces se ofrece el examen (TARE-2.1, TARE-2.2). */
export function todosDominados(situacion: Situacion): boolean {
  const ids = situacion.contenido.objetivos.map((objetivo) => objetivo.id);
  // Es la misma cuenta con la que `criterio-dominio.ts` pasa a la fase avanzada.
  return objetivosPendientes(ids, situacion.estado.avance.dominados).length === 0;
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
  return alDia(entorno, peticion.dominio, (situacion) => {
    const { enCurso } = situacion.estado.examen;
    if (enCurso !== undefined) {
      return aceptar<EstadoDelExamen>({
        entregado: false,
        examen: presentar(enCurso.examen, enCurso.empezadoEn, enCurso.respuestas),
      });
    }
    const ultimo = ultimoVisto(situacion);
    if (ultimo === undefined) {
      return rechazar(MOTIVO_SIN_EXAMEN);
    }
    const { preguntas, corrigiendo } = preguntasDe(ultimo);
    const respuestas = preguntas.filter((pregunta) => pregunta.respuesta !== undefined).length;
    return aceptar<EstadoDelExamen>({
      entregado: true,
      respuestas,
      sinResponder: preguntas.length - respuestas,
      corrigiendo,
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

function consultarResultado(entorno: Entorno, peticion: PeticionDominio): Resultado<ResultadoDelExamen> {
  return alDia(entorno, peticion.dominio, (situacion) => resultadoDelUltimo(entorno, situacion));
}

/**
 * La corrección de `peticion.pregunta` en lo último que entregó la persona (TARE-4.5): su `enunciado`, la `respuesta`
 * de la persona (sin la propiedad si no la respondió), cada criterio de sus `criterios` con `nivel` = la mediana, los
 * dos descriptores, el `nivelQueBasta` (si el criterio lo tiene), la justificación y las `notas`; su `resultado`,
 * `notaDudosa` (si es `dudosa`) y siempre el aviso `la_nota_de_la_ia_puede_tener_errores`. Una cerrada o una abierta
 * sin corregir dan `criterios` vacío. En un examen por corregir (`ultimoVisto`), una abierta respondida sale con
 * `criterios` vacío y `corrigiendo`. Rechaza si no hay ningún entregado ni por corregir, o si la pregunta no es suya.
 */
function consultarCorreccion(
  entorno: Entorno,
  peticion: { readonly dominio: string; readonly pregunta: string },
): Resultado<CorreccionDelExamen> {
  return alDia(entorno, peticion.dominio, (situacion) => {
    const ultimo = ultimoVisto(situacion);
    if (ultimo === undefined) {
      return rechazar(MOTIVO_SIN_ENTREGADOS);
    }
    const pregunta = preguntasDe(ultimo).preguntas.find(({ id }) => id === peticion.pregunta);
    if (pregunta === undefined) {
      return rechazarElCampo('pregunta', `La pregunta «${peticion.pregunta}» no es del último examen entregado.`);
    }
    return aceptar(correccionDe(pregunta));
  });
}

/** Las preguntas pasan a cerradas respondidas, entregadas ahora; después, TARE-5 (`devolverAPractica`). */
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
    const entregado = { entregadoEn: entorno.dependencias.reloj.ahora(), preguntas };
    situacion.estado.examen.registrar(entregado);
    devolverAPractica(entorno, situacion, entregado);
    // El resultado es el del examen sembrado, no el de un examen por corregir que pudiera haber.
    return aceptar(resultadoDe(entorno, { entregado }));
  });
}

/**
 * Lo que ve la persona: cada pregunta con sus `opciones` (vacías en las abiertas), sin `correcta` ni rúbrica, y con
 * su `respuesta` si hay una en `respuestas` (las del examen en curso; sin la propiedad si no); los modelos con solo
 * `documento`, `universidad` y `direccion` (los que tengan); la duración con su origen (`origenDeLaDuracion`); y
 * `empezadoEn` en ISO 8601. Un examen recién empezado se presenta con `respuestas` vacío.
 */
export function presentar(
  examen: ExamenComprobado,
  empezadoEn: Date,
  respuestas: ReadonlyMap<string, string>,
): ExamenPresentado {
  return {
    preguntas: examen.preguntas.map((pregunta) => presentarPregunta(pregunta, respuestas.get(pregunta.id))),
    modelos: examen.modelos.map(({ documento, universidad, direccion }) =>
      sinIndefinidos({ documento, universidad, direccion }),
    ),
    duracion: presentarDuracion(examen),
    empezadoEn: empezadoEn.toISOString(),
  };
}

/** Una pregunta como la ve la persona; `respuesta` es lo que lleva respondido, o `undefined` si nada. */
function presentarPregunta(pregunta: PreguntaDelExamen, respuesta: string | undefined): PreguntaPresentada {
  const { id, objetivo, tipo, enunciado } = pregunta;
  return {
    id,
    objetivo,
    tipo,
    enunciado,
    opciones: pregunta.tipo === 'cerrada' ? pregunta.opciones : [],
    ...sinIndefinidos({ respuesta }),
  };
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
