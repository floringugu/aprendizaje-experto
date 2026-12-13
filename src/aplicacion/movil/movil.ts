import type { Resultado } from '../comun/resultado.ts';

// Los casos de uso de la app del móvil que no existen en el PC (MOVI-2 a MOVI-8). Se suman a los de siempre en `Aplicacion`
// y solo funcionan en la que abre `abrirAplicacionDelMovil`, que recibe la nube y las notificaciones del móvil.

/** Lo que dice la pantalla de sincronizar (MOVI-5.12): la fecha de la última vez, como `AAAA-MM-DD`, y qué pasó. */
export interface EstadoDeSincronizacion {
  readonly fecha: string;
  readonly resultado: string;
}

export const RESULTADO_TERMINO = 'terminó';
export const RESULTADO_SIN_CONEXION = 'sin conexión: la copia se subirá al volver';
/** Por qué se rechaza abrir una sesión sin haber recogido nunca el material (MOVI-4.5): hay que conectarse una vez. */
export const MOTIVO_SIN_MATERIAL = 'hay_que_conectarse_una_vez';

/** Un dominio del material que tiene el móvil, con los ítems de cada objetivo. */
export interface MaterialDelMovil {
  readonly dominio: string;
  readonly objetivos: readonly { readonly id: string; readonly items: readonly string[] }[];
}

/** Un aviso local programado en el móvil (MOVI-6 a MOVI-8). `cuando` es la fecha y la hora locales, `AAAA-MM-DDTHH:MM`. */
export interface AvisoProgramado {
  readonly cuando: string;
  readonly texto: string;
  readonly de: 'repasos' | 'bucle';
}

export type PermisoDeAvisos = 'concedido' | 'negado';

/** Los avisos del sistema del móvil. Los programa la app, sin la nube y sin conexión. */
export interface Notificaciones {
  pedirPermiso(): Promise<PermisoDeAvisos>;
  /** Cancela todos los avisos programados y programa estos: la app reprograma entera al abrirse, al sincronizar y al terminar una sesión. */
  reemplazarAvisos(avisos: readonly AvisoProgramado[]): void;
}

/** Lo que muestra «Ajustes» de los avisos (MOVI-6). */
export interface AjustesDeAvisos {
  readonly encendidos: boolean;
  /** `HH:MM`, si los avisos están encendidos. */
  readonly hora?: string;
  /** Lo dice «Ajustes» cuando el sistema negó el permiso al encenderlos. */
  readonly avisoDelPermiso?: string;
}

export interface CasosDelMovil {
  /**
   * Sube a la nube la copia del progreso (la del móvil sustituye a la de la nube, en un lote atómico) y baja el material
   * publicado (MOVI-5). Sin conexión, la copia espera en el móvil y sube sola al volver la conexión. Un móvil sin progreso
   * recupera la copia de la nube en vez de pisarla (MOVI-5.13). Lo deja anotado para `consultarSincronizacion`.
   */
  sincronizar(): Promise<EstadoDeSincronizacion>;
  /** La pantalla de sincronizar: `undefined` si nunca se ha sincronizado. */
  consultarSincronizacion(): EstadoDeSincronizacion | undefined;
  /** Al abrirse: sincroniza si hay conexión, aplica los resultados llegados de la cola y recalcula los avisos (MOVI-5.6). */
  alAbrirLaApp(): Promise<void>;
  /** Vuelve la conexión: sale lo que esperaba (la copia, las peticiones) y se aplican los resultados (MOVI-2.4, MOVI-5.8). */
  alVolverLaConexion(): Promise<void>;
  /** Aplica los resultados de la cola que ya llegaron: el intento de una corrección cuenta con la fecha de la respuesta (MOVI-3). */
  recogerResultados(): Promise<void>;
  /** El material que tiene el móvil, sin tocar la nube. */
  consultarMaterialDelMovil(): readonly MaterialDelMovil[];
  /** El texto que la app enseña junto a un ítem o un documento: «La corrección llegará cuando el PC esté encendido.», etc. */
  avisoJuntoA(elemento: string): string | undefined;
  /** Enciende los avisos a la hora elegida y pide el permiso del sistema; si lo niega, quedan apagados (MOVI-6.2, MOVI-6.3). */
  encenderAvisos(peticion: { readonly hora: string }): Promise<Resultado<AjustesDeAvisos>>;
  apagarAvisos(): Resultado<AjustesDeAvisos>;
  consultarAjustesDeAvisos(): AjustesDeAvisos;
  /** Recalcula los avisos con las reglas de MOVI-7 y MOVI-8 y reprograma todos (MOVI-7.1). */
  recalcularAvisos(): void;
}
