import { sinIndefinidos } from '../../dominio/comun/sin-indefinidos.ts';
import type { Dependencias } from '../comun/dependencias.ts';
import { dominioValido } from '../comun/dominio-valido.ts';
import { apuntarRedactado, documentosDelMaterial, guardarDocumento } from './material-guardado.ts';
import type { Mesa } from './mesa.ts';
import { catalogoDeIconos, reglasDeNombre } from './nombres-de-objetivos.ts';
import { escribirBorrador, leerMesa } from './mesa-guardada.ts';
import type { PeticionDominio } from '../comun/peticiones.ts';
import type { Ficheros, LibreOffice, PaginaDescargada, PeticionDeRedaccion, ReservadosDe } from '../comun/puertos.ts';
import { aprobadoParaLaIa, incorporarEntrega, peticionDeReservados, type Apartada } from './redaccion.ts';
import type { Resultado } from '../comun/resultado.ts';
import { aceptar, rechazarElCampo, rechazarPorCausa } from '../comun/resultado.ts';
import { lecturaParaRedactar, type DocumentoDeMaterial } from './paginas-a-redactar.ts';
import type { TrozoDePaginas } from './trozos-de-paginas.ts';
import type { CasosDeRevision, FuenteAbierta, PeticionPieza } from './revision-del-material.ts';
import { textoDelHtml } from './texto-html.ts';
import { paginasSinTexto, textoDelPdf } from './texto-pdf.ts';

/** Las `causa` con las que `anadirMaterial` y `redactarBorrador` rechazan; el servicio del móvil las traduce a sus motivos. */
export const CAUSA_DOCUMENTO_SIN_TEXTO = 'documento_sin_texto';
export const CAUSA_SIN_IA = 'sin_ia';

// Material del dominio y borradores que redacta una IA (MATE, plan §17.6). Nada de lo que está en el
// borrador llega a una sesión: las sesiones solo leen `contenido/<dominio>.json` (MATE-6).

// Los escenarios leen el borrador con estos tipos; se definen en mesa.ts, con la mesa de la revisión.
export type { BorradorDominio, EjemploDeObjetivoAprobado } from './mesa.ts';

/** Material que añade la persona: un fichero (PDF, PPTX o DOCX) o una URL (MATE-1.1). */
type PeticionMaterial =
  | { readonly dominio: string; readonly nombre: string; readonly bytes: Uint8Array }
  | { readonly dominio: string; readonly url: string };

/** Lo que la aplicación hizo con el borrador que entregó la IA (MATE-2.3). */
export interface BorradorRedactado {
  /** Una por pieza apartada: la propiedad del formato del contenido que le falta (`feedback`, `pasos`…). */
  readonly apartadas: readonly Apartada[];
}

/** Lo que da añadir material cuando se añade (@MATE-1.7, @MATE-1.8). */
export interface MaterialAnadido {
  /**
   * Las páginas del documento que no tienen texto, contadas desde 1 y en orden: la persona ve el aviso con esa
   * lista. Va siempre, vacía si todas tienen texto; una página web, que es una sola página, da `[]`.
   */
  readonly paginasSinTexto: readonly number[];
}

/**
 * Un documento del material del que la IA redacta piezas: su nombre o su URL, tal como se añadió. De un PDF, las
 * páginas `desde` y `hasta` que se redactan (MATE-2.19 a 2.21); sin ellas se redacta entero si cabe en
 * `maximo_paginas_por_borrador`. Una página web no lleva páginas.
 */
interface DocumentoParaRedactar {
  readonly dominio: string;
  readonly documento: string;
  readonly desde?: number;
  readonly hasta?: number;
}

/** Al pedir más reservados: el documento y el objetivo del que se piden (MATE-2.10). */
type PeticionReservados = DocumentoParaRedactar & { readonly objetivo: string };

type ExternosDeRedaccion = Pick<Dependencias, 'ficheros' | 'leerIa' | 'leerParametros'>;

