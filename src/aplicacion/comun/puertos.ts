// Puertos: lo que la aplicación necesita del exterior. Los implementa infraestructura (o, en los
// escenarios de aceptación, un doble de prueba). Todas las fechas se interpretan en UTC.
import type { CatalogoDeIconos } from '../../dominio/mate/nombre-e-icono.ts';
import type { CriterioRubrica } from './contenido.ts';

/** Reloj de la aplicación. Nadie más llama a `new Date()`: así los escenarios controlan el tiempo. */
export interface Reloj {
  ahora(): Date;
}

/**
 * Contenido de `config/parametros/`, un fichero `<clave>.json` por parámetro: cada uno con su `valor`
 * (además lleva sección, nivel de evidencia y nota, que la aplicación no usa). Se lee en cada evaluación,
 * sin guardarlo, para que un cambio en la configuración se note enseguida.
 */
export type ParametrosJson = Readonly<Record<string, { readonly valor: unknown }>>;

export type CalificacionFsrs = 'Again' | 'Hard' | 'Good' | 'Easy';

export interface EntradaFsrs {
  /** Estado de FSRS para el ítem; `undefined` la primera vez. La aplicación no lo interpreta. */
  readonly tarjeta: unknown;
  readonly calificacion: CalificacionFsrs;
  readonly retencionObjetivo: number;
  readonly ahora: Date;
}

export interface RecalculoFsrs {
  readonly tarjeta: unknown;
  readonly retencionObjetivo: number;
  readonly ahora: Date;
}

export interface SalidaFsrs {
  readonly tarjeta: unknown;
  readonly proximoRepaso: Date;
}

/** FSRS detrás de una interfaz (plan §14, decisión 13): en producción lo implementa `ts-fsrs`. */
export interface PlanificadorFsrs {
  /** Programa el siguiente repaso de un hecho tras una respuesta. */
  programar(entrada: EntradaFsrs): SalidaFsrs;
  /** Recalcula la fecha de un repaso pendiente con la configuración actual (paso 4 del bucle). */
  recalcular(entrada: RecalculoFsrs): SalidaFsrs;
}

/**
 * Los ficheros de la aplicación, por ruta relativa a la carpeta de datos (`contenido/ficticio.json`,
 * `contenido/borradores/ficticio.json`…). Dónde guarda el material es cosa de la aplicación (plan §0, «Material guardado»).
 */
export interface Ficheros {
  /** El contenido del fichero, o `undefined` si no existe. */
  leer(ruta: string): Uint8Array | undefined;
  /** Crea el fichero o lo sustituye entero. */
  escribir(ruta: string, bytes: Uint8Array): void;
}

/**
 * Lo aprobado que la IA necesita para colgar de ello las piezas nuevas y decir dónde va cada tarea, en el
 * orden del contenido (plan §0, «Reglas de `MATE` que la feature no cubre»).
 */
export interface AprobadoParaLaIa {
  readonly objetivos: readonly { readonly id: string; readonly instruccion: string }[];
  readonly categorias: readonly {
    readonly id: string;
    readonly descripcion: string;
    readonly grupo_parecidas?: string;
  }[];
  readonly tareas: readonly { readonly id: string; readonly enunciado: string }[];
}

/**
 * Lo que lee la IA que examina (TARE): el PDF, si el documento es un PDF (el original, el que sacó LibreOffice o la copia
 * de una URL que sirve un PDF), con sus imágenes; o el texto, si es una página web, el que se sacó al añadirla
 * (@MATE-2.15). Uno de los dos, nunca los dos. La IA que redacta borradores lee de un PDF también su texto: ver
 * `LecturaParaRedactar`.
 */
export type LecturaDelDocumento =
  { readonly pdf: Uint8Array; readonly texto?: never } | { readonly texto: string; readonly pdf?: never };

/** Las páginas del documento entero que lleva una petición: de la `desde` a la `hasta`, las dos incluidas, desde la 1. */
export interface PaginasDelDocumento {
  readonly desde: number;
  readonly hasta: number;
}

