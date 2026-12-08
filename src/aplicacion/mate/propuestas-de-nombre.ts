import {
  fallaNombreEIcono,
  ICONO_DE_RESPALDO,
  iconosSugeridos,
  nombreLimpio,
  type FalloDeNombre,
  type ReglasDeNombre,
} from '../../dominio/mate/nombre-e-icono.ts';
import { nombreDeRespaldo } from '../../dominio/pant/nombre-de-respaldo.ts';
import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import { sinPropiedad } from '../../dominio/comun/sin-propiedad.ts';
import type { ObjetivoContenido } from '../comun/contenido.ts';
import { aceptar, rechazarElCampo, rechazarPorCausa, type Resultado } from '../comun/resultado.ts';
import type { Mesa, PropuestaDeNombreGuardada } from './mesa.ts';
import type { PropuestaDeNombre } from './nombres-e-iconos-tipos.ts';

// Las propuestas de nombre y de icono para los objetivos ya aprobados (MATE-10.7 a 10.13): qué objetivos faltan, cómo
// entran en el borrador, cómo pasan al aprobado y con qué nombre se enseña un objetivo. Lógica pura sobre la mesa:
// no lee ficheros ni pide nada a la IA (eso es `nombres-e-iconos.ts`).

/** Un objetivo aprobado al que le faltan el nombre y el icono: lo que se le cuenta a la IA para pedirlos (O3). */
export interface ObjetivoSinNombre {
  readonly objetivo: string;
  readonly instruccion: string;
}

/** Al objetivo aprobado le falta el `nombre` o el `icono`: la única regla de «sin nombre» (MATE-10.7, 10.14). */
const leFaltaNombreOIcono = ({ nombre, icono }: ObjetivoContenido): boolean =>
  nombre === undefined || icono === undefined;

/**
 * Los objetivos del aprobado, en su orden, que no tienen `nombre` o no tienen `icono` y que no tienen propuesta en
 * `propuestas_de_nombre` del borrador (MATE-10.7, 10.9). Los pendientes del borrador no cuentan: su nombre lo da la
 * redacción (MATE-10.1).
 */
export function objetivosSinNombre(mesa: Mesa): readonly ObjetivoSinNombre[] {
  const conPropuesta = new Set(propuestasDe(mesa).map(({ objetivo }) => objetivo));
  return mesa.aprobado.objetivos
    .filter((objetivo) => leFaltaNombreOIcono(objetivo) && !conPropuesta.has(objetivo.id))
    .map(({ id, instruccion }) => ({ objetivo: id, instruccion }));
}

/** El apartado de «Material» que lleva a la revisión «Nombres e iconos»: su título y la marca, vacía si no hay propuesta. */
export interface ApartadoDeLosNombres {
  readonly titulo: string;
  readonly marca: string;
}

export const TITULO_DE_LOS_NOMBRES = 'Nombres e iconos de los objetivos';
export const MARCA_POR_REVISAR = 'Por revisar';

/**
 * El apartado «Nombres e iconos de los objetivos» de «Material» (MATE-10.9, 10.14), o `undefined` si no sale. Con alguna
 * propuesta en `propuestas_de_nombre` sale con la marca «Por revisar», haya IA o no. Sin ninguna sale sin marca (`marca`
 * vacía) solo si no hay IA configurada (`hayIa` falso) y algún objetivo aprobado no tiene nombre o no tiene icono: sin IA
 * no llegan propuestas, y sin la fila la persona no tendría por dónde escribirlos (decisión del dueño, 08-12-2026). Con
 * IA, sin propuestas no sale: la aplicación pide los nombres que faltan al abrir (MATE-10.7).
 */
