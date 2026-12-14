import type { RulesTestEnvironment } from '@firebase/rules-unit-testing';
import type { Resultado } from '../../../src/aplicacion/comun/resultado.ts';
import type { RevisionEnElMovil } from '../../../src/aplicacion/movil/revisar.ts';
import type { ItemDePrueba } from './contenido.ts';

// Lo que guardan los pasos de un escenario @MOVI además de la nube y los dobles de `EscenarioMovil`: sus tipos viven aquí, sin
// importar `Mundo`, para que `escenario-movil.ts` pueda tenerlos como campos sin cerrar un ciclo.

/** Lo que dijo la nube al último intento contra las reglas (MOVI-1): el error con que lo rechazó. */
export interface Rechazo {
  readonly codigo: string;
  readonly mensaje: string;
}

/** El emulador de las reglas de seguridad abierto para el escenario (MOVI-1) y lo que dijo el último intento. */
export interface SesionDeLasReglas {
  readonly entorno: RulesTestEnvironment;
  /** `undefined` si aún no se ha intentado nada; `null` si el último intento salió bien. */
  ultimoIntento: Rechazo | null | undefined;
}

/** Una corrección de la IA del PC que espera a que el escenario diga qué niveles llegan (MOVI-3.5). */
export interface CorreccionEnEspera {
  entregar(criterio: string, niveles: readonly number[]): void;
}

/** El PDF que declararon los antecedentes de MOVI-9: se arma con su peso al preparar el escenario. */
export interface PdfPreparado {
  readonly nombre: string;
  readonly totalPaginas: number;
  readonly bytesObjetivo: number;
  paginas: readonly (readonly string[])[];
}

export interface EstadoRedactarMovil {
  pdf?: PdfPreparado;
  bytesGuardados?: Uint8Array;
  ultimoPedido?: Resultado<null>;
  trozosAntesDelPedido: number;
}

export interface EstadoRevisarMovil {
  itemsDelBorrador: ItemDePrueba[];
  borradorPreparado: boolean;
  ultimaRevision?: RevisionEnElMovil;
  feedbackInicialDe: Map<string, string>;
}
