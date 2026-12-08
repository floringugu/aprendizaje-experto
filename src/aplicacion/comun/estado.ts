import type { RecorridoDeRuta } from '../../dominio/mast/ruta.ts';
import type { ContenidoValidado } from './contenido.ts';
import type { Dependencias } from './dependencias.ts';
import { dominioValido } from './dominio-valido.ts';
import * as PARTES from './estado-partes.ts';
import { contenidoDeFicheros, contenidoValidado } from '../mate/mesa-guardada.ts';
import { rechazarPorCausa, type Resultado } from './resultado.ts';

type Partes = typeof PARTES;

/**
 * Lo que la aplicación sabe de una persona en un dominio: una parte por área, con el nombre de su línea en
 * `estado-partes.ts` (`estado.avance`, `estado.respuestas`…). Cada parte guarda lo de su área y solo lo
 * cambia con sus métodos, así que la forma en que se guarda no sale de su módulo. Ninguna parte conoce a
 * otra: lo que toca a varias lo hace el caso de uso que lo necesita, que es quien sabe en qué orden
 * (`registrarIntentoYReevaluar`, `terminarDiagnostico`).
 */
export type EstadoDominio = { readonly [Nombre in keyof Partes]: InstanceType<Partes[Nombre]> };

/** El estado de un dominio que la persona acaba de abrir: cada parte, recién creada. */
function estadoNuevo(): EstadoDominio {
  const partes = Object.entries(PARTES).map(([nombre, Parte]) => [nombre, new Parte()]);
  return Object.fromEntries(partes) as EstadoDominio;
}

/** Progreso de una persona en todos sus dominios. Por ahora vive en memoria. */
export class EstadoPersona {
  private readonly dominios = new Map<string, EstadoDominio>();

  estadoDe(dominio: string): EstadoDominio {
    const existente = this.dominios.get(dominio);
    if (existente !== undefined) {
      return existente;
    }
    const nuevo = estadoNuevo();
    this.dominios.set(dominio, nuevo);
    return nuevo;
  }

  /** El estado de cada dominio que la persona ha abierto, en el orden en que los abrió. */
  get todosLosDominios(): ReadonlyMap<string, EstadoDominio> {
    return this.dominios;
  }

  /**
   * Cuántos cambios que se guardan en `progreso.json` lleva la persona (PANT-2): la suma de los `cambios` de
   * cada parte de cada dominio que los cuenta (`respuestas`, `avance`, `ayuda` y `repasos`; `sesion` no se
   * guarda). Solo crece, así que quien guarda compara con el valor del último guardado para saber si hay algo
   * nuevo. Una parte nueva que se guarde solo tiene que llevar su getter `cambios`: aquí no cambia nada.
   */
  get cambios(): number {
    const partes = [...this.dominios.values()].flatMap((estado) => Object.values(estado));
    // `in` mira también el prototipo, donde viven los getters: las partes sin `cambios` (`sesion`) no suman.
    return partes.reduce((total, parte) => ('cambios' in parte ? total + parte.cambios : total), 0);
  }
}

/** Lo que comparten todos los casos de uso de una persona: sus dependencias y su estado. */
export interface Entorno {
  readonly dependencias: Dependencias;
  readonly persona: EstadoPersona;
}

/** El contenido de un dominio y el estado de la persona en él. */
export interface Situacion {
  readonly contenido: ContenidoValidado;
  readonly estado: EstadoDominio;
}

/** El estado de cada objetivo del dominio en la ruta de la persona, y cuál es el actual. */
export function recorridoDeRuta(situacion: Situacion): RecorridoDeRuta {
  return situacion.estado.avance.recorrerRuta(situacion.contenido.objetivos.map((objetivo) => objetivo.id));
}

/** La `causa` del rechazo de un dominio que aún no tiene ningún objetivo aprobado: Hoy lo salta. */
export const CAUSA_SIN_NADA_APROBADO = 'sin_nada_aprobado';

/**
 * Ejecuta el caso de uso con el dominio pedido. Antes de leer nada, rechaza con `dominioValido` el dominio
 * que no se puede poner en una ruta. Si su contenido no cumple el formato (D16), rechaza la petición en vez de
 * lanzar un error (ver `contenidoValidado`). Si no hay contenido aprobado, o no tiene ningún objetivo (el
 * dominio solo tiene material y borrador, o se deshizo su primera aprobación), rechaza con la `causa`
 * `CAUSA_SIN_NADA_APROBADO` y manda a revisar el borrador en Material.
 */
export function enDominio<T>(
  entorno: Entorno,
  dominio: string,
  caso: (situacion: Situacion) => Resultado<T>,
): Resultado<T> {
  const valido = dominioValido(dominio);
  if (!valido.ok) {
    return valido;
  }
  const leido = contenidoDeFicheros(entorno.dependencias.ficheros)(dominio);
  const contenido = leido === undefined ? undefined : contenidoValidado(dominio, leido);
  if (contenido?.ok === false) {
    return contenido;
  }
  if (contenido === undefined || contenido.valor.objetivos.length === 0) {
    return rechazarPorCausa(
      CAUSA_SIN_NADA_APROBADO,
      `El dominio «${dominio}» aún no tiene nada aprobado: revisa su borrador en Material.`,
    );
  }
  return caso({ contenido: contenido.valor, estado: entorno.persona.estadoDe(dominio) });
}
