// Reaprendizaje sucesivo dentro de una sesión (RECU-6): el ítem que se falla vuelve en la misma sesión,
// detrás de unos cuantos ítems de otros, hasta acertarlo las veces que pide la configuración. La cola es
// de una sesión: lo que queda en ella al terminarla no pasa a la siguiente (@RECU-6.7).

/** Un ítem que queda por presentar en la sesión; `reintento` si es uno que vuelve tras fallarlo. */
interface ItemPendiente {
  readonly item: string;
  readonly reintento: boolean;
}

/**
 * La instrucción de un objetivo nuevo, que queda por presentar en la primera sesión (AYUD-4). Va en la misma
 * cola que los ítems, en su sitio, pero no cuenta como ítem para separar un reintento y no vuelve.
 */
interface InstruccionPendiente {
  readonly instruccion: string;
}

/**
 * Un ejemplo resuelto que queda por estudiar. Va en la misma cola que los ítems, en su sitio, pero no
 * cuenta como ítem para separar un reintento (@RECU-6.1) y no vuelve: se estudia o no se estudia.
 */
interface EjemploPendiente {
  readonly ejemplo: string;
}

/**
 * La autoexplicación de la instrucción de un objetivo, que queda por pedir justo detrás de ella (AYUD-6). Como la
 * instrucción, no cuenta como ítem para separar un reintento y no vuelve: se escribe o no se escribe.
 */
interface AutoexplicacionPendiente {
  readonly autoexplicacion: string;
}

/** Lo que queda por presentar de la sesión: un ítem, un ejemplo resuelto, la instrucción de un objetivo o su autoexplicación. */
export type Pendiente = ItemPendiente | EjemploPendiente | InstruccionPendiente | AutoexplicacionPendiente;

/** Si lo que queda por presentar es un ejemplo resuelto. */
export function esEjemploPendiente(pendiente: Pendiente): pendiente is EjemploPendiente {
  return 'ejemplo' in pendiente;
}

/** Si lo que queda por presentar es la instrucción de un objetivo. */
export function esInstruccionPendiente(pendiente: Pendiente): pendiente is InstruccionPendiente {
  return 'instruccion' in pendiente;
}

/** Si lo que queda por presentar es la autoexplicación de la instrucción de un objetivo. */
export function esAutoexplicacionPendiente(pendiente: Pendiente): pendiente is AutoexplicacionPendiente {
  return 'autoexplicacion' in pendiente;
}

/** Si lo que queda por presentar es un ítem: lo único que cuenta para separar un reintento y que puede volver. */
export function esItemPendiente(pendiente: Pendiente): pendiente is ItemPendiente {
  return 'item' in pendiente;
}

/** Lo que queda por presentar de la sesión, en el orden en que se presenta. */
export interface ColaDeSesion {
  readonly pendientes: readonly Pendiente[];
  /** Los reintentos acertados de cada ítem en esta sesión, seguidos o no (@RECU-6.10). */
  readonly aciertos: ReadonlyMap<string, number>;
}

/** Salen de `items_entre_intento_y_reintento` y `aciertos_para_cerrar_item_en_sesion`. */
export interface ReglasDeReintento {
  /**
   * Ítems que se presentan, como mínimo, entre un intento y su reintento (@RECU-6.1). Si no quedan
   * tantos, el ítem vuelve cuando se acaban (@RECU-6.6).
   */
  readonly separacion: number;
  /** Reintentos acertados, seguidos o no, con los que el ítem deja de volver en la sesión (@RECU-6.4). */
  readonly aciertosParaCerrar: number;
}

/**
 * Cómo cuenta una respuesta para la cola de la sesión:
 * - `reintento`: la respuesta al ítem que vuelve. Si con ella no llega a los aciertos, vuelve otra vez,
 *   también si la acierta (@RECU-6.4, @RECU-6.5).
 * - `ensena`: el primer intento en una sesión que enseña (práctica, repaso o mezcla). Vuelve si se falla
 *   (@RECU-6.1) y no si se acierta (@RECU-6.2).
 * - `mide`: un intento que solo mide (diagnóstico, prueba de retención, caso reservado). Nunca vuelve
 *   (@RECU-6.8).
 * - `previa`: la exploración o una prepregunta de la primera sesión de un objetivo. Sale de la cola, acierte o
 *   falle, y no vuelve: la instrucción llega después y no se repite ninguna prepregunta (@AYUD-5.3, @AYUD-8.9).
 */
export type ClaseDeRespuesta = 'reintento' | 'ensena' | 'mide' | 'previa';

export interface RespuestaEnSesion {
  readonly item: string;
  readonly correcta: boolean;
  readonly clase: ClaseDeRespuesta;
}

/** Lo que lleva una sesión recién iniciada, en el orden en que se presenta: ítems por su id, ejemplos, instrucciones y autoexplicaciones. */
export type EntradaInicial = string | EjemploPendiente | InstruccionPendiente | AutoexplicacionPendiente;

/** La cola de una sesión recién iniciada: sus ítems, ejemplos, instrucciones y autoexplicaciones, en orden, y ningún ítem vuelve todavía. */
export function colaInicial(entradas: readonly EntradaInicial[]): ColaDeSesion {
  const pendientes = entradas.map((entrada): Pendiente =>
    typeof entrada === 'string' ? { item: entrada, reintento: false } : entrada,
  );
  return { pendientes, aciertos: new Map() };
}

/** Donde entra un reintento: detrás del ítem número `separacion`, o al final si no quedan tantos (@RECU-6.6). */
function posicionDelReintento(pendientes: readonly Pendiente[], separacion: number): number {
  if (separacion === 0) {
    return 0;
  }
  let items = 0;
  for (const [posicion, pendiente] of pendientes.entries()) {
    items += esItemPendiente(pendiente) ? 1 : 0;
    if (items === separacion) {
      return posicion + 1;
    }
  }
  return pendientes.length;
}

