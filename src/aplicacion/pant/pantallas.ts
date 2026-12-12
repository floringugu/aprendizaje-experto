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

/**
 * El color con el que una pantalla pinta un rango o una fase: el nombre de su variable de color en el tema, sin los guiones (como
 * `NombreDeColor`). Cada uno lleva su texto en `<color>-tinta`. `sin-rango` es el gris de lo que aún no tiene rango (PANT-13).
 */
export type ColorDeRango =
  | 'rango-bronce'
  | 'rango-plata'
  | 'rango-oro'
  | 'rango-diamante'
  | 'sin-rango'
  | 'fase-novato'
  | 'fase-intermedio'
  | 'fase-avanzado'
  | 'fase-experto';

/** Lo que Hoy enseña del rango de un dominio, que es su fase (PANT-10, MAST-12). */
export interface RangoDeUnDominio {
  /** «Novato», «Intermedio», «Avanzado» o «Experto», escrito siempre; sin nombre mientras el dominio esté en el diagnóstico. */
  readonly nombre?: string | undefined;
  readonly color: ColorDeRango;
}

/** A qué pantalla lleva tocar un dominio de Hoy (PANT-10.3). */
interface DestinoDeUnDominio {
  readonly pantalla: 'progreso';
  readonly dominio: string;
}

/** Un objetivo de un dominio en Hoy, con su estado en la ruta. */
interface ObjetivoDeHoy {
  readonly objetivo: string;
  readonly estado: EstadoEnRuta;
}

/**
 * Un dominio en Hoy. Mientras su diagnóstico esté pendiente, también si aún no se ha abierto, no se
 * enseña nada más de él: lo primero es el diagnóstico (DIAG-1.1). Un dominio cuyo contenido no se puede
 * leer sale con el motivo, para que la persona sepa qué fichero revisar.
 */
export type DominioDeHoy =
  | {
      readonly dominio: string;
      readonly estado: 'diagnostico_pendiente';
      readonly rango?: RangoDeUnDominio | undefined;
    }
  | {
      readonly dominio: string;
      readonly estado: 'en_curso';
      /** Su fase, con su nombre y su color (PANT-10.1). Opcional: sin él, el modelo es el de siempre. */
      readonly rango?: RangoDeUnDominio | undefined;
      /** Lo que abre tocar el dominio: su «Progreso» (PANT-10.3). */
      readonly alTocar?: DestinoDeUnDominio | undefined;
      readonly fase: Fase;
      readonly objetivos: readonly ObjetivoDeHoy[];
      /** Si tiene algún repaso o prueba de retención con fecha de ahora o anterior. */
      readonly repasosPendientes: boolean;
      /**
       * El «Examen final» del dominio (TARE-2.1, TARE-2.2, ticket `tare-examen-pantallas`): `ofrecido` si están dominados todos
       * sus objetivos, `al_dominar_todos` si no. Opcional: sin él, Hoy no dice nada del examen final.
       */
      readonly examenFinal?: 'ofrecido' | 'al_dominar_todos' | undefined;
      /**
       * Las tareas de práctica del dominio (TARE-1.1, ticket `tare-practica-pantallas`): cuántas lleva practicadas de las que tiene el
       * contenido aprobado (`consultarTareas`). Solo en la fase `avanzado_experto`, y solo si `consultarTareas` acepta; si no, sin
       * la clave: Hoy no enseña ni el botón «Tarea de práctica» ni el bloque «Tareas de práctica».
       */
      readonly tareas?: { readonly practicadas: number; readonly total: number } | undefined;
    }
  | {
      readonly dominio: string;
      readonly estado: 'no_se_puede_abrir';
      readonly motivo: string;
      readonly rango?: RangoDeUnDominio | undefined;
    };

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
   * Opcional: sin él, el modelo es el de siempre.
   */
  readonly aviso?: string | undefined;
  /**
   * `TEXTO_DE_LA_TARJETA` de los rangos (`tarjetaDeRangos`) la primera vez que se abre Hoy en una instalación nueva, justo detrás
   * del aviso (PANT-12.1). Se da por vista al enseñarse, aunque la persona no haga nada con ella (PANT-12.2), y no sale más, ni
   * tras reiniciar el servidor (PANT-12.3, PANT-12.4). Opcional: sin él, el modelo es el de siempre.
   */
  readonly tarjetaDeRangos?: string | undefined;
}

/**
 * La insignia que va en una esquina del círculo del objetivo (PANT-14): una `medalla` para Bronce (con su `nivel`, «I» a «III»), Plata
 * y Oro, y una `gema` para Diamante. `rango` es el nombre del rango, sin nivel.
 */
export interface InsigniaDeRango {
  readonly forma: 'medalla' | 'gema';
  readonly rango: string;
  readonly nivel?: string;
}

