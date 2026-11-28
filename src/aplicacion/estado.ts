import type { RecorridoDeRuta } from '../dominio/ruta.ts';
import type { ContenidoValidado } from './contenido.ts';
import type { Dependencias } from './dependencias.ts';
import { dominioValido } from './dominio-valido.ts';
import * as PARTES from './estado-partes.ts';
import { contenidoDeFicheros, contenidoValidado } from './mesa-guardada.ts';
import type { Resultado } from './resultado.ts';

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

/**
 * Ejecuta el caso de uso con el dominio pedido. Antes de leer nada, rechaza con `dominioValido` el dominio
 * que no se puede poner en una ruta. Si el dominio no existe, o su contenido no cumple el formato (D16),
 * rechaza la petición en vez de lanzar un error (ver `contenidoValidado`).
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
  const contenido = contenidoValidado(dominio, contenidoDeFicheros(entorno.dependencias.ficheros)(dominio));
  return contenido.ok ? caso({ contenido: contenido.valor, estado: entorno.persona.estadoDe(dominio) }) : contenido;
}

/** Hasta que la persona termina el diagnóstico de un dominio, no hace nada más en él (@DIAG-1.1). */
export function diagnosticoPendiente(estado: EstadoDominio): boolean {
  return estado.avance.fase === 'diagnostico';
}

export const MOTIVO_DIAGNOSTICO_PENDIENTE = 'Primero hay que terminar el diagnóstico.';
export const MOTIVO_DIAGNOSTICO_TERMINADO = 'El diagnóstico de este dominio ya está terminado.';
