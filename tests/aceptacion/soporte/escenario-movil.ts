import type { ContenidoDominio } from '../../../src/aplicacion/comun/contenido.ts';
import type { EstadoDeSincronizacion } from '../../../src/aplicacion/movil/movil.ts';
import type { Nube } from '../../../src/aplicacion/movil/nube.ts';
import type { ServicioDelPc } from '../../../src/aplicacion/movil/servicio.ts';
import type { EstadoRedactarMovil, EstadoRevisarMovil, CorreccionEnEspera, SesionDeLasReglas } from './estado-movil.ts';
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
  /** Cuántos servidores de red escuchaban al empezar el escenario: el servicio del PC no debe añadir ninguno (MOVI-2.9). */
  servidoresAlEmpezar = 0;
  // Lo que sigue es el estado que los pasos de MOVI guardan además de la app: vive y muere con el escenario, no en `WeakMap` de módulo.
  /** El emulador de las reglas de seguridad, abierto solo en MOVI-1. */
  reglas: SesionDeLasReglas | undefined;
  /** Lo que mostraba la pantalla de sincronizar al abrirla y lo que devolvió la última sincronización (MOVI-5). */
  sincronizacionVistaEnPantalla: EstadoDeSincronizacion | undefined;
  ultimaSincronizacion: EstadoDeSincronizacion | undefined;
  /** Cuántas veces se había corregido el ítem antes de dejar su petición en curso (MOVI-4). */
  correccionesPrevias = 0;
  /** Cuántos ítems de repaso de los avisos se han reservado ya: el siguiente se llama `R<n+1>` (MOVI-6). */
  itemsDeRepasoReservados = 0;
  /** La corrección de la IA que espera a que el escenario diga qué niveles llegan (MOVI-3.5) y cuántas peticiones había antes del reintento. */
  correccionEnEspera: CorreccionEnEspera | undefined;
  peticionesAntesDelReintento: number | undefined;
  readonly redactar: EstadoRedactarMovil = { trozosAntesDelPedido: 0 };
  readonly revisar: EstadoRevisarMovil = {
    itemsDelBorrador: [],
    borradorPreparado: false,
    feedbackInicialDe: new Map(),
  };
  /** Lo que el PC tiene aprobado ahora: de ahí sale el material del móvil (hasta que se congela) y el del preparador. */
  readonly contenidoDelPc: (dominio: string) => ContenidoDominio | undefined;
  readonly dominiosDelPc: () => readonly string[];
  private congelado: ReadonlyMap<string, ContenidoDominio> | undefined;

  constructor(
    reloj: RelojDePrueba,
    contenidoDelPc: (dominio: string) => ContenidoDominio | undefined,
    dominiosDelPc: () => readonly string[],
  ) {
    this.contenidoDelPc = contenidoDelPc;
    this.dominiosDelPc = dominiosDelPc;
    this.externosDelMovil = new Externos(
      reloj,
      (dominio) => this.materialDelMovil().contenido(dominio),
      () => this.materialDelMovil().dominios(),
    );
    this.externosDelPreparador = new Externos(reloj, contenidoDelPc, dominiosDelPc);
  }

  private materialDelMovil(): {
    contenido: (dominio: string) => ContenidoDominio | undefined;
    dominios: () => readonly string[];
  } {
    if (!this.materialRecogido) {
      return { contenido: () => undefined, dominios: () => [] };
    }
    const congelado = this.congelado;
    return congelado === undefined
      ? { contenido: this.contenidoDelPc, dominios: this.dominiosDelPc }
      : { contenido: (dominio) => congelado.get(dominio), dominios: () => [...congelado.keys()] };
  }

  /** Desde aquí, el material del móvil es el que ya tiene: lo que el PC apruebe después no le llega sin sincronizar. */
  congelarElMaterial(contenidos: ReadonlyMap<string, ContenidoDominio>): void {
    this.congelado ??= new Map([...contenidos].map(([dominio, contenido]) => [dominio, structuredClone(contenido)]));
  }

  /** El móvil no tiene ningún material (MOVI-5.9, MOVI-4.5): ni el que recogió ni el que escribió al sincronizar. */
  quitarElMaterial(): void {
    this.materialRecogido = false;
    ['dominios.json', ...this.dominiosDelPc().map((dominio) => `contenido/${dominio}.json`)].forEach((ruta) => {
      this.externosDelMovil.ficheros.olvidar(ruta);
    });
  }

  /** Lo que baja del PC es el de siempre: sin sincronizar, el móvil no lo tiene. */
  externosDe(quien: Exclude<QuienEsQuien, 'pc'>): Externos {
    return quien === 'movil' ? this.externosDelMovil : this.externosDelPreparador;
  }
}