/** Los casos de la revisión están en revision-del-material.ts, con su hueco de deshacer. */
export interface CasosDeMaterial extends CasosDeRevision {
  /**
   * Añade un fichero o una URL al material. PPTX y DOCX se guardan también en PDF, convertidos con
   * LibreOffice; de una URL se guarda una copia (MATE-1). Rechaza con `causa` `tipo_no_admitido`,
   * `falta_libreoffice`, `conversion_fallida`, `url_no_disponible`, `falta_poppler`, `pdf_ilegible` o
   * `documento_sin_texto` (ninguna página tiene texto: no se guarda nada, @MATE-1.6, @MATE-1.9), y con
   * `campo` `nombre` si el nombre del fichero lleva carpetas. Si solo faltan algunas páginas, lo añade y
   * devuelve cuáles en `paginasSinTexto` (@MATE-1.7). Antes de leer o escribir nada, y antes de
   * cualquier otro rechazo, rechaza con `campo` `dominio` si el dominio no pasa `dominioValido`.
   */
  anadirMaterial(peticion: PeticionMaterial): Promise<Resultado<MaterialAnadido>>;
  /**
   * El material del dominio: los nombres de los ficheros y las URL, tal como se añadieron. Rechaza con
   * `campo` `dominio` si el dominio no pasa `dominioValido`.
   */
  listarMaterial(peticion: PeticionDominio): Resultado<readonly string[]>;
  /**
   * La IA configurada redacta piezas a partir de un documento del material, y las válidas se añaden al
   * borrador (MATE-2). Rechaza con `causa` `sin_ia` (@MATE-2.4), `documento_no_encontrado` y,
   * como la revisión, si no puede leer el contenido del dominio. De una página web la IA recibe su texto en
   * vez de un PDF (@MATE-2.15 a 2.17); de un PDF, solo las páginas del trozo, en PDF y con su texto (@MATE-2.19 a
   * 2.22). Rechaza sin llamar a la IA un trozo que no vale, con `campo` `desde` o `hasta` y un `motivo` que dice el
   * máximo, que «desde» es mayor que «hasta» o hasta dónde llega el documento (@MATE-2.21), y con `falta_poppler` o
   * `pdf_ilegible` si no se puede cortar. Cuando la IA entrega el borrador, el trozo se apunta como redactado en el
   * índice del material, aunque después se descarten sus piezas; si la IA falla, no se apunta nada (@MATE-2.27,
   * @MATE-2.28).
   */
  redactarBorrador(peticion: DocumentoParaRedactar): Promise<Resultado<BorradorRedactado>>;
  /**
   * La IA configurada redacta, a partir de un documento del material, ítems reservados de un objetivo
   * (MATE-2.10). A la IA se le piden solo ítems con `reservado: true` y se le pasan los enunciados de los
   * ítems que el objetivo ya tiene, aprobados y pendientes, para que el caso sea otro. Lo que entrega pasa
   * por el mismo formato que `redactarBorrador`; además, un ítem que no trae `reservado: true` se aparta
   * (MATE-2.11), y uno que cuelga de otro objetivo también. Rechaza con `causa` `objetivo_no_encontrado`
   * (no está ni en el contenido aprobado ni en el borrador) y con las de `redactarBorrador`. Acepta el mismo trozo
   * de páginas, con el mismo máximo, el PDF cortado y su texto; ese trozo no se apunta como redactado (@MATE-2.34 a
   * 2.36).
   */
  pedirMasReservados(peticion: PeticionReservados): Promise<Resultado<BorradorRedactado>>;
  /**
   * Los documentos del material del dominio para la pantalla Material, uno por fila y en el orden de
   * `listarMaterial`: de un PDF de más páginas que el máximo, cuántas tiene, lo redactado («1–20, 41–50») y el trozo
   * que se propone (MATE-2.25 a 2.32). Rechaza con `campo` `dominio` si el dominio no pasa `dominioValido`.
   */
  documentosDeMaterial(peticion: PeticionDominio): Resultado<readonly DocumentoDeMaterial[]>;
  /**
   * «Ver fuente» de una pieza del borrador o de un ítem aprobado. En una sesión, solo después de que la
   * persona responda (MATE-7.1); sin fuente, se rechaza (MATE-7.3).
   */
  verFuente(peticion: PeticionPieza): Resultado<FuenteAbierta>;
}