export function apartadoDeLosNombres(mesa: Mesa, hayIa: boolean): ApartadoDeLosNombres | undefined {
  if (propuestasDe(mesa).length > 0) {
    return { titulo: TITULO_DE_LOS_NOMBRES, marca: MARCA_POR_REVISAR };
  }
  const faltan = !hayIa && objetivosSinNombre(mesa).length > 0;
  return faltan ? { titulo: TITULO_DE_LOS_NOMBRES, marca: '' } : undefined;
}

/**
 * El borrador con las propuestas dadas añadidas a `propuestas_de_nombre`. Si ya había una del mismo `objetivo`, la
 * nueva la sustituye en su sitio. No toca nada más del borrador.
 */
export function conPropuestas(mesa: Mesa, nuevas: readonly PropuestaDeNombreGuardada[]): Mesa {
  // Una a una, para que también se sustituya si la misma lista nueva repite un objetivo.
  const propuestas = nuevas.reduce(anadirOSustituir, propuestasDe(mesa));
  return { ...mesa, borrador: { ...mesa.borrador, propuestas_de_nombre: propuestas } };
}

/** La lista con la propuesta: en el sitio de la del mismo objetivo si la había, y al final si no. */
function anadirOSustituir(
  lista: readonly PropuestaDeNombreGuardada[],
  nueva: PropuestaDeNombreGuardada,
): readonly PropuestaDeNombreGuardada[] {
  const hay = lista.some(({ objetivo }) => objetivo === nueva.objetivo);
  return hay ? lista.map((actual) => (actual.objetivo === nueva.objetivo ? nueva : actual)) : [...lista, nueva];
}

/**
 * La mesa tras aprobar los nombres y los iconos (MATE-10.13): cada propuesta pasa a su objetivo del aprobado, como
 * `nombre` e `icono` y sin `iconos_sugeridos`; lo demás del objetivo (instrucción, ejemplos, ítems) no cambia. Una
 * propuesta cuyo objetivo ya no está en el aprobado se descarta sin más. El borrador pierde la propiedad
 * `propuestas_de_nombre` entera, no la deja vacía.
 */
export function aprobarLasPropuestas(mesa: Mesa): Mesa {
  const propuestas = propuestasDe(mesa);
  const objetivos = mesa.aprobado.objetivos.map((objetivo) => {
    const propuesta = propuestas.find(({ objetivo: id }) => id === objetivo.id);
    return propuesta === undefined ? objetivo : conLaPropuesta(objetivo, propuesta);
  });
  // Se separa la propiedad en vez de dejarla vacía: el borrador sin propuestas no la lleva (MATE-10.13).
  const borrador = sinPropiedad(mesa.borrador, 'propuestas_de_nombre');
  return { borrador, aprobado: { ...mesa.aprobado, objetivos } };
}

/** El objetivo con el nombre y el icono de la propuesta, y sin los iconos sugeridos, que no pasan al aprobado. */
function conLaPropuesta(objetivo: ObjetivoContenido, propuesta: PropuestaDeNombreGuardada): ObjetivoContenido {
  return { ...sinPropiedad(objetivo, 'iconos_sugeridos'), nombre: propuesta.nombre, icono: propuesta.icono };
}

/** El nombre y el icono con que se enseña un objetivo (PANT-14.2). */
export interface NombreEIcono {
  readonly nombre: string;
  readonly icono: string;
}

/**
 * Una sola respuesta a «con qué nombre y con qué icono se enseña este objetivo aprobado» (MATE-10.12, PANT-14.2):
 * el de `propuesta`, si la hay (una propuesta o un cambio sin aprobar manda sobre lo
 * aprobado); si no, el suyo, si tiene `nombre` e `icono`; y si no, el nombre de respaldo
 * (`nombreDeRespaldo(instruccion, maximo)`) con `ICONO_DE_RESPALDO`.
 */
