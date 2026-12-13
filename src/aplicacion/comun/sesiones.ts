import type { OrigenDelIntento } from '../../dominio/cali/intentos.ts';
import type { FalloNumerico } from '../../dominio/recu/correccion.ts';
import type { ClaseDeRespuesta } from '../../dominio/recu/reintentos.ts';
import type { Fuente } from './contenido.ts';
import type { PeticionDominio } from './peticiones.ts';
import type { Resultado } from './resultado.ts';

/**
 * De dónde sale una respuesta. Es la columna `contexto` de respuestas.csv (INST-1.3). La respuesta a
 * un ítem reservado se registra siempre como `transferencia`, se haya presentado donde se haya
 * presentado (MAST-8.4, INTE-5.4). `exploracion` (AYUD-5) y `prepregunta` (AYUD-8) se responden antes
 * de la instrucción y no son intentos del ítem para el dominio (MAST-1.4 a 1.7). `reintento` es la
 * vuelta, en la misma sesión, de un ítem que aún no está cerrado en ella (RECU-6): no pide confianza.
 * `experimento_estudio` y `experimento_prueba` son los de los experimentos de CALI-12 y CALI-13.
 */
export type ContextoRespuesta =
  | 'diagnostico'
  | 'practica'
  | 'repaso'
  | 'intercalado'
  | 'retencion'
  | 'exploracion'
  | 'prepregunta'
  | 'transferencia'
  | 'reintento'
  | 'experimento_estudio'
  | 'experimento_prueba';

/** Lo que hace un contexto: es lo único que decide cómo cuenta una respuesta registrada con él. */
interface QueHaceElContexto {
  /**
   * Si el intento es del ítem para el dominio. No lo son los de antes de la instrucción (MAST-1.4 a 1.7)
   * ni los reintentos, porque la persona ya ha visto la respuesta (MAST-1.8, MAST-4.2): no cuentan para
   * el último intento de cada ítem.
   */
  readonly intentoDelItem: boolean;
  /**
   * Cómo cuenta para la cola de la sesión en curso; `undefined` si no cuenta y el ítem sigue pendiente de
   * su primer intento. La exploración y las prepreguntas salen de la cola sin volver (`previa`). El de un reservado es siempre `transferencia`, y no vuelve (@RECU-6.8).
   */
  readonly clase: ClaseDeRespuesta | undefined;
  /**
   * Si el intento programa el siguiente repaso del ítem (PLAN). Solo lo programa el primer intento de cada
   * sesión: el reintento no (@PLAN-1.5, @PLAN-2.3, @PLAN-3.4). Tampoco lo que no es intento del ítem, ni un
   * reservado, que nunca se repasa (@MAST-8.1), ni los experimentos.
   */
  readonly programaRepaso: boolean;
  /**
   * Cómo entra una respuesta en el bucle semanal (D-BUCL-9): `intento` cuenta en el acierto del paso 1, en la
   * calibración del paso 2 y en el ajuste del paso 3; `exploracion`, `prepregunta` y `reintento` los leen la
   * calibración (CALI-2.3) y, los dos primeros, el ajuste (AYUD-5.6, AYUD-8.12); `undefined` si no entra en
   * ninguno: los intentos de los experimentos no cuentan en ninguna otra pantalla (CALI-12, CALI-13).
   */
  readonly origenEnElBucle: OrigenDelIntento | undefined;
}

/**
 * Qué hace cada contexto, en un solo sitio (D36). Al ser un `Record`, un contexto nuevo no compila hasta
 * que diga qué hace. Que un reservado se registre como `transferencia` no es del contexto sino del ítem, y
 * lo decide `respuestas.ts`. Los dos de los experimentos no son intentos del ítem
 * (no cuentan para el dominio, la fase, la ayuda ni las pantallas de calibración: CALI-12), ni cuentan para la
 * sesión ni programan repasos.
 */