/**
 * Lee el material que añade la persona y lo guarda con `guardarDocumento` («Mecanismo» 1 a 3). Nada se
 * guarda hasta tener el texto, así que un rechazo no deja ficheros a medias.
 * - **Dominio.** Antes de nada, y antes de cualquier otro rechazo, rechaza con `campo` `dominio` si no pasa
 *   `dominioValido`: va dentro de las rutas del material.
 * - **Fichero.** Si el nombre lleva `/` o `\`, rechaza con `campo` `nombre`: el nombre va dentro de una ruta.
 *   El tipo sale de la extensión, sin distinguir mayúsculas: `.pdf`, `.pptx` o `.docx`; cualquier otra, o
 *   ninguna, rechaza con `tipo_no_admitido` (@MATE-1.4). Un PPTX o un DOCX pregunta antes
 *   `libreOffice.instalado()` y, si no está, rechaza con `falta_libreoffice` (@MATE-1.3); si `convertirAPdf`
 *   rechaza la promesa, con `conversion_fallida`. El texto sale de `textoDelPdf`: del PDF convertido, si lo
 *   hay (@MATE-1.2), o del propio fichero.
 * - **URL.** La descarga `web.descargar`; si da `undefined`, rechaza con `url_no_disponible`. El tipo es el
 *   `Content-Type` sin parámetros y en minúsculas: `text/html` se lee con `textoDelHtml` y es una sola
 *   página; `application/pdf`, con `textoDelPdf`; cualquier otro, `tipo_no_admitido`. Se guarda la copia
 *   descargada, para que las citas no dependan de la página (@MATE-1.5).
 *
 * Los rechazos de `textoDelPdf` (`falta_poppler`, `pdf_ilegible`) se devuelven tal cual.
 *
 * Páginas sin texto (`paginasSinTexto` de texto-pdf.ts), de un PDF, de un PPTX o un DOCX convertido y de una
 * URL, antes de guardar nada: si todas las páginas están sin texto, rechaza con `documento_sin_texto`. El
 * motivo de un fichero o de una URL que sirve un PDF dice que ninguna de sus páginas tiene texto y que la
 * aplicación no lee texto de imágenes (@MATE-1.6); el de una página web, que la página no tiene texto
 * (@MATE-1.9). Si solo faltan algunas, guarda el documento y acepta con esas páginas (@MATE-1.7).
 */
export function anadirMaterial(
  externos: Pick<Dependencias, 'ficheros' | 'libreOffice' | 'web'>,
  peticion: PeticionMaterial,
): Promise<Resultado<MaterialAnadido>> {
  const dominio = dominioValido(peticion.dominio);
  if (!dominio.ok) {
    return Promise.resolve(dominio);
  }
  return 'url' in peticion ? anadirUrl(externos, peticion) : anadirFichero(externos, peticion);
}

/**
 * Los documentos de `documentosDelMaterial`: sin material, la lista está vacía (@MATE-1.1). Solo rechaza,
 * con `campo` `dominio`, si el dominio no pasa `dominioValido`.
 */
export function listarMaterial(ficheros: Ficheros, peticion: PeticionDominio): Resultado<readonly string[]> {
  const dominio = dominioValido(peticion.dominio);
  if (!dominio.ok) {
    return dominio;
  }
  return aceptar(documentosDelMaterial(ficheros, peticion.dominio));
}

/**
 * La IA redacta piezas a partir de un documento del material y las válidas van al borrador («Mecanismo» 4,
 * MATE-2). Es `redactarConLaIa` sin objetivo.
 */
export function redactarBorrador(
  externos: ExternosDeRedaccion,
  peticion: DocumentoParaRedactar,
): Promise<Resultado<BorradorRedactado>> {
  return redactarConLaIa(externos, peticion);
}

