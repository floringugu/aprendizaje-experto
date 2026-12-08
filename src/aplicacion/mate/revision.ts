import type { MarcaDeCita, Marcador } from '../../dominio/mate/citas.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import type { AvisoDeReservados } from './avisos-de-reservados.ts';
import type { ContenidoDominio, ItemContenido, ObjetivoContenido } from '../comun/contenido.ts';
import { esRegistro, type TipoDePieza } from '../comun/formato-contenido.ts';
import { idRepetido, pendientesDelBorrador, type BorradorDominio, type Mesa, type Pendiente } from './mesa.ts';
import { conLaTareaAprobada, sinLaTareaDescartada } from './orden-de-las-tareas.ts';
import { sinPropiedad } from '../../dominio/comun/sin-propiedad.ts';
import { aceptar, rechazarElCampo, rechazarPorCausa, type Resultado } from '../comun/resultado.ts';
import { primerRechazoDeLaCorreccion, type Rechazo } from './revision-rechazos.ts';
import { nombreLimpio, type ReglasDeNombre } from '../../dominio/mate/nombre-e-icono.ts';
import type { NombreEIcono } from './propuestas-de-nombre.ts';

// La revisión del material (MATE-4, MATE-5): cómo pasa cada pieza del borrador al contenido aprobado.
// Es lógica pura sobre la mesa (mesa.ts); leer y escribir los ficheros, y guardar lo que había para
// deshacer, lo hacen los casos de uso de revision-del-material.ts.

/**
 * Las marcas de una pieza pendiente. Las pone la aplicación, no la IA (MATE-3): la de su cita, que da el
 * marcador, y `un_solo_paso`, la de un ejemplo resuelto con menos de 2 pasos (@MATE-3.5).
 */
export type Marca = MarcaDeCita | 'un_solo_paso';

/** Filtros de la revisión (MATE-4.2): todas las pendientes, o solo las que llevan una marca. */
export type FiltroRevision = 'pendientes' | Marca;

interface PiezaPendiente {
  readonly id: string;
  readonly tipo: TipoDePieza;
  /**
   * La marca de su cita, si tiene, y después `un_solo_paso`, si es un ejemplo resuelto con menos de 2
   * pasos: de ninguna a dos marcas.
   */
  readonly marcas: readonly Marca[];
  /**
   * Si es un ítem con `reservado: true`; `false` en los demás ítems y en las demás piezas. No es una marca:
   * las marcas las pone la aplicación, y «Reservado» lo elige la persona (@MATE-4.12).
   */
  readonly reservado: boolean;
  /**
   * El `nombre` y el `icono` de un objetivo del borrador, para que la pantalla los enseñe en vez del id (MATE-10.4). Solo
   * los objetivos que los tienen: las demás piezas y los objetivos de antes de MATE-10 no llevan la propiedad.
   */
  readonly nombre?: string;
  readonly icono?: string;
}

export interface GrupoRevision {
  /** Objetivo del que cuelgan las piezas; ausente en las que no cuelgan de ninguno, como las tareas. */
  readonly objetivo?: string;
  /**
   * El nombre y el icono con que se enseña ese objetivo (PANT-14.1): los pone `abrirRevision` con la respuesta única de
   * MATE (`nombreEIconoDelObjetivo`), y están en todo grupo con `objetivo` y en ninguno sin él. `revisar` no los pone.
   */
  readonly nombre?: string;
  readonly icono?: string;
  readonly piezas: readonly PiezaPendiente[];
}

/** La pantalla «Revisión del material»: las piezas pendientes, agrupadas por objetivo (MATE-4.1). */
export interface Revision {
  readonly grupos: readonly GrupoRevision[];
  /** Lo que falta para medir la transferencia, solo con el aprobado; vacío si no falta nada (MATE-3.6, MATE-3.7). */
  readonly avisos: readonly AvisoDeReservados[];
  /**
   * El nombre y el icono (PANT-14.1) de los objetivos que salen en un aviso `categoria_sin_reservado` sin tener grupo, que
   * la pantalla titula igual que a un grupo; los que sí tienen grupo llevan los suyos en el grupo.
   */
  readonly nombresDeAvisos?: Readonly<Record<string, NombreEIcono>>;
}

