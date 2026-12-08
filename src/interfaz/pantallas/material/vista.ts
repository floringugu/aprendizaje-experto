import type { DocumentoDeMaterial } from '../../../aplicacion/mate/paginas-a-redactar.ts';
import type { DescargaDeUnDominio } from './vista-descarga.ts';

// Lo que comparten Material (`../mate-material.ts`) y sus partes en esta carpeta: las rutas, los textos fijos y la
// vista ya reunida. Está aparte porque `mate-material.ts` está en el tope de `max-lines`; el registro de pantallas no
// carga las subcarpetas (`registro-de-pantallas.ts`), así que esto no es una pantalla.

/** La ruta de Material: con `?dominio=<dominio>` es la pantalla del dominio y, sin él, la de elegir uno. */
export const RUTA_DE_MATERIAL = '/material';

/** Las rutas `POST` de esta pantalla; los formularios las llevan en su `action`. */
export const RUTA_DE_SUBIR = '/material/subir';

/** La pista del campo de ficheros (el de Material con dominio y el de la hoja): tipos que admite y topes. */
export const PISTA_DE_SUBIDA = 'PDF, PPTX o DOCX. Hasta 50 MB cada uno y 200 MB en total.';
export const RUTA_DE_LA_URL = '/material/url';
export const RUTA_DE_REDACTAR = '/material/redactar';

/** El texto de la decisión 7 de `pant-pantallas-material` para el límite de uso. */
export const TEXTO_DEL_LIMITE = 'Claude Code ha llegado a su límite de uso.';

/** El texto de la decisión 7 para cualquier otro fallo de la IA: no dice nada de lo que escribió `claude`. */
export const TEXTO_DEL_FALLO =
  'No se ha podido redactar el borrador. Tu material sigue guardado. Vuelve a intentarlo más tarde.';

/** Lo que dice el aviso del borrador (`#aviso-del-borrador`, el elemento que se sondea). */
export type EstadoDelBorrador =
  | { readonly estado: 'ninguno' }
  | { readonly estado: 'pendiente_de_revisar' }
  | { readonly estado: 'redactando' }
  | { readonly estado: 'fallo'; readonly texto: string };

/**
 * El resultado de añadir un fichero o una página a un dominio: la página lo enseña una vez y no vuelve a salir. De un
 * rechazo de origen `fichero`, `nombre` es el del fichero rechazado (sin él, no se eligió ninguno) y, de origen `url`, `url`
 * es la dirección que se intentó.
 */
export type ResultadoDeAnadir =
  | {
      readonly origen: 'fichero' | 'url';
      readonly ok: true;
      readonly nombre: string;
      readonly paginasSinTexto: readonly number[];
    }
  | {
      readonly origen: 'fichero' | 'url';
      readonly ok: false;
      readonly motivo: string;
      readonly url?: string;
      readonly nombre?: string;
    };

/** Todo lo que hace falta para pintar Material: el modelo ya reunido, sin la aplicación. */
export interface VistaDeMaterial {
  /** El dominio abierto; sin él, la página es la de elegir dominio. */
  readonly dominio?: string;
  /** Si el nombre escrito no vale (`dominioValido`): el motivo, en el campo del nombre. */
  readonly errorDelDominio?: string;
  /** Los dominios del índice de Hoy, para elegir uno. */
  readonly dominios: readonly string[];
  /**
   * Si se puede descargar lo aprobado de cada dominio de `dominios` (MATE-9). Un dominio que no sale aquí, porque su contenido
   * no se pudo leer, no lleva enlaces de descarga ni texto. Sin este campo, ninguno los lleva.
   */
  readonly descargas?: ReadonlyMap<string, DescargaDeUnDominio>;
  /** El material del dominio, tal como se añadió, con lo que dice cada PDF largo de sus páginas (`documentosDeMaterial`). */
  readonly documentos: readonly DocumentoDeMaterial[];
  readonly borrador: EstadoDelBorrador;
  /**
   * Los apartados con aviso de `apartadosDeMaterial` (MATE-10.9, 10.14): hoy, «Nombres e iconos de los objetivos», que lleva
   * a la revisión. Su marca va vacía si no hay propuesta. Sin este campo, ninguno sale.
   */
  readonly apartados?: readonly { readonly titulo: string; readonly marca: string }[];
  /**
   * Lo añadido desde la última vez que se abrió la página: un resultado por cada fichero de la última subida, en el orden
   * en que llegaron, y como mucho uno de la URL (el último).
   */
  readonly anadidos?: readonly ResultadoDeAnadir[];
  /**
   * Lo que dice la página de elegir dominio cuando una subida no ha añadido nada y no hay dominio al que volver (la
   * subida pasa de 200 MB o el dominio escrito no vale): el texto, sin escapar. Se enseña una vez.
   */
  readonly avisoDeSubida?: string;
}