export const QUE_HACE_CADA_CONTEXTO: Readonly<Record<ContextoRespuesta, QueHaceElContexto>> = {
  diagnostico: { intentoDelItem: true, clase: 'mide', programaRepaso: true, origenEnElBucle: 'intento' },
  practica: { intentoDelItem: true, clase: 'ensena', programaRepaso: true, origenEnElBucle: 'intento' },
  repaso: { intentoDelItem: true, clase: 'ensena', programaRepaso: true, origenEnElBucle: 'intento' },
  intercalado: { intentoDelItem: true, clase: 'ensena', programaRepaso: true, origenEnElBucle: 'intento' },
  retencion: { intentoDelItem: true, clase: 'mide', programaRepaso: true, origenEnElBucle: 'intento' },
  transferencia: { intentoDelItem: true, clase: 'mide', programaRepaso: false, origenEnElBucle: 'intento' },
  exploracion: { intentoDelItem: false, clase: 'previa', programaRepaso: false, origenEnElBucle: 'exploracion' },
  prepregunta: { intentoDelItem: false, clase: 'previa', programaRepaso: false, origenEnElBucle: 'prepregunta' },
  reintento: { intentoDelItem: false, clase: 'reintento', programaRepaso: false, origenEnElBucle: 'reintento' },
  experimento_estudio: { intentoDelItem: false, clase: undefined, programaRepaso: false, origenEnElBucle: undefined },
  experimento_prueba: { intentoDelItem: false, clase: undefined, programaRepaso: false, origenEnElBucle: undefined },
};

type TipoSesion = 'diagnostico' | 'practica' | 'repaso' | 'retencion';

/** Lo que se puede hacer con un ítem presentado: ni ver la respuesta ni darlo por sabido (RECU-1.2). */
export type AccionDeItem = 'responder';

export interface ItemPresentado {
  readonly id: string;
  readonly enunciado: string;
  /** Solo en los ítems en que se elige entre opciones. */
  readonly opciones?: readonly string[];
  /**
   * Solo en los ítems numéricos, que no llevan `opciones`: qué escribe la persona. `numero_con_unidad` si
   * el ítem tiene unidades y `numero` si no (RECU-4.2, RECU-5.8).
   */
  readonly entrada?: 'numero_con_unidad' | 'numero';
  /** Ausentes cuando mostrarlos daría una pista del tipo de problema (DIAG-1.3, INTE-3.1). */
  readonly objetivo?: string;
  readonly categoria?: string;
  /** Lo único que la persona puede hacer con el ítem antes de responder (RECU-1.2). */
  readonly acciones: readonly AccionDeItem[];
}

export interface EjemploPresentado {
  readonly id: string;
  readonly objetivo: string;
  /** El nombre y el icono con que se enseña el objetivo, no su id (PANT-14.1): los de `nombresDeLosObjetivos` de MATE. */
  readonly nombre: string;
  readonly icono: string;
  /** Solo los pasos que no se han retirado (AYUD-1.2). */
  readonly pasos: readonly string[];
  /** Instrucciones de autoexplicación que se le muestran; vacío por defecto (AYUD-3.1). */
  readonly instruccionesAutoexplicacion: readonly string[];
  /**
   * El SVG del ejemplo, para mostrarlo junto a sus pasos (AYUD-7.2). Ausente si el ejemplo no tiene
   * diagrama y también si tiene pasos retirados: daría el paso retirado (AYUD-7.3).
   */
  readonly diagrama?: string;
  /**
   * De dónde sale el ejemplo en el material de la persona, si se redactó a partir de él; la pantalla la usa
   * para «Ver en tu documento». Ausente en el contenido escrito a mano, que no la lleva.
   */
  readonly fuente?: Fuente;
}