export type Accion =
  | { readonly tipo: 'aprobar'; readonly pieza: string }
  | { readonly tipo: 'descartar'; readonly pieza: string }
  | { readonly tipo: 'corregir'; readonly pieza: string; readonly corregida: unknown };

/**
 * Las piezas pendientes del borrador, con sus marcas, agrupadas por el objetivo del que cuelgan
 * (@MATE-4.1). De qué objetivo cuelga cada una:
 * - un objetivo, de sí mismo, y los ejemplos que lleva dentro, de él;
 * - un ejemplo de los que van aparte, un ítem, de su `objetivo`;
 * - una categoría o una tarea, de ninguno: van en un grupo sin `objetivo`, el último (plan §0,
 *   «Categorías en el borrador»).
 *
 * Los grupos salen en el orden en que aparece su primera pieza, y las piezas de cada grupo en el orden
 * del borrador: objetivos (cada uno seguido de sus ejemplos), ejemplos que van aparte, ítems, categorías
 * y tareas.
 * Con un filtro de marca solo quedan las piezas que la llevan, y un grupo sin piezas no sale (@MATE-4.2).
 * Los `avisos` no salen de aquí, sino de `avisosDeReservados`, que necesita el mínimo de los parámetros.
 */
export function revisar(mesa: Mesa, marcas: Marcador, filtro: FiltroRevision): Pick<Revision, 'grupos'> {
  const piezas = pendientesDelBorrador(mesa.borrador).map((pendiente) => ({
    objetivo: colgadoDe(pendiente),
    pieza: piezaPendiente(pendiente, marcas),
  }));
  const visibles = piezas.filter(({ pieza }) => filtro === 'pendientes' || pieza.marcas.includes(filtro));
  return { grupos: agruparPorObjetivo(visibles) };
}

