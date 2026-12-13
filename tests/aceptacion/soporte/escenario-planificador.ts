import type {
  AsignacionesDeObjetivo,
  ParametroAjustable,
} from '../../../src/aplicacion/plan/parametros-adaptativos.ts';

/** Lo anotado hasta ahora de un valor de un parámetro: las pruebas de retención, los ítems que miden y los que acertaron. */
export interface TotalesDeUnValor {
  pruebas: number;
  items: number;
  aciertos: number;
}

/** Un movimiento del valor actual que el escenario cuenta y que solo se hace cuando llega su día (PLAN-9.1). */
export interface MovimientoPendiente {
  readonly parametro: ParametroAjustable;
  readonly hasta: number;
  readonly fecha: string;
}

/** Un reintento de la misma sesión que el escenario registró: el ítem y el instante en que lo respondió. */
export interface ReintentoRegistrado {
  readonly item: string;
  readonly instante: Date;
}

/** Lo que recuerdan los pasos de PLAN entre el «Dado», el «Cuando» y el «Entonces». */
export class EscenarioPlanificador {
  /** Opciones que la aplicación ofreció en la última consulta (los horizontes). */
  opciones: readonly string[] | undefined;

  /** Lo anotado de cada valor de cada parámetro (clave `parámetro/valor`): lo que hace falta para añadir pruebas sin repetir. */
  readonly anotado = new Map<string, TotalesDeUnValor>();
  /** El valor actual de cada parámetro que un paso fijó o movió; el de los demás es el de la configuración. */
  readonly actuales = new Map<ParametroAjustable, number>();
  /** Los parámetros cuyo valor actual ya se movió en el bucle: su valor actual deja de ser el de la configuración. */
  readonly movidos = new Set<ParametroAjustable>();
  /** El horizonte que la persona eligió para el dominio; `undefined` mientras sea el primero de la configuración. */
  horizonteDelDominio: string | undefined;
  /** El número del siguiente objetivo o ítem que el soporte crea para dar pruebas a un valor. */
  numeroSiguiente = 101;

  /** Las pruebas que el escenario dice que tiene cada valor de los parámetros (PLAN-5.2, PLAN-5.5). */
  pruebasPorValor: number | undefined;
  /** El parámetro de configuración que el escenario leyó y lo que vale en ella (PLAN-5.3). */
  parametroLeido: string | undefined;
  /** El parámetro ajustable cuyas pruebas cuenta el escenario (PLAN-5.5, PLAN-7.9). */
  parametroConPruebas: ParametroAjustable | undefined;
  /** El movimiento que el escenario cuenta y que se hace al dar sus pruebas (PLAN-9.1). */
  movimientoPendiente: MovimientoPendiente | undefined;
  /** El escenario mira la sección de parámetros de «Ajustes»: `ve {texto}` busca ahí (PLAN-9.1, PLAN-9.2). */
  viendoParametros = false;

  /** Cuántas veces se había ejecutado el optimizador antes de lo que cuenta el escenario (PLAN-8). */
  ejecucionesAntes = 0;
  /** Los reintentos de la misma sesión que se registraron (PLAN-8.4). */
  reintentos: ReintentoRegistrado[] = [];
  /** Los pesos que FSRS usaba antes de la última optimización (PLAN-8.6). */
  pesosAnteriores: readonly number[] | undefined;
  /** El problema con el que se comprueba qué fecha de repaso da a un objetivo su fracción (PLAN-6.7, PLAN-6.8). */
  problemaDeComprobacion: string | undefined;

  /** Lo que se asignó a cada objetivo, por persona (PLAN-6.4). */
  asignaciones: Record<string, AsignacionesDeObjetivo>[] = [];
  /** Pantallas consultadas en PLAN-9.5 («Hoy», sesión de práctica y bucle semanal). */
  vistas: unknown[] = [];
  /** Los objetivos que el escenario creó para sortear 30 veces (PLAN-6.5). */
  objetivosSorteados: readonly string[] = [];
  /** El instante en que la persona respondió por última vez el problema que se mira (PLAN-6.7). */
  ultimaRespuesta: Date | undefined;
  /** El instante en que se programó el siguiente repaso del hecho que se mira (PLAN-7.10). */
  repasoProgramado: Date | undefined;
  /** Los dominios que el escenario añadió además del principal (PLAN-5.4). */
  dominiosExtra: readonly string[] = [];
  /** Los instantes en que se respondió el problema nuevo de cada dominio (PLAN-5.4), por dominio. */
  respuestasPorDominio = new Map<string, Date>();
}