/** La instrucción de un objetivo, que se muestra en su primera sesión y no mientras se responde (AYUD-4). */
export interface InstruccionPresentada {
  readonly objetivo: string;
  /** El nombre y el icono con que se enseña el objetivo, no su id (PANT-14.1): los de `nombresDeLosObjetivos` de MATE. */
  readonly nombre: string;
  readonly icono: string;
  readonly texto: string;
  /** El SVG del objetivo, para mostrarlo junto a su texto (AYUD-7.1); ausente si no tiene diagrama. */
  readonly diagrama?: string;
  /** Lo que dice el diagrama a quien no lo ve: «Diagrama de la instrucción de <nombre>» (PANT-14.1). Solo se usa con `diagrama`. */
  readonly descripcionDelDiagrama: string;
  /** De dónde sale la instrucción en el material de la persona; ausente en el contenido escrito a mano. */
  readonly fuente?: Fuente;
}

/**
 * Qué es un ítem antes de la instrucción de un objetivo nuevo: `exploracion` es su problema de
 * exploración (AYUD-5) y `prepregunta`, cada uno de sus hechos con opciones (AYUD-8). Se responden con
 * el contexto del mismo nombre.
 */
export type PapelPrevioALaInstruccion = 'exploracion' | 'prepregunta';

export type ElementoSesion =
  /**
   * `reintento`: el ítem vuelve en esta sesión y se presenta y se responde con el contexto `reintento` (RECU-6).
   * `previo`: es la exploración o una prepregunta de la primera sesión de un objetivo nuevo (AYUD-5, AYUD-8).
   */
  | {
      readonly tipo: 'item';
      readonly item: ItemPresentado;
      readonly reintento?: true;
      readonly previo?: PapelPrevioALaInstruccion;
    }
  | { readonly tipo: 'ejemplo'; readonly ejemplo: EjemploPresentado }
  /** Va en la primera sesión de un objetivo no dominado, antes de cualquier ejemplo (AYUD-4). */
  | { readonly tipo: 'instruccion'; readonly instruccion: InstruccionPresentada }
  /**
   * La petición de explicar con sus palabras el porqué de la instrucción, justo detrás de ella en las fases
   * intermedia y avanzada (AYUD-6.2). Sigue pendiente en `consultarSesion` hasta que la persona escribe una
   * autoexplicación que se acepta (`escribirAutoexplicacion`): hasta entonces la sesión no pasa al ejemplo (AYUD-6.8).
   */
  | { readonly tipo: 'autoexplicacion'; readonly objetivo: string; readonly nombre: string; readonly icono: string };

export interface Sesion {
  readonly tipo: TipoSesion;
  readonly intercalada: boolean;
  /** En el orden en que se presentan a la persona. */
  readonly elementos: readonly ElementoSesion[];
}

/** El feedback habla solo de la tarea (RECU-2.2). */
export interface Feedback {
  readonly correcta: boolean;
  /** En un ítem numérico, el valor con coma decimal y la primera unidad: «9,81 m/s²» (RECU-5.11). */
  readonly respuestaCorrecta: string;
  readonly explicacion: string;
  /**
   * Solo en un ítem numérico incorrecto: qué parte de la respuesta falla, el margen que se acepta si
   * falla el valor y cómo se escribe un número si no se entendió (RECU-5.7, RECU-5.9 a RECU-5.13).
   */
  readonly numerico?: FalloNumerico;
}

/** Lo que sigue a una respuesta: declarar la confianza o, en un reintento, el feedback (RECU-6.3). */
export type RespuestaRecogida =
  { readonly esperandoConfianza: true } | { readonly esperandoConfianza: false; readonly feedback: Feedback };

export interface Repaso {
  /** «repaso» de un ítem, o «retencion»: prueba diferida de un objetivo dominado (MAST-7). */
  readonly clase: 'repaso' | 'retencion';
  readonly objetivo: string;
  readonly item?: string;
  readonly fecha: Date;
}