/** Una fila de «Progreso»: un objetivo, con su parada en el camino y su fila en la lista (PANT-11). */
export interface ObjetivoDeProgreso {
  readonly objetivo: string;
  /** El nombre corto con que se enseña el objetivo y su icono: los de `nombresDeLosObjetivos` (PANT-14.2), con el de respaldo si aún no los tiene. El caso de uso siempre los pone; son opcionales porque `tests/aceptacion/pasos/material-nombres-iconos-revision.ts` los lee con una aserción a `{ nombre?: string; icono?: string }` que, con campos obligatorios, el lint da por innecesaria (deuda: que un ticket de aceptación la quite y estos campos pasen a obligatorios). */
  readonly nombre?: string | undefined;
  readonly icono?: string | undefined;
  /** La insignia de su rango; sin ella, el objetivo está sin practicar o cerrado (el cerrado lleva el candado en su lugar). */
  readonly insignia?: InsigniaDeRango | undefined;
  /** El color de su parada: el de su rango; `sin-rango` (gris) si está sin practicar o cerrado (PANT-11.2). */
  readonly color: ColorDeRango;
  /** Si va con un candado: solo el objetivo cerrado (PANT-11.2). */
  readonly candado: boolean;
  /** Lo que dice la lista: «Sin practicar», «Cerrado», «Bronce I» a «Bronce III», «Plata», «Oro» o «Diamante» (PANT-11.3). */
  readonly rango: string;
  /** Solo en Bronce: la barra hacia el umbral de dominio (PANT-11.4). `acierto` y `umbral` son fracciones; `texto`, «45 %». */
  readonly barra?: { readonly acierto: number; readonly umbral: number; readonly texto: string } | undefined;
  /** Solo en Plata y en Oro: la fecha de la próxima prueba de retención, `AAAA-MM-DD`; la frase «Próxima prueba: …» es de la interfaz (PANT-11.5). */
  readonly proximaPrueba?: string | undefined;
}

/**
 * «Progreso» de un dominio: sus objetivos en el orden del contenido (MAST-2), que la pantalla enseña como un camino de paradas y,
 * debajo, como una lista (PANT-11.1). Sin clasificaciones, comparaciones, comunidad, racha ni puntos (PANT-11.7): el modelo no
 * lleva nada de eso.
 */
export interface ModeloDeProgreso extends ConTema {
  readonly pantalla: 'progreso';
  readonly dominio: string;
  readonly objetivos: readonly ObjetivoDeProgreso[];
}

/**
 * En qué punto está el ítem que toca en la Sesión de práctica. El feedback no es un paso del modelo: sale de
 * `declararConfianza` (o de `responderItem` en un reintento) y la pantalla lo guarda hasta el `GET` siguiente.
 * - `pregunta`: el ítem, ya presentado (queda en curso, MATE-7.1), y el contexto con el que se responde. Sin la
 *   respuesta correcta: `ItemPresentado` no la lleva (RECU-1.2).
 * - `confianza`: el ítem ya tiene una respuesta que espera la confianza (CALI-1.1); `respuesta` es la que dio.
 * - `instruccion`: lo que toca es la instrucción de un objetivo (AYUD-4), que la pantalla enseña en fichas. Se da
 *   Al terminarla, `estudiarInstruccion` la saca de la cola y lo que toca pasa a ser lo que viene detrás (AYUD-6.7).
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
   * aviso o no (PANT-9.5, PANT-9.6).
   */
  readonly queEsEstaAplicacion: string;
}

/** Lo que la pantalla muestra, como datos y no como HTML (el HTML lo arma `src/interfaz/pantallas/`). */
export type ModeloDePantalla = ModeloDeHoy | ModeloDePractica | ModeloDeAjustes | ModeloDeProgreso;

export type NombreDePantalla = ModeloDePantalla['pantalla'];

/**
 * Desde dónde llega la petición (PANT-1.1, PANT-1.2): el servidor solo atiende al propio PC; un dispositivo que no lo es no ve
 * ninguna pantalla. La decide el servidor por la dirección de quien pide.
 */
export type OrigenDeLaPeticion = 'propio_pc' | 'otro_dispositivo';

interface PeticionPantalla {
  /**
   * Desde dónde llega: el propio PC ve las pantallas sin clave ni QR (PANT-1.1) y otro dispositivo se rechaza con la causa
   * `otro_dispositivo` y sin nada del progreso (PANT-1.2). Provisional: mientras exista el emparejamiento, sin `desde` manda
   * `dispositivo`; `pant-impl-sin-emparejamiento` lo quita, y con él `dispositivo`, y `desde` pasa a ser obligatorio.
   */
  readonly desde?: OrigenDeLaPeticion | undefined;
  /** El token que dio `emparejar`; sin él, o con uno que no está emparejado, se rechaza. Se quita con el emparejamiento. */
  readonly dispositivo?: string | undefined;
  readonly pantalla: NombreDePantalla;
  /** El dominio de la pantalla que es de uno (`practica` y `progreso`); las demás no lo miran. */
  readonly dominio?: string | undefined;
}

export interface CasosDePantallas {
  /**
   * Sin dispositivo emparejado rechaza sin devolver nada del progreso (PANT-1.2, PANT-1.4, PANT-1.5). `practica`
   * sin `dominio`, o con un dominio que no se puede abrir, también rechaza. Abrir `practica` presenta el ítem que
   * toca: lo deja en curso (MATE-7.1), igual que `presentarItem`. `progreso`, como `practica`, sin `dominio` o con un dominio que
   * no se puede abrir también rechaza; abrirla no escribe nada.
   */
  abrirPantalla(peticion: PeticionPantalla): Resultado<ModeloDePantalla>;
  /**
   * El texto de la tarjeta de los rangos (PANT-12.5), el que enseña el «?» de «Progreso»: siempre, la haya visto ya la persona o
   * no (PANT-12.6), y sin darla por vista. Dice las semanas de las pruebas de retención que haya configuradas (MAST-7). Sin
   * dispositivo emparejado rechaza como `abrirPantalla`.
   */
  tarjetaDeRangos(peticion: {
    readonly desde?: OrigenDeLaPeticion | undefined;
    readonly dispositivo?: string | undefined;
  }): Resultado<string>;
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
