import type { EstadoEnRuta } from '../../dominio/mast/ruta.ts';
import type { Fase } from '../mast/dominio.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Pendiente } from '../mate/mesa.ts';
import type { PeticionPieza } from '../mate/revision-del-material.ts';
import type { FichaDePieza } from './fichas-del-borrador.ts';
import type { Preferencias } from './preferencias.ts';
import type { Resultado } from '../comun/resultado.ts';
import type { SelectorDeTema, TemaVisible } from './temas.ts';
import type {
  ContextoRespuesta,
  EjemploPresentado,
  InstruccionPresentada,
  ItemPresentado,
  Sesion,
} from '../comun/sesiones.ts';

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

/** El tema con el que se pinta una pantalla (PANT-4.1): el elegido, con sus colores resueltos, en claro y en oscuro, como datos. */
interface ConTema {
  readonly tema: TemaVisible;
}

/** Hoy: los dominios del índice (`dominios.json`), en su orden. Sin plazos ni fechas de fin (§17.7). */
export interface ModeloDeHoy extends ConTema {
  readonly pantalla: 'hoy';
  readonly dominios: readonly DominioDeHoy[];
  /**
   * `TEXTO_DEL_AVISO` (aviso.ts) la primera vez que se abre Hoy en una instalación nueva, y no sale más (PANT-9.1,
   * PANT-9.3, PANT-9.4). Se da por visto al enseñarse; no hay que aceptarlo y no bloquea ninguna pantalla (PANT-9.2).
   * Opcional hasta que impl lo escriba: sin él, el modelo es el de siempre.
   */
  readonly aviso?: string | undefined;
}

/**
 * En qué punto está el ítem que toca en la Sesión de práctica. El feedback no es un paso del modelo: sale de
 * `declararConfianza` (o de `responderItem` en un reintento) y la pantalla lo guarda hasta el `GET` siguiente.
 * - `pregunta`: el ítem, ya presentado (queda en curso, MATE-7.1), y el contexto con el que se responde. Sin la
 *   respuesta correcta: `ItemPresentado` no la lleva (RECU-1.2).
 * - `confianza`: el ítem ya tiene una respuesta que espera la confianza (CALI-1.1); `respuesta` es la que dio.
 * - `instruccion`: lo que toca es la instrucción de un objetivo (AYUD-4), que la pantalla enseña en fichas. Se da
 *   por vista pidiendo el modelo con `instruccionVista`; hasta que `ayud-primera-sesion` la ponga en la sesión, no sale.
 * - `autoexplicacion`: lo que toca es explicar con las propias palabras el porqué de la instrucción de un objetivo
 *   (AYUD-6.2, intermedio y avanzado), que se enseña de solo lectura. Al escribirla, `escribirAutoexplicacion` la saca de
 *   la cola y el ejemplo del objetivo pasa a ser lo que toca (AYUD-6.8).
 * - `ejemplo`: lo que toca es un ejemplo resuelto (AYUD-1), con los pasos que no se han retirado; la pantalla lo enseña en
 *   fichas y, al terminarlo, llama a `estudiarEjemplo`, que lo saca de la cola.
 * - `sin_items`: la sesión no tiene ningún ítem por presentar, o no hay ninguna sesión en curso.
 */
export type PasoDePractica =
  | { readonly paso: 'pregunta'; readonly item: ItemPresentado; readonly contexto: ContextoRespuesta }
  | { readonly paso: 'confianza'; readonly item: ItemPresentado; readonly respuesta: string }
  | { readonly paso: 'instruccion'; readonly instruccion: InstruccionPresentada }
  | { readonly paso: 'autoexplicacion'; readonly instruccion: InstruccionPresentada }
  | { readonly paso: 'ejemplo'; readonly ejemplo: EjemploPresentado }
  | { readonly paso: 'sin_items' };

/**
 * La Sesión de práctica de un dominio: la sesión en curso, que con el diagnóstico pendiente es el diagnóstico
 * (DIAG-1.1), y el paso del primer ítem que queda por presentar.
 */