/**
 * Aplica la acción y devuelve la mesa nueva, sin tocar la de entrada. Lo que no cambia se queda donde
 * estaba y en el mismo orden; lo que entra en una lista va al final, salvo una tarea con `antes_de`. La
 * mesa de entrada no repite ids (`idRepetido` da `undefined`), y la que devuelve tampoco.
 *
 * - `aprobar` saca la pieza del borrador y la pone en el aprobado con su fuente, si la tiene (@MATE-4.4,
 *   @MATE-5.3); da igual que lleve marca. Un objetivo entra sin sus ejemplos, que siguen pendientes y
 *   pasan a la lista de los que van aparte, con `objetivo`. Un ejemplo que iba aparte entra dentro de
 *   su objetivo, ya sin `objetivo`. Una pieza que cuelga de un objetivo que no está en el aprobado no
 *   se aprueba: el aprobado quedaría con un objetivo que no existe. Rechaza con `causa`
 *   `objetivo_pendiente` (regla que la feature no cubre, aprobada en el Mecanismo de MATE). Igual un
 *   ítem cuya `categoria` no está en el aprobado: `categoria_pendiente`, después de mirar el objetivo
 *   (plan §0, «Reglas de `MATE` que la feature no cubre»).
 *
 *   Una tarea entra sin `antes_de`, delante de la primera tarea aprobada que se encuentra siguiendo los
 *   `antes_de` desde el suyo: si apunta a una tarea pendiente, se sigue el de esa. Si la cadena se corta
 *   (una tarea sin `antes_de`, o un id que no es de ninguna tarea) o vuelve a una tarea por la que ya ha
 *   pasado, empezando por la propia, va al final (@MATE-4.11, plan §0). Así da igual en qué orden se
 *   aprueben, y no se rechaza nada.
 * - `descartar` saca la pieza del borrador y no toca el aprobado (@MATE-4.5). Un objetivo se va con
 *   todo lo que cuelga de él en el borrador: sus ejemplos y sus ítems (regla que la feature no cubre).
 *   Los ítems del borrador cuya `categoria` es la categoría descartada se quedan sin `categoria` y
 *   siguen pendientes (regla que la feature no cubre, aprobada por el dueño el 30-10-2026). Las tareas
 *   del borrador con `antes_de` hacia la tarea descartada pasan a llevar el de ella, o ninguno si ella
 *   no lo llevaba o si apuntaba a la propia tarea: siguen en el mismo sitio de la cadena (plan §0).
 * - `corregir` sustituye la pieza por `corregida`, en el mismo sitio del borrador, y sigue pendiente
 *   (@MATE-4.6). Se valida como una pieza suelta de su tipo: si no cumple el formato del contenido, no
 *   cambia nada y rechaza con el `campo` que falta (@MATE-4.8). Si cambia el `id`, o si la mesa queda
 *   con un id repetido (un objetivo corregido con un ejemplo dentro que usa el id de otra pieza),
 *   rechaza con `campo` `id` (regla que la feature no cubre, plan §0). Una corrección que deja una
 *   referencia que no lleva a ninguna parte rechaza con el `campo` de la referencia (plan §0; el
 *   `objetivo`, aprobado por el dueño el 24-10-2026):
 *   - `objetivo`: un ítem que pasa a colgar de un objetivo que no está ni en el borrador ni en el
 *     aprobado. Nunca se podría aprobar;
 *   - `categoria`: un ítem con una `categoria` que no está ni en el borrador ni en el aprobado;
 *   - `antes_de`: una tarea con un `antes_de` que es su propio id o que no es el de ninguna tarea del
 *     borrador ni del aprobado.
 *   Se comprueba en este orden: el formato, el `id`, el `objetivo`, la `categoria`, el `antes_de` y los
 *   ids repetidos. Un ejemplo que va aparte conserva su `objetivo`, venga o no en `corregida`.
 *
 * El nombre y el icono de un objetivo (MATE-10, `reglas` son las de `reglasDeNombre`):
 * - `aprobar` un objetivo lo deja pasar con su `nombre` y su `icono` y sin `iconos_sugeridos`, que no van al aprobado
 *   (@MATE-10.6);
 * - `corregir` un objetivo valida además su `nombre` y su `icono` con `fallaNombreEIcono`, pero solo si el objetivo
 *   del borrador o el corregido tiene `nombre` o `icono`: los borradores de antes de MATE-10, sin ninguno de los dos,
 *   siguen valiendo. Si no valen, no cambia nada y rechaza con `campo` `nombre` o `icono` y el motivo del fallo (o
 *   «No se guarda la corrección: le falta el nombre.», @MATE-10.5). El objetivo que se guarda lleva el nombre sin los
 *   espacios de los extremos (`nombreLimpio`).
 *
 * Una pieza que no está en el borrador rechaza con `causa` `pieza_no_encontrada`. No hay acción sobre
 * varias piezas a la vez: cada una se aprueba al leerla, también las que no tienen marca (@MATE-5.5).
 */
export function aplicar(mesa: Mesa, accion: Accion, reglas: ReglasDeNombre): Resultado<Mesa> {
  switch (accion.tipo) {
    case 'aprobar':
      return sobrePieza(mesa, accion.pieza, aprobarPieza);
    case 'descartar':
      return sobrePieza(mesa, accion.pieza, (actual, pendiente) => aceptar(descartarPieza(actual, pendiente)));
    case 'corregir':
      return sobrePieza(mesa, accion.pieza, (actual, pendiente) =>
        corregirPieza(actual, pendiente, { corregida: accion.corregida, reglas }),
      );
  }
}

// --- Las piezas pendientes del borrador ---

