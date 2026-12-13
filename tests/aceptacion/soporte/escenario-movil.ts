import type { ContenidoDominio } from '../../../src/aplicacion/comun/contenido.ts';
import type { Dependencias } from '../../../src/aplicacion/comun/dependencias.ts';
import type { ServicioDelPc } from '../../../src/aplicacion/movil/servicio.ts';
import { Externos } from './externos.ts';
import { NotificacionesDePrueba } from './notificaciones-de-prueba.ts';
import { NubeEnMemoria } from './nube-en-memoria.ts';
import type { RelojDePrueba } from './reloj.ts';

/** Quién es cada app de un escenario @MOVI: la persona 0 es el móvil, la 1 el PC y la 2 un móvil que solo mira la nube. */
export type QuienEsQuien = 'movil' | 'pc' | 'observador';
export const PERSONA_DEL_PC = 1;
export const PERSONA_OBSERVADORA = 2;

type Puertos = Pick<Dependencias, 'nube' | 'notificaciones'>;

/**
 * Lo que comparten los pasos de MOVI: la nube de prueba y el almacenamiento propio del móvil (un `Externos` aparte, que no ve el
 * contenido del PC hasta recoger el material), con el servicio del PC y los avisos del sistema. En un escenario @MOVI la persona 0
 * es la app del móvil; el PC es el `Externos` de siempre. Para saber qué tiene la nube, el observador es otro móvil, siempre con
 * conexión, que sincroniza y mira (así los pasos no dependen de cómo se guarda cada documento).
 */
export class EscenarioMovil {
  activo = false;
  readonly nube = new NubeEnMemoria();
  readonly clienteDelMovil = this.nube.cliente();
  readonly clienteDelObservador = this.nube.cliente();
  readonly clienteDelServicio = this.nube.cliente();
  readonly notificaciones = new NotificacionesDePrueba();
  readonly externosDelMovil: Externos;
  readonly externosDelObservador: Externos;
  /** Si el móvil ya recogió el material, lo que tiene es el contenido aprobado del PC tal como esté; si no, nada. */
  materialRecogido = false;
  servicio: ServicioDelPc | undefined;

  constructor(
    reloj: RelojDePrueba,
    contenidoDelPc: (dominio: string) => ContenidoDominio | undefined,
    dominiosDelPc: () => readonly string[],
  ) {
    this.externosDelMovil = new Externos(
      reloj,
      (dominio) => (this.materialRecogido ? contenidoDelPc(dominio) : undefined),
      () => (this.materialRecogido ? dominiosDelPc() : []),
    );
    this.externosDelObservador = new Externos(
      reloj,
      () => undefined,
      () => [],
    );
  }

  externosDe(quien: Exclude<QuienEsQuien, 'pc'>): Externos {
    return quien === 'movil' ? this.externosDelMovil : this.externosDelObservador;
  }

  /** Lo que la app recibe además de lo de siempre: la nube con su conexión propia y, en el móvil, los avisos del sistema. */
  puertosDe(quien: QuienEsQuien): Puertos {
    if (quien === 'movil') {
      return { nube: this.clienteDelMovil, notificaciones: this.notificaciones };
    }
    return quien === 'observador' ? { nube: this.clienteDelObservador } : {};
  }
}