export interface CasosDeSesiones {
  iniciarSesion(peticion: {
    readonly dominio: string;
    readonly tipo: TipoSesion;
    readonly objetivo?: string;
    readonly categoria?: string;
    readonly grupo?: string;
  }): Resultado<Sesion>;
  presentarItem(peticion: {
    readonly dominio: string;
    readonly item: string;
    readonly contexto: ContextoRespuesta;
  }): Resultado<ItemPresentado>;
  /**
   * La persona estudia un ejemplo resuelto de un objetivo, con los pasos que le quedan a la vista (AYUD-1.2) y,
   * si no tiene ninguno retirado, su diagrama (AYUD-7.2, AYUD-7.3). Sale de lo que queda por presentar de la
   * sesión en curso, si está en ella; se puede estudiar sin sesión en curso. Rechaza un ejemplo que no es del
   * objetivo, un objetivo aún cerrado y un ejemplo con todos los pasos retirados: no hay nada que estudiar.
   * No pide autoexplicación (AYUD-3.1). Registrar que el siguiente ítem se responde «tras ejemplo» (INST) no se hace aquí.
   */
  estudiarEjemplo(peticion: {
    readonly dominio: string;
    readonly objetivo: string;
    readonly ejemplo: string;
  }): Resultado<EjemploPresentado>;
  /**
   * La persona ha estudiado la instrucción de un objetivo (AYUD-4): si está en la cola de la sesión en curso, la
   * saca de ella y la sesión sigue por lo que viene detrás (la autoexplicación, AYUD-6.7, o el ejemplo). Sin sesión en
   * curso, o con la instrucción ya fuera de la cola, se acepta y no cambia nada: así, volver a entrar no la repite.
   * Rechaza, por este orden y sin tocar la sesión: un dominio que no se abre o el diagnóstico pendiente (la regla del
   * diagnóstico, como `estudiarEjemplo`) y un objetivo que no existe en el dominio (`campo` `objetivo`).
   * No devuelve nada: la persona ya tiene la instrucción delante, y no escribe ninguna respuesta.
   */
  estudiarInstruccion(peticion: { readonly dominio: string; readonly objetivo: string }): Resultado<null>;
  /**
   * Lo que queda por presentar de la sesión en curso, en el orden en que se presenta: lo que la persona
   * aún no ha respondido y, en su sitio, los ítems que vuelven (RECU-6), marcados con `reintento`. La
   * sesión en curso es la última que se inició, o el diagnóstico mientras esté pendiente. Sin ítems por
   * presentar, la sesión ha terminado; sus ejemplos siguen ahí hasta que se estudien (`estudiarEjemplo`).
   */
  consultarSesion(peticion: PeticionDominio): Resultado<Sesion>;
  /**
   * La persona deja la sesión en curso. Se acepta aunque queden ítems por volver, y esos ítems no
   * pasan a la sesión siguiente (RECU-6.7).
   */
  terminarSesion(peticion: PeticionDominio): Resultado<null>;
  /**
   * Recoge la respuesta. Hasta declarar la confianza no hay corrección ni feedback (CALI-1.1), salvo en
   * un reintento, que no la pide: registra el intento y devuelve ya el feedback (RECU-6.3, CALI-1.4).
   */
  responderItem(peticion: {
    readonly dominio: string;
    readonly item: string;
    readonly contexto: ContextoRespuesta;
    readonly respuesta: string;
  }): Resultado<RespuestaRecogida>;
  /** Registra el intento y devuelve el feedback (CALI-1.2, CALI-1.3). */
  declararConfianza(peticion: {
    readonly dominio: string;
    readonly item: string;
    readonly confianza: number;
  }): Resultado<Feedback>;
  consultarRepasos(peticion: PeticionDominio): Resultado<readonly Repaso[]>;
  /** Los horizontes de retención entre los que la persona elige para repasar los problemas (PLAN-3.2). */
  consultarHorizontes(peticion: PeticionDominio): Resultado<readonly string[]>;
  /** El horizonte decide cada cuánto se repasan los ítems de tipo «problema» (PLAN-3.1). */
  elegirHorizonte(peticion: { readonly dominio: string; readonly horizonte: string }): Resultado<null>;
}