/** El objetivo del que cuelga la pieza; las categorías y las tareas no cuelgan de ninguno. */
function colgadoDe(pendiente: Pendiente): string | undefined {
  switch (pendiente.tipo) {
    case 'objetivo':
      return pendiente.pieza.id;
    case 'ejemplo':
      return pendiente.objetivo;
    case 'item':
      return pendiente.pieza.objetivo;
    case 'categoria':
    case 'tarea':
      return undefined;
  }
}

function piezaPendiente(pendiente: Pendiente, marcas: Marcador): PiezaPendiente {
  const reservado = pendiente.tipo === 'item' && pendiente.pieza.reservado === true;
  // Solo un objetivo lleva `nombre` e `icono` (MATE-10.4); sin ellos, la pieza no lleva la propiedad ni como `undefined`.
  const delObjetivo = pendiente.tipo === 'objetivo' ? pendiente.pieza : undefined;
  return {
    id: pendiente.pieza.id,
    tipo: pendiente.tipo,
    marcas: marcasDeLaPieza(pendiente, marcas),
    reservado,
    ...sinIndefinidos({ nombre: delObjetivo?.nombre, icono: delObjetivo?.icono }),
  };
}

/**
 * Las marcas de la pieza, en este orden: la de su cita, si el marcador da una, y `un_solo_paso`, si es un
 * ejemplo resuelto con menos de 2 pasos, vaya dentro de su objetivo o aparte (@MATE-3.5). Los pasos de un
 * ejemplo nunca están vacíos en un contenido válido; `<= 1` cubre ese caso igual que «menos de 2».
 */
function marcasDeLaPieza(pendiente: Pendiente, marcadorDeCita: Marcador): readonly Marca[] {
  const deLaCita = marcadorDeCita(pendiente.pieza.fuente);
  const unSoloPaso = pendiente.tipo === 'ejemplo' && pendiente.pieza.pasos.length <= 1;
  return [...(deLaCita === undefined ? [] : [deLaCita]), ...(unSoloPaso ? (['un_solo_paso'] as const) : [])];
}

/** Los grupos salen en el orden en que aparece su primera pieza: un `Map` recuerda el orden de inserción. */
function agruparPorObjetivo(
  piezas: readonly { readonly objetivo: string | undefined; readonly pieza: PiezaPendiente }[],
): readonly GrupoRevision[] {
  const porObjetivo = new Map<string | undefined, PiezaPendiente[]>();
  for (const { objetivo, pieza } of piezas) {
    porObjetivo.set(objetivo, [...(porObjetivo.get(objetivo) ?? []), pieza]);
  }
  return [...porObjetivo].map(([objetivo, grupo]) => sinIndefinidos({ objetivo, piezas: grupo }));
}

// --- Rechazos ---

/** Busca la pieza en el borrador y le aplica la acción; si no está, `pieza_no_encontrada`. */
function sobrePieza(
  mesa: Mesa,
  id: string,
  accion: (mesa: Mesa, pendiente: Pendiente) => Resultado<Mesa>,
): Resultado<Mesa> {
  const pendiente = pendientesDelBorrador(mesa.borrador).find(({ pieza }) => pieza.id === id);
  return pendiente === undefined
    ? rechazarPorCausa('pieza_no_encontrada', `«${id}» no está entre las piezas pendientes de revisar.`)
    : accion(mesa, pendiente);
}

// --- Cambios sobre las listas del borrador ---

/** Un cambio sobre una lista de piezas con `id`, la que sea: la del borrador donde está la pieza. */
type CambioDeLista = <Pieza extends { readonly id: string }>(lista: readonly Pieza[]) => readonly Pieza[];

function quitar(id: string): CambioDeLista {
  return (lista) => lista.filter((pieza) => pieza.id !== id);
}

function conBorrador(mesa: Mesa, cambios: Partial<BorradorDominio>): Mesa {
  return { ...mesa, borrador: { ...mesa.borrador, ...cambios } };
}