/**
 * Lo que lee la IA que redacta (MATE-2): de un PDF, un PDF con solo las `paginas` que se redactan y el `texto` de esas
 * mismas páginas, con «--- Página N ---» delante de cada una (N, la página del documento entero), que es el texto con
 * el que la aplicación comprueba las citas (MATE-3) y del que la IA copia el fragmento (@MATE-2.19 a 2.22); un PDF de
 * 20 páginas o menos lleva todas (de 1 a N). De una página web, solo su texto, sin PDF ni páginas (@MATE-2.15).
 */
export type LecturaParaRedactar =
  | { readonly pdf: Uint8Array; readonly texto: string; readonly paginas: PaginasDelDocumento }
  | { readonly texto: string; readonly pdf?: never; readonly paginas?: never };

/** Lo que la aplicación le pide a la IA: un documento del material, en PDF y texto o solo en texto, y lo que ya está aprobado. */
export type PeticionDeRedaccion = LecturaParaRedactar & {
  /** El nombre o la URL del documento, tal como está en el material: el `documento` de las `fuente`. */
  readonly documento: string;
  readonly aprobado: AprobadoParaLaIa;
  /** Solo al pedir más reservados (MATE-2.10). */
  readonly reservadosDe?: ReservadosDe;
  /**
   * El catálogo de iconos tal como está en `config/parametros/catalogo_iconos_objetivo.json`, con el tema de cada
   * uno: la IA elige de él el icono y los sugeridos de cada objetivo (MATE-10.3, O2 de `config/peticion-ia.md`).
   */
  readonly catalogoDeIconos: CatalogoDeIconos;
};

/**
 * Lo que la aplicación le pide a la IA para nombrar objetivos ya aprobados que no tienen nombre ni icono (MATE-10.7,
 * O3 de `config/peticion-ia.md`): solo la instrucción de cada uno y el catálogo. Sin documento, sin PDF, sin texto y
 * sin lo aprobado: la IA no lee el material para esto.
 */
export interface PeticionDeNombres {
  readonly nombresDe: readonly { readonly objetivo: string; readonly instruccion: string }[];
  readonly catalogoDeIconos: CatalogoDeIconos;
}

/**
 * Qué reservados se piden: solo ítems de `objetivo` con `reservado: true`, y que sean otro caso que los
 * `enunciados` de los ítems que ya tiene, aprobados y pendientes (MATE-2.10).
 */
export interface ReservadosDe {
  readonly objetivo: string;
  readonly enunciados: readonly string[];
}

/** La IA que redacta borradores a partir del material (MATE-2). La aplicación nunca la usa en una sesión. */
export interface RedactorIa {
  /**
   * Redacta piezas con el formato del contenido, cada una con su `fuente`. Devuelve el JSON tal como lo
   * entrega la IA, sin validar: la aplicación aparta las piezas que no cumplen el formato (MATE-2.3). Si
   * no puede redactar (sin sesión, sin red), rechaza la promesa. Con una `PeticionDeNombres` (MATE-10.7) entrega
   * `{ objetivos: [{ id, nombre, icono, iconos_sugeridos }] }`, también sin validar.
   */
  redactar(peticion: PeticionDeRedaccion | PeticionDeNombres): Promise<unknown>;
}

/** Un examen que la IA reconoció entre los documentos del material: su modelo para escribir el examen final. */
export interface ModeloReconocido {
  readonly documento: string;
  readonly preguntasCerradas: number;
  readonly preguntasAbiertas: number;
  /** `undefined` si el documento no dice cuánto dura. */
  readonly minutos?: number;
}

/** Lo que la aplicación le pide a la IA para escribir el «Examen final» (TARE-2). */
export interface PeticionDeExamen {
  readonly objetivos: readonly { readonly id: string; readonly instruccion: string }[];
  readonly modelos: readonly ModeloReconocido[];
  /** Lo que lee la IA de cada documento de `modelos`, en el mismo orden: para imitar su nivel y su formato (F3). */
  readonly documentosDeLosModelos: readonly (LecturaDelDocumento & { readonly documento: string })[];
  /** Verdadero solo si no hay modelos en el material: entonces la IA busca exámenes oficiales en internet. */
  readonly puedeBuscarEnInternet: boolean;
  /** Los enunciados de los ítems del contenido y de los exámenes anteriores: el examen no puede repetirlos (TARE-3.3). */
  readonly enunciadosVistos: readonly string[];
}

