import type { EstadoEnRuta } from '../../dominio/mast/ruta.ts';
import type { Fase } from '../mast/dominio.ts';
import type { Preferencias } from './preferencias.ts';
import type { Resultado } from '../comun/resultado.ts';

// La puerta entre el servidor y la aplicación (PANT-1.2): sin dispositivo emparejado no se ve nada. Cada
// pantalla arma su modelo en su fichero, `pantalla-<pantalla>.ts` (PANT, «Una pantalla por fichero»).

/** Un objetivo de un dominio en Hoy, con su estado en la ruta. */
export interface ObjetivoDeHoy {
  readonly objetivo: string;
  readonly estado: EstadoEnRuta;
}

/**
 * Un dominio en Hoy. Mientras su diagnóstico esté pendiente, también si aún no se ha abierto, no se
 * enseña nada más de él: lo primero es el diagnóstico (DIAG-1.1). Un dominio cuyo contenido no se puede
 * leer sale con el motivo, para que la persona sepa qué fichero revisar.
 */
export type DominioDeHoy =
  | { readonly dominio: string; readonly estado: 'diagnostico_pendiente' }
  | {
      readonly dominio: string;
      readonly estado: 'en_curso';
      readonly fase: Fase;
      readonly objetivos: readonly ObjetivoDeHoy[];
      /** Si tiene algún repaso o prueba de retención con fecha de ahora o anterior. */
      readonly repasosPendientes: boolean;
    }
  | { readonly dominio: string; readonly estado: 'no_se_puede_abrir'; readonly motivo: string };

/** Hoy: los dominios del índice (`dominios.json`), en su orden. Sin plazos ni fechas de fin (§17.7). */
export interface ModeloDeHoy {
  readonly pantalla: 'hoy';
  readonly dominios: readonly DominioDeHoy[];
}

/**
 * Lo que la pantalla muestra, como datos y no como HTML (el HTML lo arma `src/interfaz/pantallas/`). Los
 * datos de `practica` los fija el ticket `pant-pantallas` en su siguiente parte.
 */
export type ModeloDePantalla =
  | ModeloDeHoy
  | { readonly pantalla: 'practica' }
  | { readonly pantalla: 'ajustes'; readonly preferencias: Preferencias };

export type NombreDePantalla = ModeloDePantalla['pantalla'];

interface PeticionPantalla {
  /** El token que dio `emparejar`; sin él, o con uno que no está emparejado, se rechaza. */
  readonly dispositivo?: string | undefined;
  readonly pantalla: NombreDePantalla;
}

export interface CasosDePantallas {
  /** Sin dispositivo emparejado rechaza sin devolver nada del progreso (PANT-1.2, PANT-1.4, PANT-1.5). */
  abrirPantalla(peticion: PeticionPantalla): Resultado<ModeloDePantalla>;
}