/** Más ítems reservados de `peticion.objetivo` (MATE-2.10, MATE-2.11). Es `redactarConLaIa` con ese objetivo. */
export function pedirMasReservados(
  externos: ExternosDeRedaccion,
  peticion: PeticionReservados,
): Promise<Resultado<BorradorRedactado>> {
  return redactarConLaIa(externos, peticion, peticion.objetivo);
}

type ExternosDeAlta = Pick<Dependencias, 'ficheros' | 'libreOffice' | 'web'>;
type PeticionDeUrl = Extract<PeticionMaterial, { readonly url: string }>;
type PeticionDeFichero = Exclude<PeticionMaterial, PeticionDeUrl>;
type FormatoDeCopia = 'html' | 'pdf';

// Un nombre admitido acaba en una de estas extensiones, en mayúsculas o en minúsculas («TEMA1.PDF»).
const EXTENSION_ADMITIDA = /\.(pdf|pptx|docx)$/i;
const EXTENSION_PDF = /\.pdf$/i;
// El nombre del fichero acaba dentro de una ruta: con `/` o `\` saldría de su carpeta.
const CARPETA_EN_EL_NOMBRE = /[/\\]/;
// El `Content-Type` de una URL, sin parámetros y en minúsculas, y el formato de la copia que se guarda.
const FORMATO_POR_TIPO: ReadonlyMap<string, FormatoDeCopia> = new Map<string, FormatoDeCopia>([
  ['text/html', 'html'],
  ['application/pdf', 'pdf'],
]);

const MOTIVO_NOMBRE_CON_CARPETAS = 'El nombre del fichero no puede llevar «/» ni «\\»: quita las carpetas del nombre.';
const MOTIVO_TIPO_NO_ADMITIDO = 'Solo se admiten PDF, PPTX, DOCX y URL.';
const MOTIVO_FALTA_LIBREOFFICE = 'Para añadir PPTX y DOCX hay que instalar LibreOffice en el PC.';
const MOTIVO_URL_SIN_TIPO_ADMITIDO =
  'La dirección no lleva a una página web ni a un PDF: solo se admiten PDF, PPTX, DOCX y URL.';
const MOTIVO_DOCUMENTO_SIN_TEXTO =
  'Ninguna de las páginas del documento tiene texto y la aplicación no lee texto de imágenes: no se ha añadido.';
const MOTIVO_PAGINA_WEB_SIN_TEXTO = 'La página no tiene texto: no se ha añadido.';

/**
 * Las páginas sin texto de un documento, o el rechazo `documento_sin_texto` con `motivo` si ninguna página
 * tiene texto (@MATE-1.6, @MATE-1.9). Un documento sin páginas tampoco tiene texto en ninguna, y se rechaza
 * igual: por eso se compara con el número de páginas y no con una lista vacía.
 */
function aceptarSiHayTexto(paginas: readonly string[], motivo: string): Resultado<MaterialAnadido> {
  const sinTexto = paginasSinTexto(paginas);
  if (sinTexto.length === paginas.length) {
    return rechazarPorCausa(CAUSA_DOCUMENTO_SIN_TEXTO, motivo);
  }
  return aceptar({ paginasSinTexto: sinTexto });
}

/**
 * Un fichero: primero el nombre, luego el PDF del que sale el texto (el propio fichero o el convertido) y,
 * solo con el texto en la mano, se guarda. Un rechazo en cualquiera de los pasos no escribe nada.
 */