/** Una pasada de corrección de una pregunta abierta (TARE-4). */
export interface PeticionDeCorreccion {
  readonly pregunta: string;
  readonly rubrica: readonly CriterioRubrica[];
  readonly respuestaDeReferencia: string;
  readonly ejemplosPorNivel: readonly { readonly nivel: number; readonly ejemplo: string }[];
  readonly respuesta: string;
}

/**
 * La IA que reconoce los exámenes del material, escribe el «Examen final» y corrige sus preguntas abiertas
 * (TARE-2 y TARE-4). Es un puerto aparte de `RedactorIa`: no redacta borradores del material. Lo que
 * devuelve es JSON sin validar; la aplicación comprueba el formato (TARE-2.7).
 */
export interface IaDeExamenes {
  /** Cuáles de los documentos del material son exámenes, con sus cifras (TARE-2.3). */
  reconocerExamenes(
    documentos: readonly (LecturaDelDocumento & { readonly documento: string })[],
  ): Promise<readonly ModeloReconocido[]>;
  /** El examen en el formato de `ExamenDeLaIa`, o `null` si debía buscar modelos en internet y no halló ninguno (TARE-2.5). */
  escribirExamen(peticion: PeticionDeExamen): Promise<unknown>;
  /** Una pasada de corrección; la aplicación la pide `correcciones_por_pregunta_abierta` veces por pregunta. */
  corregirRespuesta(peticion: PeticionDeCorreccion): Promise<unknown>;
}

/** LibreOffice, instalado en el PC: es un programa aparte, no una dependencia de npm (MATE-1.2). */
export interface LibreOffice {
  instalado(): Promise<boolean>;
  /** Convierte un PPTX o un DOCX a PDF. */
  convertirAPdf(nombre: string, bytes: Uint8Array): Promise<Uint8Array>;
}

export interface PaginaDescargada {
  /** La cabecera `Content-Type` tal cual (por ejemplo, `text/html; charset=utf-8`). */
  readonly tipoContenido: string;
  readonly bytes: Uint8Array;
}

export interface Web {
  /** La página de la URL, o `undefined` si no se puede descargar (ya no existe, no hay red…). */
  descargar(url: string): Promise<PaginaDescargada | undefined>;
}

/**
 * Lo que pasa en el proceso de inicio de sesión de Claude Code del PC. `salida` es lo que escribe el
 * proceso, en bruto: puede llevar credenciales, así que la aplicación solo saca de ahí el enlace (MATE-8.7).
 */
export type EventoInicioSesion =
  | { readonly tipo: 'salida'; readonly texto: string }
  | { readonly tipo: 'pide_codigo' }
  | { readonly tipo: 'terminado'; readonly exito: boolean };

export interface ProcesoInicioSesion {
  /** Le pasa al proceso el código que la persona escribe en el móvil (MATE-8.2). */
  enviar(codigo: string): void;
  /** Corta el proceso: al pulsar «Cancelar» o a los 5 minutos (MATE-8.3, MATE-8.4). */
  cortar(): void;
}

/** Claude Code, instalado en el PC. Solo se usa para iniciar sesión y saber si hay una iniciada. */
export interface ClaudeCode {
  /** Lanza el inicio de sesión; `alRecibir` recibe cada evento del proceso, en orden. */
  iniciarSesion(alRecibir: (evento: EventoInicioSesion) => void): ProcesoInicioSesion;
  /** Si hay una sesión iniciada. La cuenta no sale nunca de la aplicación (MATE-8.5). */
  estado(): Promise<{ readonly iniciada: boolean; readonly cuenta?: string }>;
}

/** Temporizador de la aplicación, para que los escenarios controlen la espera de los 5 minutos (MATE-8.3). */
export interface Temporizador {
  /** Ejecuta `accion` cuando pasen `milisegundos`. Devuelve la función que la cancela. */
  programar(milisegundos: number, accion: () => void): () => void;
}