function conAprobado(mesa: Mesa, cambios: Partial<ContenidoDominio>): Mesa {
  return { ...mesa, aprobado: { ...mesa.aprobado, ...cambios } };
}

/** Aplica el cambio a la lista del borrador donde está la pieza; el resto del borrador no se toca. */
function cambiarPieza(mesa: Mesa, pendiente: Pendiente, cambio: CambioDeLista): Mesa {
  const { borrador } = mesa;
  switch (pendiente.tipo) {
    case 'objetivo':
      return conBorrador(mesa, { objetivos: cambio(borrador.objetivos) });
    case 'item':
      return conBorrador(mesa, { items: cambio(borrador.items) });
    case 'categoria':
      return conBorrador(mesa, { categorias: cambio(borrador.categorias) });
    case 'tarea':
      return conBorrador(mesa, { tareas: cambio(borrador.tareas) });
    case 'ejemplo':
      return pendiente.aparte
        ? conBorrador(mesa, { ejemplos_resueltos: cambio(borrador.ejemplos_resueltos ?? []) })
        : conBorrador(mesa, { objetivos: cambiarEjemplosDe(borrador.objetivos, pendiente.objetivo, cambio) });
  }
}

function cambiarEjemplosDe(
  objetivos: readonly ObjetivoContenido[],
  id: string,
  cambio: CambioDeLista,
): readonly ObjetivoContenido[] {
  return objetivos.map((objetivo) =>
    objetivo.id === id ? { ...objetivo, ejemplos_resueltos: cambio(objetivo.ejemplos_resueltos) } : objetivo,
  );
}

// --- Descartar ---

function descartarPieza(mesa: Mesa, pendiente: Pendiente): Mesa {
  const sinLaPieza = cambiarPieza(mesa, pendiente, quitar(pendiente.pieza.id));
  switch (pendiente.tipo) {
    case 'objetivo':
      return sinLoQueCuelga(sinLaPieza, pendiente.pieza.id);
    case 'categoria':
      return sinLaCategoriaEnLosItems(sinLaPieza, pendiente.pieza.id);
    case 'tarea':
      // `mesa` aún tiene la tarea en el borrador: así se ve cuáles apuntaban a ella.
      return conBorrador(mesa, { tareas: sinLaTareaDescartada(mesa.borrador.tareas, pendiente.pieza) });
    case 'ejemplo':
    case 'item':
      return sinLaPieza;
  }
}

/** Al descartar un objetivo se van con él los ejemplos que iban aparte y los ítems que eran suyos. */
function sinLoQueCuelga(mesa: Mesa, objetivo: string): Mesa {
  const { borrador } = mesa;
  const cuelga = (pieza: { readonly objetivo: string }): boolean => pieza.objetivo === objetivo;
  return conBorrador(
    mesa,
    sinIndefinidos({
      ejemplos_resueltos: borrador.ejemplos_resueltos?.filter((ejemplo) => !cuelga(ejemplo)),
      items: borrador.items.filter((item) => !cuelga(item)),
    }),
  );
}

/**
 * Al descartar una categoría, los ítems del borrador que la tenían siguen pendientes, en el mismo sitio y
 * sin `categoria`: sin la propiedad, no con el valor `undefined`, que el formato del contenido trataría
 * igual pero que dejaría el fichero con una clave de más.
 */
function sinLaCategoriaEnLosItems(mesa: Mesa, categoria: string): Mesa {
  const sinCategoria = (item: ItemContenido): ItemContenido => {
    const { categoria: suya, ...resto } = item;
    return suya === categoria ? resto : item;
  };
  return conBorrador(mesa, { items: mesa.borrador.items.map(sinCategoria) });
}

// --- Aprobar ---

