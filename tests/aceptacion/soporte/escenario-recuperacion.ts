import type { ItemPresentado, Repaso } from '../../../src/aplicacion/comun/sesiones.ts';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';
import type {
  CorreccionDeAbierta,
  ResultadoDeCorregir,
  RespuestaDeAbiertaRecogida,
} from '../../../src/aplicacion/recu/preguntas-abiertas.ts';

export interface NivelDeRubrica {
  readonly nivel: number;
  readonly descriptor: string;
}

/** Una pregunta abierta de práctica tal como la declara el escenario. */
export interface AbiertaDePractica {
  readonly id: string;
  readonly objetivo: string;
  readonly criterio: string;
  readonly niveles: readonly NivelDeRubrica[];
  readonly nivelQueBasta: number;
  readonly referencia: string;
}

/** Lo que recuerdan los pasos de RECU entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioRecuperacion {
  /** Las veces que se le presentó un mismo ítem en distintos contextos (RECU-4). */
  readonly presentaciones: ItemPresentado[] = [];
  /** Ítem que la persona falló en su primer intento de la sesión, el que vuelve (RECU-6). */
  itemFallado: string | undefined;
  /** Los repasos programados justo después de ese primer intento (RECU-6.7). */
  repasosTrasElFallo: readonly Repaso[] | undefined;

  // --- Las preguntas abiertas de práctica (RECU-7) ---
  /** Las preguntas abiertas que declaró el escenario, por id. */
  readonly abiertas = new Map<string, AbiertaDePractica>();
  /** La última pregunta abierta que la persona respondió y lo que la aplicación contestó a esa respuesta. */
  ultimaAbierta: string | undefined;
  recogida: Resultado<RespuestaDeAbiertaRecogida> | undefined;
  /** Lo que contestó la aplicación la última vez que corrigió cada pregunta abierta. */
  readonly corregidas = new Map<string, ResultadoDeCorregir>();
  /** La última corrección que la persona consultó. */
  ultimaCorreccion: CorreccionDeAbierta | undefined;
  /** Las veces que la IA había corregido la pregunta antes de que la persona la respondiera de nuevo (RECU-7.10). */
  correccionesAntesDelReintento: number | undefined;
}