/** Inserta la entrada detrás de los `separacion` primeros ítems, o al final si no quedan tantos (@RECU-6.6). */
function insertarDetras(
  pendientes: readonly Pendiente[],
  entrada: ItemPendiente,
  separacion: number,
): readonly Pendiente[] {
  return pendientes.toSpliced(posicionDelReintento(pendientes, separacion), 0, entrada);
}

/** La cola cuando la persona estudia un ejemplo: sale el primero que queda de él, y no cambia nada si ya no está. */
export function colaTrasEstudiar(cola: ColaDeSesion, ejemplo: string): ColaDeSesion {
  const posicion = cola.pendientes.findIndex(
    (pendiente) => esEjemploPendiente(pendiente) && pendiente.ejemplo === ejemplo,
  );
  return posicion === -1 ? cola : { ...cola, pendientes: cola.pendientes.toSpliced(posicion, 1) };
}

/**
 * La cola cuando la persona estudia la instrucción de un objetivo: sale la suya y no cambia nada más (la autoexplicación
 * y los ejemplos de ese objetivo siguen donde estaban). No cambia nada si ya no está.
 */
export function colaTrasEstudiarInstruccion(cola: ColaDeSesion, objetivo: string): ColaDeSesion {
  const posicion = cola.pendientes.findIndex(
    (pendiente) => esInstruccionPendiente(pendiente) && pendiente.instruccion === objetivo,
  );
  return posicion === -1 ? cola : { ...cola, pendientes: cola.pendientes.toSpliced(posicion, 1) };
}

/** La cola cuando la persona escribe la autoexplicación de un objetivo: sale la suya, y no cambia nada si ya no está. */
export function colaTrasAutoexplicar(cola: ColaDeSesion, objetivo: string): ColaDeSesion {
  const posicion = cola.pendientes.findIndex(
    (pendiente) => esAutoexplicacionPendiente(pendiente) && pendiente.autoexplicacion === objetivo,
  );
  return posicion === -1 ? cola : { ...cola, pendientes: cola.pendientes.toSpliced(posicion, 1) };
}

/**
 * Dónde está la entrada que responde una respuesta al ítem: la del ítem que vuelve si `esReintento`, y la de su
 * primer intento si no. -1 si no está. Es la búsqueda que comparten `colaTrasResponder` y `colaTrasNoContar`.
 */
function posicionDeLaEntrada(pendientes: readonly Pendiente[], item: string, esReintento: boolean): number {
  return pendientes.findIndex(
    (pendiente) => esItemPendiente(pendiente) && pendiente.item === item && pendiente.reintento === esReintento,
  );
}

/**
 * La cola cuando una respuesta no cuenta: una pregunta abierta con la nota dudosa, o que la IA no pudo corregir
 * (@RECU-7.6, @RECU-7.8). Sale la misma entrada que quitaría `colaTrasResponder` (la del ítem que vuelve si
 * `esReintento`, la de su primer intento si no), el ítem no vuelve y sus aciertos no cambian. Si esa entrada no
 * está, la cola no cambia. La búsqueda de la entrada es la de `colaTrasResponder`, sin duplicarla.
 */
export function colaTrasNoContar(cola: ColaDeSesion, item: string, esReintento: boolean): ColaDeSesion {
  const posicion = posicionDeLaEntrada(cola.pendientes, item, esReintento);
  // `...cola` conserva el mismo mapa de aciertos: una respuesta que no cuenta no suma ni resta ninguno.
  return posicion === -1 ? cola : { ...cola, pendientes: cola.pendientes.toSpliced(posicion, 1) };
}

/** Si el ítem tiene que volver tras esta respuesta: la que enseña y falla, o un reintento que no cierra. */
function tieneQueVolver(respuesta: RespuestaEnSesion, aciertos: number, reglas: ReglasDeReintento): boolean {
  const abierto = respuesta.clase === 'reintento' || (respuesta.clase === 'ensena' && !respuesta.correcta);
  return abierto && aciertos < reglas.aciertosParaCerrar;
}

/**
 * La cola después de una respuesta. La respuesta quita de la cola la entrada que responde: la del ítem
 * que vuelve si es un `reintento`, y la de su primer intento si no. Si esa entrada no está en la cola
 * (el ítem no es de la sesión, ya se respondió, o se responde como reintento sin haberlo fallado), la
 * cola no cambia.
 *
 * Si el ítem tiene que volver, se inserta detrás de los `separacion` primeros que quedan, o al final si
 * no quedan tantos.
 */
export function colaTrasResponder(
  cola: ColaDeSesion,
  respuesta: RespuestaEnSesion,
  reglas: ReglasDeReintento,
): ColaDeSesion {
  const { item, clase } = respuesta;
  const esReintento = clase === 'reintento';
  const posicion = posicionDeLaEntrada(cola.pendientes, item, esReintento);
  if (posicion === -1) {
    return cola;
  }
  const resto = cola.pendientes.toSpliced(posicion, 1);
  // Solo el reintento acertado suma: el primer intento acertado no abre nada que cerrar (@RECU-6.2).
  const aciertos = (cola.aciertos.get(item) ?? 0) + (esReintento && respuesta.correcta ? 1 : 0);
  const pendientes = tieneQueVolver(respuesta, aciertos, reglas)
    ? insertarDetras(resto, { item, reintento: true }, reglas.separacion)
    : resto;
  return { pendientes, aciertos: new Map(cola.aciertos).set(item, aciertos) };
}