function aprobarPieza(mesa: Mesa, pendiente: Pendiente): Resultado<Mesa> {
  const rechazo = rechazoPorPendiente(mesa, pendiente);
  if (rechazo !== undefined) {
    return rechazo;
  }
  const sinLaPieza = cambiarPieza(mesa, pendiente, quitar(pendiente.pieza.id));
  return aceptar(entrarEnElAprobado(sinLaPieza, pendiente));
}

/** El rechazo de aprobar una pieza cuyo objetivo o cuya categoría siguen pendientes: primero el objetivo. */
function rechazoPorPendiente(mesa: Mesa, pendiente: Pendiente): Rechazo {
  const id = pendiente.pieza.id;
  const objetivo = objetivoSinAprobar(mesa, pendiente);
  if (objetivo !== undefined) {
    return rechazarPorCausa(
      'objetivo_pendiente',
      `No se puede aprobar «${id}»: su objetivo ${objetivo} sigue pendiente. Aprueba antes el objetivo.`,
    );
  }
  const categoria = pendiente.tipo === 'item' ? pendiente.pieza.categoria : undefined;
  const aprobada = mesa.aprobado.categorias.some(({ id }) => id === categoria);
  return categoria === undefined || aprobada
    ? undefined
    : rechazarPorCausa(
        'categoria_pendiente',
        `No se puede aprobar «${id}»: su categoría ${categoria} sigue pendiente. Aprueba antes la categoría.`,
      );
}

/**
 * El objetivo del que cuelga la pieza si no está en el aprobado (`undefined` si no cuelga de ninguno o ya
 * está). Un ejemplo que aún va dentro de su objetivo pendiente también cuenta: primero se aprueba el
 * objetivo, y sus ejemplos pasan a ir aparte.
 */
function objetivoSinAprobar(mesa: Mesa, pendiente: Pendiente): string | undefined {
  const objetivo = colgadoDe(pendiente);
  if (pendiente.tipo === 'objetivo' || objetivo === undefined) {
    return undefined;
  }
  const dentro = pendiente.tipo === 'ejemplo' && !pendiente.aparte;
  return dentro || !mesa.aprobado.objetivos.some(({ id }) => id === objetivo) ? objetivo : undefined;
}

/** Añade la pieza al final de su lista en el aprobado. `mesa` ya no la tiene en el borrador. */
function entrarEnElAprobado(mesa: Mesa, pendiente: Pendiente): Mesa {
  const { aprobado } = mesa;
  switch (pendiente.tipo) {
    case 'objetivo':
      return aprobarObjetivo(mesa, pendiente.pieza);
    case 'item':
      return conAprobado(mesa, { items: [...aprobado.items, pendiente.pieza] });
    case 'categoria':
      return conAprobado(mesa, { categorias: [...aprobado.categorias, pendiente.pieza] });
    case 'tarea':
      // `mesa` ya no tiene la tarea en el borrador, y esas son las pendientes por las que sigue la cadena.
      return conAprobado(mesa, { tareas: conLaTareaAprobada(aprobado.tareas, pendiente.pieza, mesa.borrador.tareas) });
    case 'ejemplo': {
      // El ejemplo que va aparte lleva `objetivo`, y dentro de su objetivo no: se quita y lo demás se conserva,
      // con la fuente y el diagrama si los tiene. Su tipo no declara `objetivo`; se le pone el de la pendiente.
      const { objetivo: suyo, ...dentro } = { ...pendiente.pieza, objetivo: pendiente.objetivo };
      const objetivos = aprobado.objetivos.map((objetivo) =>
        objetivo.id === suyo ? { ...objetivo, ejemplos_resueltos: [...objetivo.ejemplos_resueltos, dentro] } : objetivo,
      );
      return conAprobado(mesa, { objetivos });
    }
  }
}

/**
 * El objetivo entra sin sus ejemplos: siguen pendientes, y van aparte con el `objetivo` al que pertenecen. Entra
 * también sin `iconos_sugeridos` (la propiedad no está, no vale `undefined`): son solo del borrador (@MATE-10.6).
 * El `nombre` y el `icono` se conservan.
 */