async function anadirFichero(
  externos: ExternosDeAlta,
  peticion: PeticionDeFichero,
): Promise<Resultado<MaterialAnadido>> {
  const { nombre, bytes } = peticion;
  const rechazo = rechazoDelNombre(nombre);
  if (rechazo !== undefined) {
    return rechazo;
  }
  const convertido = await convertirSiHaceFalta(externos.libreOffice, peticion);
  if (!convertido.ok) {
    return convertido;
  }
  // El texto sale del PDF convertido, si lo hay, y no del PPTX o el DOCX original (@MATE-1.2).
  const texto = await textoDelPdf(convertido.valor ?? bytes);
  if (!texto.ok) {
    return texto;
  }
  // Antes de guardar: un documento sin texto en ninguna página no deja ficheros (@MATE-1.6).
  const anadido = aceptarSiHayTexto(texto.valor, MOTIVO_DOCUMENTO_SIN_TEXTO);
  if (!anadido.ok) {
    return anadido;
  }
  guardarDocumento(
    externos.ficheros,
    peticion.dominio,
    sinIndefinidos({ nombre, bytes, pdfConvertido: convertido.valor, paginas: texto.valor }),
  );
  return anadido;
}

/** El rechazo del nombre, si lo hay: con carpetas (@MATE-1) o de un tipo que no se admite (@MATE-1.4). */
function rechazoDelNombre(nombre: string): Resultado<never> | undefined {
  if (CARPETA_EN_EL_NOMBRE.test(nombre)) {
    return rechazarElCampo('nombre', MOTIVO_NOMBRE_CON_CARPETAS);
  }
  return EXTENSION_ADMITIDA.test(nombre) ? undefined : rechazarPorCausa('tipo_no_admitido', MOTIVO_TIPO_NO_ADMITIDO);
}

/**
 * El PDF de un PPTX o un DOCX, sacado con LibreOffice; `undefined` si el fichero ya es un PDF y no hay nada
 * que convertir. Sin LibreOffice se rechaza antes de intentarlo (@MATE-1.3).
 */
async function convertirSiHaceFalta(
  libreOffice: LibreOffice,
  peticion: PeticionDeFichero,
): Promise<Resultado<Uint8Array | undefined>> {
  if (EXTENSION_PDF.test(peticion.nombre)) {
    return aceptar(undefined);
  }
  if (!(await libreOffice.instalado())) {
    return rechazarPorCausa('falta_libreoffice', MOTIVO_FALTA_LIBREOFFICE);
  }
  try {
    return aceptar(await libreOffice.convertirAPdf(peticion.nombre, peticion.bytes));
  } catch {
    // LibreOffice rechaza la promesa si no puede con el fichero (roto, protegido con contraseña…).
    return rechazarPorCausa(
      'conversion_fallida',
      `LibreOffice no ha podido convertir «${peticion.nombre}» a PDF: puede que el fichero esté roto.`,
    );
  }
}

/** Una URL: se descarga, se lee según su `Content-Type` y se guarda la copia con su texto (@MATE-1.5). */
async function anadirUrl(externos: ExternosDeAlta, peticion: PeticionDeUrl): Promise<Resultado<MaterialAnadido>> {
  const pagina = await externos.web.descargar(peticion.url);
  if (pagina === undefined) {
    return rechazarPorCausa(
      'url_no_disponible',
      `No se ha podido descargar «${peticion.url}»: comprueba la dirección y la conexión.`,
    );
  }
  const formato = FORMATO_POR_TIPO.get(tipoSinParametros(pagina.tipoContenido));
  if (formato === undefined) {
    return rechazarPorCausa('tipo_no_admitido', MOTIVO_URL_SIN_TIPO_ADMITIDO);
  }
  const paginas = await paginasDeLaCopia(pagina, formato);
  if (!paginas.ok) {
    return paginas;
  }
  // Sin texto en ninguna página no se guarda nada; el motivo depende de si es un PDF o una página web (@MATE-1.9).
  const motivo = formato === 'pdf' ? MOTIVO_DOCUMENTO_SIN_TEXTO : MOTIVO_PAGINA_WEB_SIN_TEXTO;
  const anadido = aceptarSiHayTexto(paginas.valor, motivo);
  if (!anadido.ok) {
    return anadido;
  }
  // La copia es la que se descargó, tal cual: las citas no dependen de lo que diga la página después (@MATE-1.5).
  guardarDocumento(externos.ficheros, peticion.dominio, {
    url: peticion.url,
    copia: pagina.bytes,
    formato,
    paginas: paginas.valor,
  });
  return anadido;
}

