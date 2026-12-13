import type { ContenidoDominio } from '../../../src/aplicacion/comun/contenido.ts';
import type { Dependencias } from '../../../src/aplicacion/comun/dependencias.ts';
import type { Nube } from '../../../src/aplicacion/movil/nube.ts';
import type { ServicioDelPc } from '../../../src/aplicacion/movil/servicio.ts';
import { Externos } from './externos.ts';
import { NotificacionesDePrueba } from './notificaciones-de-prueba.ts';
import { NubeEnMemoria } from './nube-en-memoria.ts';
import type { RelojDePrueba } from './reloj.ts';
import { vistaEnMemoria } from './vista-de-la-nube.ts';
import type { VistaDeLaNube } from './vista-de-la-nube.ts';

/**
 * Quién es cada app de un escenario @MOVI: la persona 0 es el móvil, la 1 el PC y la 3 un móvil aparte, el preparador, que
 * practica para dejar en la nube una copia del progreso que no es la del móvil del escenario (no escribe en la nube).
 */
export type QuienEsQuien = 'movil' | 'pc' | 'preparador';
export const PERSONA_DEL_PC = 1;
export const PERSONA_PREPARADORA = 3;

type Puertos = Pick<Dependencias, 'nube' | 'notificaciones'>;

/**
 * Lo que comparten los pasos de MOVI: la nube de prueba y el almacenamiento propio del móvil (un `Externos` aparte), con el
 * servicio del PC y los avisos del sistema. En un escenario @MOVI la persona 0 es la app del móvil; el PC es el `Externos` de
 * siempre. Lo que hay en la nube lo miran los pasos en sus documentos (el contrato de `rutas.ts`), no a través de otra app.
 *
 * El material del móvil es el contenido aprobado del PC tal como esté hasta que un paso lo congela (`congelarElMaterial`): desde
 * entonces el móvil solo tiene lo que tenía y lo que baje de la nube al sincronizar. Así lo que el PC publica después no llega
 * al móvil sin sincronizar (MOVI-5.3).
 */
export class EscenarioMovil {
  activo = false;
  readonly nube = new NubeEnMemoria();
  /** Cómo miran la nube los pasos: la de memoria, salvo en MOVI-1, que usa el emulador. */
  vista: VistaDeLaNube = vistaEnMemoria(this.nube);
  readonly clienteDelMovil = this.nube.cliente();
  /** El puerto `Nube` que recibe la app del móvil: el cliente en memoria, o `NubeDelEmulador` en MOVI-1. */
  nubeDelMovil: Nube = this.clienteDelMovil;
  readonly clienteDelPreparador = this.nube.cliente();
  readonly clienteDelServicio = this.nube.cliente();
  readonly notificaciones = new NotificacionesDePrueba();
  readonly externosDelMovil: Externos;
  readonly externosDelPreparador: Externos;
  /** Si el móvil no ha recogido nunca el material, no tiene ninguno. */
  materialRecogido = true;
  /** El «ahora» que declaró el escenario con «Dado que es el …», para fijar el reloj tras preparar lo pasado. */
  instanteActual: Date | undefined;
  /** El servicio que ya se creó (aunque esté parado); `servicioEnMarcha` dice si está oyendo la cola. */
  servicio: ServicioDelPc | undefined;
  servicioEnMarcha = false;
  private congelado: ReadonlyMap<string, ContenidoDominio> | undefined;

  constructor(
    reloj: RelojDePrueba,
    contenidoDelPc: (dominio: string) => ContenidoDominio | undefined,
    dominiosDelPc: () => readonly string[],
  ) {
    this.externosDelMovil = new Externos(
      reloj,
      (dominio) => this.materialDelMovil(contenidoDelPc, dominiosDelPc).contenido(dominio),
      () => this.materialDelMovil(contenidoDelPc, dominiosDelPc).dominios(),
    );
    this.externosDelPreparador = new Externos(reloj, contenidoDelPc, dominiosDelPc);
  }

  private materialDelMovil(
    contenidoDelPc: (dominio: string) => ContenidoDominio | undefined,
    dominiosDelPc: () => readonly string[],
  ): { contenido: (dominio: string) => ContenidoDominio | undefined; dominios: () => readonly string[] } {
    if (!this.materialRecogido) {
      return { contenido: () => undefined, dominios: () => [] };
    }
    const congelado = this.congelado;
    return congelado === undefined
      ? { contenido: contenidoDelPc, dominios: dominiosDelPc }
      : { contenido: (dominio) => congelado.get(dominio), dominios: () => [...congelado.keys()] };
  }

  /** Desde aquí, el material del móvil es el que ya tiene: lo que el PC apruebe después no le llega sin sincronizar. */
  congelarElMaterial(contenidos: ReadonlyMap<string, ContenidoDominio>): void {
    this.congelado ??= new Map([...contenidos].map(([dominio, contenido]) => [dominio, structuredClone(contenido)]));
  }

  /** El móvil no tiene ningún material (MOVI-5.9, MOVI-4.5): ni el que recogió ni el que escribió al sincronizar. */
  quitarElMaterial(dominios: readonly string[]): void {
    this.materialRecogido = false;
    ['dominios.json', ...dominios.map((dominio) => `contenido/${dominio}.json`)].forEach((ruta) => {
      this.externosDelMovil.ficheros.olvidar(ruta);
    });
  }

  /** Lo que baja del PC es el de siempre: sin sincronizar, el móvil no lo tiene. */
  externosDe(quien: Exclude<QuienEsQuien, 'pc'>): Externos {
    return quien === 'movil' ? this.externosDelMovil : this.externosDelPreparador;
  }

  /** Lo que la app recibe además de lo de siempre: la nube con su conexión propia y, en el móvil, los avisos del sistema. */
  puertosDe(quien: QuienEsQuien): Puertos {
    if (quien === 'movil') {
      return { nube: this.nubeDelMovil, notificaciones: this.notificaciones };
    }
    return {};
  }
}