function aprobarObjetivo(mesa: Mesa, objetivo: ObjetivoContenido): Mesa {
  const conAprobados = conAprobado(mesa, {
    objetivos: [...mesa.aprobado.objetivos, { ...sinPropiedad(objetivo, 'iconos_sugeridos'), ejemplos_resueltos: [] }],
  });
  if (objetivo.ejemplos_resueltos.length === 0) {
    return conAprobados;
  }
  const sueltos = objetivo.ejemplos_resueltos.map((ejemplo) => ({ ...ejemplo, objetivo: objetivo.id }));
  return conBorrador(conAprobados, { ejemplos_resueltos: [...(mesa.borrador.ejemplos_resueltos ?? []), ...sueltos] });
}

// --- Corregir ---

/** Lo que pide corregir una pieza: la pieza nueva tal como llega y las reglas con que se comprueba el nombre. */
interface PedidoDeCorreccion {
  readonly corregida: unknown;
  readonly reglas: ReglasDeNombre;
}

/**
 * Sustituye la pieza por `corregida` si pasa las comprobaciones de `primerRechazoDeLaCorreccion` y la mesa
 * resultante no repite ningún id. Valida `corregida` tal como está en el borrador (@MATE-4.8): un ejemplo
 * que va aparte se valida con su `objetivo`, venga o no en `corregida`, y se guarda con él; uno de dentro
 * de su objetivo se valida igual, pero se guarda tal como llega, sin `objetivo`.
 */
function corregirPieza(mesa: Mesa, pendiente: Pendiente, pedido: PedidoDeCorreccion): Resultado<Mesa> {
  const { corregida, reglas } = pedido;
  const validada = conObjetivoDelEjemplo(pendiente, corregida);
  const rechazo = primerRechazoDeLaCorreccion(mesa, pendiente, { recibida: corregida, validada, reglas });
  if (rechazo !== undefined) {
    return rechazo;
  }
  const id = pendiente.pieza.id;
  const guardada = conNombreLimpio(pendiente, pendiente.tipo === 'ejemplo' && pendiente.aparte ? validada : corregida);
  // El `as` es honesto: `falloDeLaPiezaSuelta` ha comprobado que `validada` es una pieza de su tipo, y
  // `guardada` es esa misma pieza o la que llegó, que solo se diferencia en el `objetivo` de un ejemplo.
  const sustituir: CambioDeLista = (lista) =>
    lista.map((pieza) => (pieza.id === id ? (guardada as typeof pieza) : pieza));
  const mesaNueva = cambiarPieza(mesa, pendiente, sustituir);
  // Se compara la mesa ya corregida: el objetivo viejo no está en ella, así que no choca con sus ejemplos.
  const repetido = idRepetido(mesaNueva);
  return repetido === undefined
    ? aceptar(mesaNueva)
    : rechazarElCampo('id', `No se guarda la corrección: el id «${repetido}» ya lo usa otra pieza.`);
}

/** El objetivo corregido se guarda con el nombre sin los espacios de los extremos (@MATE-10.5); lo demás, tal cual. */
function conNombreLimpio(pendiente: Pendiente, guardada: unknown): unknown {
  if (pendiente.tipo !== 'objetivo' || !esRegistro(guardada)) {
    return guardada;
  }
  const limpio = nombreLimpio(guardada['nombre']);
  return limpio === undefined ? guardada : { ...guardada, nombre: limpio };
}

/** Un ejemplo corregido se valida con el `objetivo` de la pieza que sustituye, venga o no en `corregida`. */
function conObjetivoDelEjemplo(pendiente: Pendiente, corregida: unknown): unknown {
  return pendiente.tipo === 'ejemplo' && esRegistro(corregida)
    ? { ...corregida, objetivo: pendiente.objetivo }
    : corregida;
}