/** `text/HTML ; charset=utf-8` es `text/html`: lo que va antes del primer `;`, sin espacios y en minúsculas. */
function tipoSinParametros(tipoContenido: string): string {
  return (tipoContenido.split(';')[0] ?? '').trim().toLowerCase();
}

/** Las páginas de la copia: una página HTML es una sola; un PDF tiene las suyas. */
function paginasDeLaCopia(pagina: PaginaDescargada, formato: FormatoDeCopia): Promise<Resultado<readonly string[]>> {
  if (formato === 'pdf') {
    return textoDelPdf(pagina.bytes);
  }
  // `textoDelHtml` recibe el `Content-Type` entero: de él sale el `charset` con el que se leen los bytes.
  return Promise.resolve(aceptar([textoDelHtml(pagina.bytes, pagina.tipoContenido)]));
}

const MOTIVO_SIN_IA = 'Para redactar borradores hay que configurar una IA en Ajustes.';

/**
 * El cuerpo de `redactarBorrador` y, con `objetivo`, de `pedirMasReservados` («Mecanismo» 4). Por este orden:
 * 1. **Dominio.** Rechaza con `campo` `dominio` el que no pasa `dominioValido`.
 * 2. **IA.** Si `leerIa()` da `undefined`, rechaza con `causa` `sin_ia` y `MOTIVO_SIN_IA` antes de leer
 *    nada: ni la mesa ni el documento (@MATE-2.4).
 * 3. **Mesa.** `leerMesa`, que rechaza como la revisión (`id_repetido`, un contenido que no cumple el formato…).
 * 4. **Objetivo** (solo con `objetivo`). `peticionDeReservados(mesa, objetivo)`; si da `undefined`, rechaza
 *    con `causa` `objetivo_no_encontrado` y el objetivo en el motivo.
 * 5. **Documento.** `lecturaParaRedactar`, que rechaza con `documento_no_encontrado`, con el trozo que no vale
 *    (@MATE-2.21) o con `falta_poppler` y `pdf_ilegible`: da, de un PDF, el PDF del trozo, su texto y qué páginas son
 *    y, de una página web, su texto (@MATE-2.15 a 2.22).
 * 6. **Redacción.** `await ia.redactar({ documento, pdf y texto y paginas, o texto, aprobado: aprobadoParaLaIa(mesa.aprobado), catalogoDeIconos })`,
 *    con `reservadosDe` si hay objetivo. Si la IA rechaza la promesa, el rechazo se propaga sin capturarlo: qué
 *    ve la persona lo decide PANT (`docs/areas/PANT.md`, «Qué devuelve `leerIa` sin sesión»).
 * 7. **Incorporación.** Vuelve a leer la mesa con `leerMesa`, que rechaza igual que en el paso 3: la IA tarda,
 *    y si la persona aprueba una pieza mientras tanto, incorporar en la mesa de antes la devolvería al
 *    borrador con el mismo id que en el aprobado. `incorporarEntrega(mesa, entrega, { reglas, reservadosDe })`, con `reglas` de `reglasDeNombre(leerParametros())` (MATE-10), y
 *    `escribirBorrador` con lo que devuelve; el aprobado no se escribe (@MATE-2.1).
 * 8. **Lo redactado.** Sin `objetivo` y de un PDF, `apuntarRedactado` con el trozo: cuenta porque la IA entregó, aunque
 *    después se descarten las piezas. Con `objetivo` no se apunta (@MATE-2.35).
 *
 * Acepta con las `apartadas` de `incorporarEntrega`. Ningún rechazo escribe nada, y si la IA rechaza la promesa no se
 * apunta nada (@MATE-2.28).
 */