export function nombreEIconoDelObjetivo(
  objetivo: ObjetivoContenido,
  propuesta: PropuestaDeNombreGuardada | undefined,
  maximo: number,
): NombreEIcono {
  if (propuesta !== undefined) {
    return { nombre: propuesta.nombre, icono: propuesta.icono };
  }
  if (objetivo.nombre !== undefined && objetivo.icono !== undefined) {
    return { nombre: objetivo.nombre, icono: objetivo.icono };
  }
  return { nombre: nombreDeRespaldo(objetivo.instruccion, maximo), icono: ICONO_DE_RESPALDO };
}

/** Lo que se saca de la respuesta de la IA a la petición de nombres (O3). */
export interface PropuestasDeLaIa {
  /** Las que valen, listas para `conPropuestas`: con los 11 iconos sugeridos ya completados (MATE-10.20). */
  readonly propuestas: readonly PropuestaDeNombreGuardada[];
  /** Las que no valen, con el `motivo` para la persona (MATE-10.10): no se guardan y el objetivo se vuelve a pedir. */
  readonly apartadas: readonly { readonly objetivo: string; readonly motivo: string }[];
}

/**
 * Lo que dice la IA, tal como llega y sin validar, convertido en propuestas y apartadas. La forma es
 * `{ objetivos: [{ id, nombre, icono, iconos_sugeridos }] }` (`RedactorIa.redactar`); lo que no tiene esa forma se
 * ignora, sin lanzar: la respuesta de una IA puede ser cualquier cosa.
 * - Solo cuentan los `id` que están en `pedidos`: lo que la IA da de más se ignora. Si un `id` sale varias veces, solo
 *   la primera.
 * - Cada una se valida con `fallaNombreEIcono(nombre, icono, reglas)`. Si falla, va a `apartadas` con `objetivo` el
 *   `id` y `motivo` el del fallo o, si no lo trae, `le falta el nombre` / `le falta el icono` (MATE-10.2, 10.10).
 * - Si vale, la propuesta lleva el nombre limpio (`nombreLimpio`), el icono, y `iconos_sugeridos` de
 *   `iconosSugeridos(icono, dicho, reglas.catalogo)` (MATE-10.16, 10.20). Nunca `escrita_por_la_persona`.
 */
export function propuestasDeLaIa(
  respuesta: unknown,
  pedidos: ReadonlySet<string>,
  reglas: ReglasDeNombre,
): PropuestasDeLaIa {
  const propuestas: PropuestaDeNombreGuardada[] = [];
  const apartadas: { readonly objetivo: string; readonly motivo: string }[] = [];
  for (const { id, registro } of registrosPedidos(respuesta, pedidos)) {
    const validado = validarNombreEIcono(registro.nombre, registro.icono, reglas);
    if (validado.valido) {
      const sugeridos = iconosSugeridos(validado.icono, registro.iconos_sugeridos, reglas.catalogo);
      propuestas.push({ objetivo: id, nombre: validado.nombre, icono: validado.icono, iconos_sugeridos: sugeridos });
    } else {
      apartadas.push({ objetivo: id, motivo: validado.fallo.motivo ?? `le falta el ${validado.fallo.falta}` });
    }
  }
  return { propuestas, apartadas };
}

/** Lo que puede traer cada objetivo de la respuesta de la IA: todo sin comprobar. */
interface CamposDeLaIa {
  readonly id?: unknown;
  readonly nombre?: unknown;
  readonly icono?: unknown;
  readonly iconos_sugeridos?: unknown;
}

/** Un objetivo de la respuesta de la IA, con su `id` ya comprobado. */
interface RegistroDeLaIa {
  readonly id: string;
  readonly registro: CamposDeLaIa;
}

/**
 * Los objetivos de la respuesta que se pidieron, sin repetir el `id` (vale el primero). Lo que no tiene la forma
 * `{ objetivos: [{ id, … }] }` no sale: la respuesta de una IA puede ser cualquier cosa.
 */