export interface ModeloDePractica extends ConTema {
  readonly pantalla: 'practica';
  readonly dominio: string;
  /** El tipo de la sesión en curso; `diagnostico` mientras el diagnóstico esté pendiente. */
  readonly sesion: Sesion['tipo'];
  readonly paso: PasoDePractica;
}

/** Ajustes: las preferencias y, con los temas (PANT-4), el selector de tema; el modo es `preferencias.tema`. */
export interface ModeloDeAjustes extends ConTema {
  readonly pantalla: 'ajustes';
  readonly preferencias: Preferencias;
  /** Los temas que se pueden elegir y el elegido. */
  readonly selectorDeTema: SelectorDeTema;
  /**
   * El apartado «Qué es esta aplicación» (`APARTADO_DEL_AVISO`): `TEXTO_DEL_AVISO`, siempre, se haya visto ya el
   * aviso o no (PANT-9.5, PANT-9.6). Opcional hasta que impl lo escriba.
   */
  readonly queEsEstaAplicacion?: string | undefined;
}

/** Lo que la pantalla muestra, como datos y no como HTML (el HTML lo arma `src/interfaz/pantallas/`). */
export type ModeloDePantalla = ModeloDeHoy | ModeloDePractica | ModeloDeAjustes;

export type NombreDePantalla = ModeloDePantalla['pantalla'];

interface PeticionPantalla {
  /** El token que dio `emparejar`; sin él, o con uno que no está emparejado, se rechaza. */
  readonly dispositivo?: string | undefined;
  readonly pantalla: NombreDePantalla;
  /** El dominio de la pantalla que es de uno (`practica`); las demás no lo miran. */
  readonly dominio?: string | undefined;
  /**
   * Solo `practica`: la persona ya vio la instrucción que toca, y el modelo sigue por lo que viene detrás. No guarda
   * nada: cada petición que la lleva se salta las instrucciones del principio de la sesión.
   */
  readonly instruccionVista?: true | undefined;
}

export interface CasosDePantallas {
  /**
   * Sin dispositivo emparejado rechaza sin devolver nada del progreso (PANT-1.2, PANT-1.4, PANT-1.5). `practica`
   * sin `dominio`, o con un dominio que no se puede abrir, también rechaza. Abrir `practica` presenta el ítem que
   * toca: lo deja en curso (MATE-7.1), igual que `presentarItem`.
   */
  abrirPantalla(peticion: PeticionPantalla): Resultado<ModeloDePantalla>;
  /**
   * Las fichas de las piezas pendientes del borrador del dominio, para la pantalla «Revisión del material»
   * (`fichasDelBorrador`, fichas-del-borrador.ts). No escribe nada. Rechaza con `campo` `dominio` el que no pasa
   * `dominioValido`, antes de leer; y con los mismos rechazos que la revisión (`leerMesa`, de MATE) si el contenido
   * no sirve para revisar.
   */
  fichasDelBorrador(peticion: PeticionDominio): Resultado<readonly FichaDePieza[]>;
  /**
   * El SVG del `diagrama` de una pieza pendiente del borrador, tal como lo escribió la IA (`diagramaDeLaPieza`). Rechaza
   * como `fichasDelBorrador` y, además, con `causa` `pieza_no_encontrada` si la pieza no está en el borrador y con
   * `sin_diagrama` si no trae diagrama. Es lo que sirve la ruta de la imagen del diagrama.
   */
  diagramaDeLaPieza(peticion: PeticionPieza): Resultado<string>;
  /**
   * La pieza pendiente del borrador con ese id, tal como está guardada (`Pendiente`, de mesa.ts: con su tipo y, en un
   * ejemplo, su objetivo y si va aparte), para rellenar el formulario de «Corregir». No escribe nada. Rechaza como
   * `fichasDelBorrador` y, además, con `causa` `pieza_no_encontrada` si la pieza no está en el borrador.
   */
  piezaDelBorrador(peticion: PeticionPieza): Resultado<Pendiente>;
}