async function redactarConLaIa(
  externos: ExternosDeRedaccion,
  peticion: DocumentoParaRedactar,
  objetivo?: string,
): Promise<Resultado<BorradorRedactado>> {
  const dominio = dominioValido(peticion.dominio);
  if (!dominio.ok) {
    return dominio;
  }
  const ia = externos.leerIa();
  if (ia === undefined) {
    return rechazarPorCausa(CAUSA_SIN_IA, MOTIVO_SIN_IA);
  }
  const paraLaIa = await peticionParaLaIa(externos, peticion, objetivo);
  if (!paraLaIa.ok) {
    return paraLaIa;
  }
  // Si la IA rechaza la promesa, el rechazo se propaga: no se captura aquí (lo decide PANT).
  const entrega = await ia.redactar(paraLaIa.valor.peticion);
  // La mesa se vuelve a leer: durante la espera la persona ha podido aprobar, corregir o descartar piezas, y
  // la entrega tiene que incorporarse a lo que hay ahora, no a lo que había al pedirla.
  const lectura = leerMesa(externos.ficheros, peticion.dominio);
  if (!lectura.ok) {
    return lectura;
  }
  const { borrador, apartadas } = incorporarEntrega(lectura.valor.mesa, entrega, {
    reglas: reglasDeNombre(externos.leerParametros()),
    ...sinIndefinidos({ reservadosDe: objetivo }),
  });
  escribirBorrador(externos.ficheros, peticion.dominio, borrador);
  const { trozo } = paraLaIa.valor;
  if (objetivo === undefined && trozo !== undefined) {
    apuntarRedactado(externos.ficheros, peticion, trozo);
  }
  return aceptar({ apartadas });
}

/** Lo que se le pide a la IA y, de un PDF, el trozo que se apuntará como redactado cuando entregue. */
interface PeticionConTrozo {
  readonly peticion: PeticionDeRedaccion;
  readonly trozo?: TrozoDePaginas;
}

/**
 * Lo que se le pide a la IA, con los pasos 3 a 5 de `redactarConLaIa`, en ese orden: la mesa, el objetivo (si
 * lo hay) y lo que lee del documento (`lecturaParaRedactar`). Un rechazo en cualquiera de ellos no llega a la IA.
 */
async function peticionParaLaIa(
  externos: ExternosDeRedaccion,
  peticion: DocumentoParaRedactar,
  objetivo: string | undefined,
): Promise<Resultado<PeticionConTrozo>> {
  const { ficheros } = externos;
  const lectura = leerMesa(ficheros, peticion.dominio);
  if (!lectura.ok) {
    return lectura;
  }
  const { mesa } = lectura.valor;
  const reservadosDe = reservadosDeLaPeticion(mesa, objetivo);
  if (!reservadosDe.ok) {
    return reservadosDe;
  }
  const deUnTrozo = await lecturaParaRedactar(externos, peticion);
  if (!deUnTrozo.ok) {
    return deUnTrozo;
  }
  const { lectura: delDocumento, trozo } = deUnTrozo.valor;
  return aceptar({
    peticion: {
      documento: peticion.documento,
      ...delDocumento,
      aprobado: aprobadoParaLaIa(mesa.aprobado),
      // La IA elige el icono de cada objetivo de este catálogo (MATE-10.3).
      catalogoDeIconos: catalogoDeIconos(externos.leerParametros()),
      ...sinIndefinidos({ reservadosDe: reservadosDe.valor }),
    },
    ...sinIndefinidos({ trozo }),
  });
}

/**
 * Los enunciados de los ítems del objetivo, para que la IA proponga otro caso (@MATE-2.10). Solo se piden
 * al pedir más reservados de un objetivo: sin objetivo acepta con `undefined`, y la petición no lleva
 * `reservadosDe`.
 */
function reservadosDeLaPeticion(mesa: Mesa, objetivo: string | undefined): Resultado<ReservadosDe | undefined> {
  if (objetivo === undefined) {
    return aceptar(undefined);
  }
  const reservadosDe = peticionDeReservados(mesa, objetivo);
  if (reservadosDe === undefined) {
    return rechazarPorCausa(
      'objetivo_no_encontrado',
      `No existe el objetivo «${objetivo}»: no está ni en el contenido aprobado ni en el borrador.`,
    );
  }
  return aceptar(reservadosDe);
}