function registrosPedidos(respuesta: unknown, pedidos: ReadonlySet<string>): readonly RegistroDeLaIa[] {
  const vistos = new Set<string>();
  return objetivosDeLaRespuesta(respuesta).flatMap((registro) => {
    const id = registro.id;
    if (typeof id !== 'string' || !pedidos.has(id) || vistos.has(id)) {
      return [];
    }
    vistos.add(id);
    return [{ id, registro }];
  });
}

/** La lista `objetivos` de la respuesta, solo con los elementos que son objetos. */
function objetivosDeLaRespuesta(respuesta: unknown): readonly CamposDeLaIa[] {
  if (!esRegistro(respuesta)) {
    return [];
  }
  const { objetivos } = respuesta as { readonly objetivos?: unknown };
  return Array.isArray(objetivos) ? (objetivos as unknown[]).filter(esRegistro) : [];
}

/** Si el valor es un objeto con propiedades (no `null` ni una lista). */
function esRegistro(valor: unknown): valor is CamposDeLaIa {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** El resultado de mirar un nombre y un icono: los valores limpios, o el fallo. */
type NombreEIconoValidado =
  | { readonly valido: true; readonly nombre: string; readonly icono: string }
  | { readonly valido: false; readonly fallo: FalloDeNombre };

/** Valida el par con las reglas y, si vale, lo da ya con el nombre limpio y con tipos de texto. */
function validarNombreEIcono(nombre: unknown, icono: unknown, reglas: ReglasDeNombre): NombreEIconoValidado {
  const fallo = fallaNombreEIcono(nombre, icono, reglas);
  if (fallo !== undefined) {
    return { valido: false, fallo };
  }
  // Sin fallo, `fallaNombreEIcono` ya garantiza que el nombre y el icono son textos: TypeScript no lo sabe.
  return { valido: true, nombre: String(nombreLimpio(nombre)), icono: icono as string };
}

/** Lo que pone la marca de una propuesta que es de la IA y que la persona no ha cambiado (MATE-10.11). */
export const MARCA_DE_LA_IA = 'Propuesto por la IA';

/**
 * Las filas de la revisión «Nombres e iconos» (MATE-10.11, 10.14, 10.17), en el orden del aprobado: un objetivo
 * aprobado sale si tiene propuesta en el borrador o si le falta el nombre o el icono (sin propuesta, la persona lo
 * escribe). Cada fila:
 * - `objetivo` el del aprobado; `instruccion` también, pero solo si la fila no tiene nombre (`nombre` vacío): con
 *   nombre va `''`, porque la pantalla enseña el nombre y no la instrucción (MATE-10.11, 10.14);
 * - `nombre` e `icono` los de la propuesta; sin propuesta, los suyos si los tiene, y si no `''` e `ICONO_DE_RESPALDO`;
 * - `marca`: `MARCA_DE_LA_IA` si hay propuesta y no lleva `escrita_por_la_persona`; si no, `''`;
 * - `rejilla`: `[icono, ...iconos_sugeridos]` de la propuesta, o `[]` si no tiene sugeridos (se enseña el catálogo
 *   entero, MATE-10.14).
 */
export function filasDeLaRevision(mesa: Mesa): readonly PropuestaDeNombre[] {
  return mesa.aprobado.objetivos.flatMap((objetivo) => {
    const propuesta = propuestaDe(mesa, objetivo.id);
    return propuesta !== undefined || leFaltaNombreOIcono(objetivo) ? [filaDeLaRevision(objetivo, propuesta)] : [];
  });
}

/** Las propuestas de nombre del borrador, vacías si no hay ninguna. */
const propuestasDe = (mesa: Mesa): readonly PropuestaDeNombreGuardada[] => mesa.borrador.propuestas_de_nombre ?? [];

/** La propuesta del borrador para ese objetivo, si la hay. */
export function propuestaDe(mesa: Mesa, objetivo: string): PropuestaDeNombreGuardada | undefined {
  return propuestasDe(mesa).find((propuesta) => propuesta.objetivo === objetivo);
}

/** La fila de un objetivo: lo de la propuesta manda sobre lo aprobado, y lo que falta se rellena. */
function filaDeLaRevision(
  objetivo: ObjetivoContenido,
  propuesta: PropuestaDeNombreGuardada | undefined,
): PropuestaDeNombre {
  const icono = propuesta?.icono ?? objetivo.icono ?? ICONO_DE_RESPALDO;
  const nombre = propuesta?.nombre ?? objetivo.nombre ?? '';
  return {
    objetivo: objetivo.id,
    // La instrucción solo sirve para reconocer un objetivo sin nombre (MATE-10.14): con nombre la pantalla no la enseña,
    // y con ella a la vista se colaría el texto de la instrucción donde MATE-10.11 pide ver solo el nombre.
    instruccion: nombre === '' ? objetivo.instruccion : '',
    marca: marcaDe(propuesta),
    nombre,
    icono,
    // Sin sugeridos la rejilla va vacía: la pantalla enseña entonces el catálogo entero (MATE-10.14).
    rejilla: propuesta?.iconos_sugeridos === undefined ? [] : [icono, ...propuesta.iconos_sugeridos],
  };
}

/** La marca solo es para una propuesta de la IA que la persona no ha tocado (MATE-10.11). */
function marcaDe(propuesta: PropuestaDeNombreGuardada | undefined): string {
  const esDeLaIa = propuesta !== undefined && propuesta.escrita_por_la_persona === undefined;
  return esDeLaIa ? MARCA_DE_LA_IA : '';
}

/** El icono elegido de un objetivo y los iconos sugeridos que se le ofrecen al lado (MATE-10.17). */
export interface IconosDelObjetivo {
  readonly elegido: string;
  /** Los 11 sugeridos tal como están guardados; vacía si no tiene (entonces se enseña el catálogo entero, MATE-10.14). */
  readonly sugeridos: readonly string[];
}

/**
 * El icono elegido y los sugeridos de un objetivo del borrador, o `undefined` si no está en el borrador (MATE-10.17). Se
 * mira primero la propuesta de `propuestas_de_nombre` y, si no hay, la pieza pendiente del borrador con ese id: si
 * están las dos, manda la propuesta. Un objetivo ya aprobado sin propuesta ni pieza pendiente tampoco está «en el
 * borrador», salvo que le falte el nombre o el icono: sin IA es la fila que la persona rellena a mano y necesita su
 * catálogo entero (MATE-10.14). Sin icono el elegido es `ICONO_DE_RESPALDO`; sin sugeridos, la lista va vacía.
 */
export function rejillaDelObjetivo(mesa: Mesa, objetivo: string): IconosDelObjetivo | undefined {
  const origen =
    propuestaDe(mesa, objetivo) ??
    mesa.borrador.objetivos.find(({ id }) => id === objetivo) ??
    aprobadoSinNombre(mesa, objetivo);
  if (origen === undefined) {
    return undefined;
  }
  // La propuesta y la pieza pendiente guardan lo mismo con la misma forma: `icono` e `iconos_sugeridos` opcionales.
  return { elegido: origen.icono ?? ICONO_DE_RESPALDO, sugeridos: origen.iconos_sugeridos ?? [] };
}

/** El objetivo aprobado con ese id al que le falta el nombre o el icono, si lo hay (MATE-10.14). */
function aprobadoSinNombre(mesa: Mesa, objetivo: string): ObjetivoContenido | undefined {
  return mesa.aprobado.objetivos.find((aprobado) => aprobado.id === objetivo && leFaltaNombreOIcono(aprobado));
}

/**
 * La mesa con el cambio de la persona en la propuesta de `cambio.objetivo` (MATE-10.12, 10.14). Rechaza con `causa`
 * `objetivo_no_encontrado` si el aprobado no tiene ese objetivo. La propuesta nueva sale de la que hay (o, sin
 * ella, del nombre y el icono del objetivo aprobado) con `cambio` encima, y si aún le falta el icono, con
 * `ICONO_DE_RESPALDO`. Se valida con `fallaNombreEIcono`: rechaza con `campo` `nombre` o `icono` y el motivo del
 * fallo (o «Le falta el nombre.» / «Le falta el icono.»), y no cambia nada. Si vale: nombre limpio,
 * `escrita_por_la_persona: true` y, si la propuesta anterior tenía `iconos_sugeridos`, estos con
 * `iconosSugeridos(icono, sugeridos, catalogo)` para que no repitan el icono nuevo y sigan siendo 11. Sin sugeridos
 * antes, sin sugeridos ahora. Se guarda con `conPropuestas`.
 */
export function corregirLaPropuesta(
  mesa: Mesa,
  cambio: { readonly objetivo: string; readonly nombre?: string; readonly icono?: string },
  reglas: ReglasDeNombre,
): Resultado<Mesa> {
  const { objetivo } = cambio;
  const aprobado = mesa.aprobado.objetivos.find(({ id }) => id === objetivo);
  if (aprobado === undefined) {
    return rechazarPorCausa('objetivo_no_encontrado', 'Ese objetivo no está en el contenido aprobado.');
  }
  const anterior = propuestaDe(mesa, objetivo);
  const { nombre, icono } = nombreEIconoConElCambio(aprobado, anterior, cambio);
  const validado = validarNombreEIcono(nombre, icono, reglas);
  if (!validado.valido) {
    return rechazarElCampo(validado.fallo.falta, validado.fallo.motivo ?? `Le falta el ${validado.fallo.falta}.`);
  }
  // Los sugeridos se rehacen para que no repitan el icono nuevo y sigan siendo 11; sin sugeridos antes, sin ahora.
  const sugeridos = anterior?.iconos_sugeridos;
  const rehechos = sugeridos && iconosSugeridos(validado.icono, sugeridos, reglas.catalogo);
  return aceptar(conPropuestas(mesa, [propuestaDeLaPersona(objetivo, validado, rehechos)]));
}

/** El nombre y el icono tras el cambio: parten de la propuesta, o del objetivo aprobado si no la hay. */
function nombreEIconoConElCambio(
  aprobado: ObjetivoContenido,
  anterior: PropuestaDeNombreGuardada | undefined,
  cambio: { readonly nombre?: string; readonly icono?: string },
): { readonly nombre: string | undefined; readonly icono: string } {
  return {
    nombre: cambio.nombre ?? anterior?.nombre ?? aprobado.nombre,
    icono: cambio.icono ?? anterior?.icono ?? aprobado.icono ?? ICONO_DE_RESPALDO,
  };
}

/** La propuesta que escribe la persona, con el nombre ya limpio y sin marca de la IA. */
function propuestaDeLaPersona(
  objetivo: string,
  validado: Extract<NombreEIconoValidado, { readonly valido: true }>,
  iconosSugeridosRehechos: readonly string[] | undefined,
): PropuestaDeNombreGuardada {
  return {
    objetivo,
    nombre: validado.nombre,
    icono: validado.icono,
    ...sinIndefinidos({ iconos_sugeridos: iconosSugeridosRehechos }),
    escrita_por_la_persona: true,
  };
}

/**
 * El nombre y el icono con que se enseña cada objetivo aprobado, en su orden, con `nombreEIconoDelObjetivo` y la
 * propuesta del borrador de ese objetivo, si la hay.
 */
export function nombresDeLosObjetivos(
  mesa: Mesa,
  maximo: number,
): readonly ({ readonly objetivo: string } & NombreEIcono)[] {
  return mesa.aprobado.objetivos.map((objetivo) => ({
    objetivo: objetivo.id,
    ...nombreEIconoDelObjetivo(objetivo, propuestaDe(mesa, objetivo.id), maximo),
  }));
}
