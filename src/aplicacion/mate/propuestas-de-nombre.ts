import { ICONO_DE_RESPALDO } from '../../dominio/mate/nombre-e-icono.ts';
import { nombreDeRespaldo } from '../../dominio/pant/nombre-de-respaldo.ts';
import type { ObjetivoContenido } from '../comun/contenido.ts';
import type { Mesa, PropuestaDeNombreGuardada } from './mesa.ts';

// Las propuestas de nombre y de icono para los objetivos ya aprobados (MATE-10.7 a 10.13): qué objetivos faltan, cómo
// entran en el borrador, cómo pasan al aprobado y con qué nombre se enseña un objetivo. Lógica pura sobre la mesa:
// no lee ficheros ni pide nada a la IA (eso es `nombres-e-iconos.ts`).

/** Un objetivo aprobado al que le faltan el nombre y el icono: lo que se le cuenta a la IA para pedirlos (O3). */
export interface ObjetivoSinNombre {
  readonly objetivo: string;
  readonly instruccion: string;
}

/**
 * Los objetivos del aprobado, en su orden, que no tienen `nombre` o no tienen `icono` y que no tienen propuesta en
 * `propuestas_de_nombre` del borrador (MATE-10.7, 10.9). Los pendientes del borrador no cuentan: su nombre lo da la
 * redacción (MATE-10.1).
 */
export function objetivosSinNombre(mesa: Mesa): readonly ObjetivoSinNombre[] {
  const conPropuesta = new Set((mesa.borrador.propuestas_de_nombre ?? []).map(({ objetivo }) => objetivo));
  return mesa.aprobado.objetivos
    .filter(({ id, nombre, icono }) => (nombre === undefined || icono === undefined) && !conPropuesta.has(id))
    .map(({ id, instruccion }) => ({ objetivo: id, instruccion }));
}

/**
 * El borrador con las propuestas dadas añadidas a `propuestas_de_nombre`. Si ya había una del mismo `objetivo`, la
 * nueva la sustituye en su sitio. No toca nada más del borrador.
 */
export function conPropuestas(mesa: Mesa, nuevas: readonly PropuestaDeNombreGuardada[]): Mesa {
  // Una a una, para que también se sustituya si la misma lista nueva repite un objetivo.
  const propuestas = nuevas.reduce(anadirOSustituir, mesa.borrador.propuestas_de_nombre ?? []);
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
  const propuestas = mesa.borrador.propuestas_de_nombre ?? [];
  const objetivos = mesa.aprobado.objetivos.map((objetivo) => {
    const propuesta = propuestas.find(({ objetivo: id }) => id === objetivo.id);
    return propuesta === undefined ? objetivo : conLaPropuesta(objetivo, propuesta);
  });
  // Se separa la propiedad en vez de dejarla vacía: el borrador sin propuestas no la lleva (MATE-10.13).
  const borrador = sinPropiedad(mesa.borrador, 'propuestas_de_nombre');
  return { borrador, aprobado: { ...mesa.aprobado, objetivos } };
}

/** Una copia del origen sin esa propiedad (no con ella a `undefined`): el JSON que se guarda no la lleva. */
function sinPropiedad<Origen extends object, Clave extends keyof Origen>(
  origen: Origen,
  clave: Clave,
): Omit<Origen, Clave> {
  return Object.fromEntries(Object.entries(origen).filter(([nombre]) => nombre !== clave)) as Omit<Origen, Clave>;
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
