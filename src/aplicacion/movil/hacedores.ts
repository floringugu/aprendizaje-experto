import type { Dependencias } from '../comun/dependencias.ts';
import type { Resultado } from '../comun/resultado.ts';
import type { CasosDeRevision } from '../mate/revision-del-material.ts';
import type { Nube } from './nube.ts';
import type { ResultadoConRechazo } from './resultados.ts';
import { MOTIVO_POR_DEFECTO, type PeticionDeLaNube } from './rutas.ts';

// Lo que comparten los hacedores del servicio del PC (`hacer-corregir.ts`, `hacer-redactar.ts`, `hacer-revisar.ts`): cada uno
// hace un tipo de petición y devuelve cómo acabó; escribirlo en la nube lo hace el servicio, siempre igual.

/** Lo que un hacedor necesita del servicio: las dependencias del PC, la nube, la revisión, cómo publicar el material y a dónde van sus fallos. */
export interface ContextoDelServicio {
  readonly dependencias: Dependencias;
  readonly nube: Nube;
  /** La revisión de MATE del servicio: una sola, porque guarda en memoria el hueco de deshacer de cada dominio. */
  readonly revision: CasosDeRevision;
  /** Publica en la nube el material aprobado que cambió desde la última vez (`publicar-material.ts`). */
  publicarElMaterial(): Promise<void>;
  /** A dónde va un fallo que no debe cambiar el desenlace de la petición (publicar tras revisar): el del servicio. */
  readonly alError: (error: unknown) => void;
}

/** Cómo acabó una petición: `hecha` con su resultado, o `error` con un `ResultadoConRechazo`. */
export interface Desenlace {
  readonly estado: 'hecha' | 'error';
  readonly resultado: Readonly<Record<string, unknown>>;
}

/** Hace una petición ya reclamada. No lanza por lo que pueda salir mal con la IA o con los ficheros: lo devuelve como `error`. */
export type Hacedor = (contexto: ContextoDelServicio, peticion: PeticionDeLaNube) => Promise<Desenlace>;

/**
 * El desenlace `error` de un rechazo de los casos de MATE o de RECU: `motivo` es su `causa` o, si no la tiene, su `campo`; `texto` es
 * su `motivo`, la frase que ve la persona. `extra` se añade al resultado (`documentoEnElPc` en redactar).
 */
export function desenlaceDeUnRechazo(
  rechazo: Extract<Resultado<unknown>, { readonly ok: false }>,
  extra?: Pick<ResultadoConRechazo, 'documentoEnElPc'>,
): Desenlace {
  // Un rechazo sin `causa` ni `campo` (los hay, como «No existe el dominio») llega con este código genérico.
  const motivo = rechazo.causa ?? rechazo.campo ?? MOTIVO_POR_DEFECTO;
  return { estado: 'error', resultado: { motivo, texto: rechazo.motivo, ...extra } };
}
