import type { Fase } from '../../dominio/mast/fases.ts';
import type { EstadoEnRuta } from '../../dominio/mast/ruta.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Resultado } from '../comun/resultado.ts';
import type { Sesion } from '../comun/sesiones.ts';

// Las fases y sus reglas son del dominio; la aplicación solo las muestra.
export type { Fase };

interface PeticionObjetivo {
  readonly dominio: string;
  readonly objetivo: string;
}

export interface ProgresoObjetivo {
  readonly objetivo: string;
  readonly estado: EstadoEnRuta;
  /** Fracción de 0 a 1; `undefined` mientras algún ítem no tiene intento (MAST-1.3). */
  readonly aciertoSinAyuda?: number;
  readonly itemsSinIntento: number;
  readonly pasosRetirados: number;
  readonly enColaDePractica: boolean;
}

export interface Progreso {
  readonly fase: Fase;
  readonly objetivoActual?: string;
  readonly objetivos: readonly ProgresoObjetivo[];
  /** Objetivos pendientes de dominar, en el orden en que se practican. */
  readonly ruta: readonly string[];
}

export interface AperturaDominio {
  readonly diagnosticoPendiente: boolean;
  readonly diagnostico?: Sesion;
}

/** No incluye ninguna estimación de tiempo ni fecha prevista (DIAG-3.1). */
export interface ResultadoDiagnostico {
  readonly fase: Fase;
  readonly ruta: readonly string[];
  readonly objetivosDominados: readonly string[];
  readonly aciertoPorObjetivo: Readonly<Record<string, number>>;
  /** Fracción de problemas de categorías intercalables acertados sin pista del tipo. */
  readonly aciertoProblemasSinPista?: number;
}

/** Lo que se puede hacer con un objetivo consultado: ni darlo por dominado ni saltarlo (MAST-3.2). */
type AccionDeObjetivo = 'practicar';

export interface ObjetivoConsultado {
  readonly objetivo: string;
  readonly instruccion: string;
  /** Lo que la persona puede hacer con el objetivo; nunca darlo por dominado (MAST-3.2). */
  readonly acciones: readonly AccionDeObjetivo[];
}

export interface EvaluacionObjetivo {
  readonly dominado: boolean;
  readonly aciertoSinAyuda?: number;
  readonly itemsSinIntento: number;
}

export interface EvaluacionFase {
  readonly fase: Fase;
  readonly aciertoProblemasSinPista?: number;
  /** Acierto sobre todos los problemas reservados respondidos, los viejos y los nuevos (MAST-6.12). */
  readonly aciertoProblemasReservados?: number;
  /** En la fase intermedia, faltan problemas reservados para medir la transferencia (MAST-6.9). */
  readonly faltanCasosNuevos?: boolean;
  /** Se ofrece pedir más problemas reservados (MATE-2.10); va siempre con `faltanCasosNuevos`. */
  readonly ofrecePedirMasReservados?: boolean;
}

/** Los cuatro rangos de un objetivo, de menor a mayor. Los nombres son genéricos (MAST-9). */
export type NombreDeRango = 'Bronce' | 'Plata' | 'Oro' | 'Diamante';

/** Los tres niveles de Bronce, de menor a mayor acierto sin ayuda (MAST-10). */
export type NivelDeBronce = 'I' | 'II' | 'III';

/** El rango de un objetivo hoy, calculado cada vez con lo que se registra y nunca guardado (MAST-9.7). */
export interface RangoDeObjetivo {
  readonly objetivo: string;
  /** `undefined` mientras la persona no tenga ningún intento que cuente: el de exploración no cuenta (MAST-9.1, 9.2). */
  readonly rango?: NombreDeRango;
  /** Solo Bronce tiene niveles; Plata, Oro y Diamante no (MAST-10.3). */
  readonly nivel?: NivelDeBronce;
}

/** El rango de un dominio es su fase: Novato, Intermedio, Avanzado o Experto (MAST-12). */
export type NombreDeRangoDeDominio = 'Novato' | 'Intermedio' | 'Avanzado' | 'Experto';

export interface RangoDeDominio {
  /** `undefined` mientras la persona está en el diagnóstico (MAST-12.2). */
  readonly rango?: NombreDeRangoDeDominio;
}

export interface CasosDeDominio {
  abrirDominio(peticion: PeticionDominio): Resultado<AperturaDominio>;
  terminarDiagnostico(peticion: PeticionDominio): Resultado<ResultadoDiagnostico>;
  consultarProgreso(peticion: PeticionDominio): Resultado<Progreso>;
  consultarObjetivo(peticion: PeticionObjetivo): Resultado<ObjetivoConsultado>;
  /** Recalcula si el objetivo está dominado con el último intento de cada ítem (MAST-1). */
  evaluarObjetivo(peticion: PeticionObjetivo): Resultado<EvaluacionObjetivo>;
  /** Recalcula la fase con el acierto en problemas intercalados sin pista y en los reservados (MAST-6). */
  evaluarFase(peticion: PeticionDominio): Resultado<EvaluacionFase>;
  /**
   * El rango del objetivo en la fecha del reloj: de su dominio, de las pruebas de retención hechas desde que
   * lo domina y, en Bronce, de su acierto sin ayuda (MAST-9 a MAST-11). No cambia ningún fichero de datos.
   */
  consultarRangoDeObjetivo(peticion: PeticionObjetivo): Resultado<RangoDeObjetivo>;
  /** El rango del dominio: su fase, con Experto si la persona alcanzó el nivel experto de TARE-3 (MAST-12). */
  consultarRangoDeDominio(peticion: PeticionDominio): Resultado<RangoDeDominio>;
}
