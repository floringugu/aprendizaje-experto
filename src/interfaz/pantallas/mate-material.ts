import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import { aceptar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import { LimiteDeUsoDeLaIa } from '../../aplicacion/mate/limite-de-uso.ts';
import { escapar } from '../render/documento.ts';
import { pedirNombresAlAbrir } from '../render/pedir-nombres.ts';
import type { PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';
import { itemsDeLosApartados } from './material/apartados-de-material.ts';
import { accionDeLaUrl, accionDeSubir, accionSobreElDominio } from './material/acciones-de-material.ts';
import { gastarElAvisoDeSubida, gastarLosAnadidos } from './material/anadidos.ts';
import { dominiosDeHoy } from './material/dominios-de-hoy.ts';
import { cuerpoDeElegirDominio } from './material/elegir-dominio.ts';
import {
  PISTA_DE_SUBIDA,
  RUTA_DE_LA_URL,
  RUTA_DE_MATERIAL,
  RUTA_DE_REDACTAR,
  RUTA_DE_SUBIR,
  TEXTO_DEL_FALLO,
  TEXTO_DEL_LIMITE,
} from './material/vista.ts';
import type { EstadoDelBorrador, ResultadoDeAnadir, VistaDeMaterial } from './material/vista.ts';
import { RUTA_DE_REVISION } from './material/vista-revision.ts';
import { paginasEnTexto, resumenDeAnadidos } from './material/resumen-de-anadidos.ts';

// Material (§17.6), en `/material`: el material del dominio (PDF, PPTX, DOCX y URL), añadirlo y pedir un borrador a la
// IA. Maqueta: `docs/areas/PANT/maquetas/material.html`. «Material y lo que tarda en el PC» de `docs/areas/PANT.md` dice
// cómo se sube un fichero, cómo se redacta en segundo plano y cómo se actualiza el aviso. La Revisión del material, a la
// que enlaza el borrador, está en `mate-revision.ts`.

/** Los campos ocultos que dicen de qué dominio es el formulario. */
function campoOcultoDelDominio(dominio: string): string {
  return `<input type="hidden" name="dominio" value="${escapar(dominio)}">`;
}

const TEXTO_DEL_AVISO = {
  pendiente_de_revisar: 'Tiene piezas pendientes de revisar.',
  redactando: 'Redactando el borrador…',
} as const;

/** El bloque del aviso con el texto del estado: `ninguno` no lleva bloque. */
function bloqueDelAviso(dominio: string, borrador: EstadoDelBorrador): string {
  if (borrador.estado === 'ninguno') {
    return '';
  }
  const texto = borrador.estado === 'fallo' ? borrador.texto : TEXTO_DEL_AVISO[borrador.estado];
  const revisar =
    borrador.estado === 'pendiente_de_revisar'
      ? `<a class="boton boton--secundario boton--ancho" href="${RUTA_DE_REVISION}?dominio=${encodeURIComponent(dominio)}">Revisar el borrador</a>`
      : '';
  return (
    '<section class="bloque bloque--limon" aria-labelledby="titulo-borrador">' +
    `<h2 id="titulo-borrador">Borrador de ${escapar(dominio)}</h2><p>${escapar(texto)}</p>${revisar}</section>`
  );
}

/**
 * El contenedor `#aviso-del-borrador`: siempre existe y siempre lleva `role="status"`, aunque esté vacío, porque una
 * región viva que aparece ya con contenido suele no anunciarse. El sondeo del cliente cambia solo su contenido. Solo
 * `redactando` lleva `data-sondear`, y al dejar de llevarlo el cliente deja de sondear.
 */
function avisoDelBorrador(dominio: string, borrador: EstadoDelBorrador): string {
  const sondear = borrador.estado === 'redactando' ? ' data-sondear' : '';
  return `<div id="aviso-del-borrador" role="status"${sondear}>${bloqueDelAviso(dominio, borrador)}</div>`;
}

/** La marca de un documento: «URL» si es una dirección y, si no, su extensión en mayúsculas (PDF, PPTX, DOCX). */
function marcaDelDocumento(documento: string): string {
  if (/^https?:\/\//.test(documento)) {
    return 'URL';
  }
  return documento.slice(documento.lastIndexOf('.') + 1).toUpperCase();
}

function itemDelDocumento(documento: string): string {
  return `<li><span>${escapar(documento)}</span><span class="marca">${marcaDelDocumento(documento)}</span></li>`;
}

/** El documento que se redacta: oculto si solo hay uno y, si hay varios, un `select` con su etiqueta. */
function campoDelDocumento(documentos: readonly string[]): string {
  const [primero] = documentos;
  if (documentos.length === 1 && primero !== undefined) {
    return `<input type="hidden" name="documento" value="${escapar(primero)}">`;
  }
  const opciones = documentos.map((documento) => `<option>${escapar(documento)}</option>`).join('');
  return `<div class="campo"><label for="documento">Documento</label><select id="documento" name="documento">${opciones}</select></div>`;
}

function formularioDeRedactar(dominio: string, documentos: readonly string[]): string {
  return (
    `<form method="post" action="${RUTA_DE_REDACTAR}">${campoOcultoDelDominio(dominio)}${campoDelDocumento(documentos)}` +
    '<button class="boton boton--secundario boton--ancho" type="submit">Redactar un borrador</button></form>'
  );
}

/** El bloque del material. Mientras se redacta no se ofrece redactar otra vez: la aplicación lo ignoraría. */
function bloqueDelMaterial(vista: VistaDeMaterial, dominio: string): string {
  const apartados = itemsDeLosApartados(dominio, vista.apartados);
  const sinDocumentos = apartados === '' ? '' : `<ul class="lista">${apartados}</ul>`;
  const lista =
    vista.documentos.length === 0
      ? `<p>Aún no hay material de este dominio.</p>${sinDocumentos}`
      : `<ul class="lista">${vista.documentos.map(itemDelDocumento).join('')}${apartados}</ul>`;
  const redactar =
    vista.documentos.length === 0 || vista.borrador.estado === 'redactando'
      ? ''
      : formularioDeRedactar(dominio, vista.documentos);
  return (
    `<section class="bloque" aria-labelledby="titulo-material"><h2 id="titulo-material">Material de ${escapar(dominio)}</h2>` +
    `${lista}${redactar}</section>`
  );
}

/** El aviso de una página añadida (el de los ficheros es el resumen), con las páginas sin texto si las hay. */
function avisoDeAnadido(nombre: string, paginasSinTexto: readonly number[]): string {
  const sinTexto = paginasSinTexto.length === 0 ? '' : `<p>${paginasEnTexto(paginasSinTexto)}.</p>`;
  return `<p role="status" id="anadido" tabindex="-1">Se ha añadido «${escapar(nombre)}».</p>${sinTexto}`;
}

/** El rechazo de la URL, o `undefined` si no se ha rechazado: el de los ficheros va en su resumen, no en un campo. */
function rechazoDeLaUrl(anadidos: readonly ResultadoDeAnadir[]): Extract<ResultadoDeAnadir, { ok: false }> | undefined {
  return anadidos.find(
    (anadido): anadido is Extract<ResultadoDeAnadir, { ok: false }> => !anadido.ok && anadido.origen === 'url',
  );
}

/** Los atributos del campo con error y su párrafo: `aria-invalid` y `aria-describedby` apuntan al `id` del error. */
function errorDelCampo(idDelError: string, motivo: string | undefined): { atributos: string; parrafo: string } {
  if (motivo === undefined) {
    return { atributos: '', parrafo: '' };
  }
  return {
    atributos: ` aria-invalid="true" aria-describedby="${idDelError}"`,
    parrafo: `<p class="campo__error" id="${idDelError}" tabindex="-1">${escapar(motivo)}</p>`,
  };
}

/** El formulario de subir ficheros: varios a la vez, con el tope de cada uno y el de la subida entera en la pista. */
function formularioDeSubir(dominio: string): string {
  return (
    `<form class="campo" method="post" action="${RUTA_DE_SUBIR}" enctype="multipart/form-data">${campoOcultoDelDominio(dominio)}` +
    '<label for="fichero">Subir ficheros</label>' +
    '<input id="fichero" name="fichero" type="file" accept=".pdf,.pptx,.docx" multiple required aria-describedby="pista-fichero">' +
    `<p class="texto-suave" id="pista-fichero">${PISTA_DE_SUBIDA}</p>` +
    '<button class="boton boton--ancho" type="submit">Subir los ficheros</button></form>'
  );
}

function formularioDeLaUrl(dominio: string, rechazo: Extract<ResultadoDeAnadir, { ok: false }> | undefined): string {
  const motivo = rechazo?.motivo;
  const error = errorDelCampo('error-direccion', motivo);
  const clase = motivo === undefined ? 'campo' : 'campo campo--error';
  const conservada = rechazo?.url === undefined ? '' : ` value="${escapar(rechazo.url)}"`;
  return (
    `<form class="${clase}" method="post" action="${RUTA_DE_LA_URL}">${campoOcultoDelDominio(dominio)}` +
    '<label for="direccion">Dirección de una página</label>' +
    `<input id="direccion" name="url" type="url" inputmode="url" autocomplete="off" spellcheck="false"${conservada} required${error.atributos}>${error.parrafo}` +
    '<button class="boton boton--ancho" type="submit">Añadir la página</button></form>'
  );
}

function bloqueDeAnadir(dominio: string, anadidos: readonly ResultadoDeAnadir[]): string {
  const exito = anadidos.findLast((anadido) => anadido.ok && anadido.origen === 'url');
  const aviso = exito?.ok === true ? avisoDeAnadido(exito.nombre, exito.paginasSinTexto) : '';
  return (
    '<section class="bloque" aria-labelledby="titulo-anadir"><h2 id="titulo-anadir">Añadir material</h2>' +
    `${resumenDeAnadidos(anadidos)}${aviso}${formularioDeSubir(dominio)}${formularioDeLaUrl(dominio, rechazoDeLaUrl(anadidos))}</section>`
  );
}

/**
 * El `<main class="pantalla">` de Material, con `<h1>Material</h1>`, como `maquetas/material.html` y con las clases del
 * CSS servido (sin CSS nuevo: la hoja es igual a la de las maquetas, `estilo.test.ts`). Todo texto de fuera (nombres,
 * URL, motivos) va escapado con `escapar`.
 *
 * Sin `vista.dominio`: la página de elegir dominio (`material/elegir-dominio.ts`).
 *
 * Con `vista.dominio`, en este orden:
 * 1. `<div id="aviso-del-borrador" role="status">`: SIEMPRE presente y siempre con `role="status"` (una región viva que
 *    aparece ya con contenido suele no anunciarse), y con `data-sondear` solo si `redactando`. Su contenido, según
 *    `borrador`: `ninguno`, vacío; en los demás, `<section class="bloque bloque--limon" aria-labelledby="titulo-borrador">`
 *    con `<h2 id="titulo-borrador">Borrador de <dominio></h2>` y un `<p>`:
 *    - `pendiente_de_revisar`: «Tiene piezas pendientes de revisar.» y el enlace
 *      `a.boton.boton--secundario.boton--ancho` «Revisar el borrador» a `/material/revision?dominio=<dominio>`;
 *    - `redactando`: «Redactando el borrador…»;
 *    - `fallo`: `texto`, escapado.
 * 2. El bloque del material (`titulo-material`, «Material de <dominio>»): la `ul.lista` de `documentos`, una `li` por
 *    documento con su nombre y su `span.marca` («URL» si empieza por `http://` o `https://`; si no, la extensión en
 *    mayúsculas: PDF, PPTX, DOCX), o «Aún no hay material de este dominio.» sin documentos. Con documentos y sin
 *    `redactando`, el formulario `POST` a `RUTA_DE_REDACTAR` con el `dominio` oculto, el documento (un `input` oculto si
 *    solo hay uno; si hay varios, un `select name="documento"` con su `label` «Documento») y el botón
 *    `boton boton--secundario boton--ancho` «Redactar un borrador». Tras los documentos, en la misma lista, los apartados con
 *    aviso (`apartados`, `material/apartados-de-material.ts`): «Nombres e iconos de los objetivos», enlace a la revisión, con
 *    la marca «Por revisar» si hay una propuesta (MATE-10.9) y sin marca si no (MATE-10.14); sin documentos, van en su
 *    propia lista bajo «Aún no hay material…». Abrir esta pantalla pide a la IA los nombres que faltan sin esperarla
 *    (`pedirNombresAlAbrir`, MATE-10.7).
 * 3. El bloque «Añadir material» (`titulo-anadir`), con lo de `anadidos` y, en este orden:
 *    - si hay resultados de origen `fichero`, su resumen (`material/resumen-de-anadidos.ts`): `<div
 *      id="anadido-ficheros" role="status" tabindex="-1">` con un `<p>` de titular y una `ul.lista` con una `li` por
 *      fichero, en orden. El titular, con K añadidos de N: «Se ha añadido el fichero.» (N=1, K=1), «No se ha añadido el
 *      fichero.» (N=1, K=0), «Se han añadido los N ficheros.» (N>1, K=N), «No se ha añadido ningún fichero.» (N>1, K=0)
 *      y «Se han añadido K de N ficheros.». Cada `li`: el nombre como `<span>«nombre»</span>` y `<span class="marca">`
 *      «Añadido» o «No añadido» y, detrás, `<p class="texto-suave">` con el motivo del rechazo o con las páginas sin texto
 *      («La página 2 no tiene texto.» / «Las páginas 2, 5 y 7 no tienen texto.», @MATE-1.7). Un rechazo sin nombre (no
 *      se eligió ningún fichero) lleva solo su motivo;
 *    - el aviso del último éxito de origen `url`: `<p role="status" id="anadido" tabindex="-1">Se ha añadido «<nombre>».</p>` y, si hay
 *      `paginasSinTexto`, `<p>` con las mismas frases;
 *    - el formulario de subir ficheros: `POST` a `RUTA_DE_SUBIR`, `enctype="multipart/form-data"`, `dominio` oculto, `label`
 *      «Subir ficheros» y `input id="fichero" name="fichero" type="file" accept=".pdf,.pptx,.docx" multiple required`
 *      con `aria-describedby="pista-fichero"`, «PDF, PPTX o DOCX. Hasta 50 MB cada uno y 200 MB en total.»
 *      (`texto-suave`, `id="pista-fichero"`) y el botón «Subir los ficheros». Nunca lleva error: los rechazos de los
 *      ficheros salen en su resumen;
 *    - el formulario de la URL, como la maqueta: `POST` a `RUTA_DE_LA_URL`, `dominio` oculto, `label` «Dirección de una
 *      página», `input type="url" name="url" inputmode="url" autocomplete="off" spellcheck="false" required`, y el botón «Añadir la página». Con un
 *      `anadidos` con un rechazo de origen `url`, el campo conserva su `url`, lleva `campo--error`, `aria-invalid="true"` y
 *      el `motivo` en `p.campo__error` (`tabindex="-1"`, `aria-describedby`).
 * 4. Un enlace `a.boton.boton--secundario.boton--ancho` «Cambiar de dominio» a `/material`.
 */
export function cuerpoDeMaterial(vista: VistaDeMaterial): string {
  const { dominio } = vista;
  if (dominio === undefined) {
    return cuerpoDeElegirDominio(vista);
  }
  return (
    '<main class="pantalla"><h1>Material</h1>' +
    avisoDelBorrador(dominio, vista.borrador) +
    bloqueDelMaterial(vista, dominio) +
    bloqueDeAnadir(dominio, vista.anadidos ?? []) +
    `<a class="boton boton--secundario boton--ancho" href="${RUTA_DE_MATERIAL}">Cambiar de dominio</a></main>`
  );
}

/**
 * El texto del aviso para el rechazo de la promesa de la IA: `TEXTO_DEL_LIMITE` si el error es `LimiteDeUsoDeLaIa`
 * (`src/aplicacion/mate/limite-de-uso.ts`, con `instanceof`), y `TEXTO_DEL_FALLO` para cualquier otra cosa. Nunca
 * incluye el mensaje del error ni su `cause`: pueden llevar lo que escribió `claude`.
 */
export function textoDelFallo(error: unknown): string {
  return error instanceof LimiteDeUsoDeLaIa ? TEXTO_DEL_LIMITE : TEXTO_DEL_FALLO;
}

/** Lo que dicen del borrador las redacciones de este proceso: `redactando` o `fallo`. Un reinicio lo pierde. */
const redacciones = new Map<string, EstadoDelBorrador>();

function terminarLaRedaccion(dominio: string, resultado: Resultado<unknown>): void {
  if (resultado.ok) {
    // El borrador guardado es lo que cuenta: no queda nada que apuntar.
    redacciones.delete(dominio);
  } else {
    redacciones.set(dominio, { estado: 'fallo', texto: resultado.motivo });
  }
}

/**
 * Lanza la redacción de un documento sin esperarla (decisión 6). Apunta `redactando` para el dominio en la memoria del
 * módulo y devuelve enseguida. Si ya hay una redacción en marcha de ese dominio, no hace nada. Al terminar:
 * - `redactarBorrador` acepta: se borra el apunte (el borrador guardado es lo que cuenta);
 * - rechaza (`sin_ia`, `documento_no_encontrado`…): queda `fallo` con el `motivo` del rechazo, que es un texto de la
 *   aplicación, no de `claude`;
 * - la promesa rechaza, o lanza sin devolver promesa: queda `fallo` con `textoDelFallo(error)`.
 * Nada de esto lanza ni deja una promesa sin atender: un fallo no puede tumbar el servidor.
 */
export function redactarEnSegundoPlano(aplicacion: Aplicacion, dominio: string, documento: string): void {
  if (redacciones.get(dominio)?.estado === 'redactando') {
    return;
  }
  redacciones.set(dominio, { estado: 'redactando' });
  // El ejecutor de `Promise` llama ya a `redactarBorrador` y convierte en rechazo lo que lance sin devolver promesa.
  const redaccion = new Promise<Resultado<unknown>>((resolver) => {
    resolver(aplicacion.redactarBorrador({ dominio, documento }));
  });
  // Los dos casos se atienden aquí: una promesa rechazada sin atender tumbaría el servidor.
  void redaccion.then(
    (resultado) => {
      terminarLaRedaccion(dominio, resultado);
    },
    (error: unknown) => {
      redacciones.set(dominio, { estado: 'fallo', texto: textoDelFallo(error) });
    },
  );
}

/** Lo que dice el aviso: la memoria de las redacciones y, si no hay apunte, si el borrador guardado tiene piezas. */
function borradorDe(aplicacion: Aplicacion, dominio: string): EstadoDelBorrador {
  const apuntado = redacciones.get(dominio);
  if (apuntado !== undefined) {
    return apuntado;
  }
  const revision = aplicacion.abrirRevision({ dominio });
  const hayPiezas = revision.ok && revision.valor.grupos.some(({ piezas }) => piezas.length > 0);
  return { estado: hayPiezas ? 'pendiente_de_revisar' : 'ninguno' };
}

function vistaDelDominio(
  aplicacion: Aplicacion,
  dominio: string,
  indice: Pick<VistaDeMaterial, 'dominios' | 'descargas'>,
): Resultado<VistaDeMaterial> {
  const material = aplicacion.listarMaterial({ dominio });
  if (!material.ok) {
    // Un nombre que no vale no es un 404: se vuelve a pedir en la página de elegir dominio.
    const sinDominio = { ...indice, documentos: [], borrador: { estado: 'ninguno' } } as const;
    return material.campo === 'dominio' ? aceptar({ ...sinDominio, errorDelDominio: material.motivo }) : material;
  }
  const anadidos = gastarLosAnadidos(dominio);
  // MATE-10.7: abrir Material pide a la IA los nombres que faltan; lo que conteste se verá en la siguiente apertura.
  pedirNombresAlAbrir(aplicacion, dominio);
  const apartados = aplicacion.apartadosDeMaterial({ dominio });
  return aceptar({
    ...indice,
    dominio,
    documentos: material.valor,
    borrador: borradorDe(aplicacion, dominio),
    ...(apartados.ok && apartados.valor.length > 0 ? { apartados: apartados.valor } : {}),
    ...(anadidos.length === 0 ? {} : { anadidos }),
  });
}

/** Reúne la vista de `GET /material`: con `dominio` en la consulta, la del dominio; sin él, la de elegir uno. */
function reunirLaVista({ aplicacion, dispositivo, parametros }: PeticionDePantalla): Resultado<VistaDeMaterial> {
  const indice = dominiosDeHoy(aplicacion, dispositivo);
  const dominio = parametros.get('dominio');
  if (dominio === null) {
    // Solo esta página gasta el aviso de una subida que no añadió nada: es la que las acciones sin dominio redirigen.
    const avisoDeSubida = gastarElAvisoDeSubida();
    return aceptar({
      ...indice,
      documentos: [],
      borrador: { estado: 'ninguno' },
      ...(avisoDeSubida === undefined ? {} : { avisoDeSubida }),
    });
  }
  return vistaDelDominio(aplicacion, dominio, indice);
}

/** Solo redacta un documento del material del dominio: lo que no está en la lista no llega a la IA. */
function pedirElBorrador({ aplicacion, parametros }: PeticionDePantalla, dominio: string): Promise<string> {
  const documento = parametros.get('documento') ?? '';
  const material = aplicacion.listarMaterial({ dominio });
  if (material.ok && material.valor.includes(documento)) {
    redactarEnSegundoPlano(aplicacion, dominio, documento);
  }
  return Promise.resolve('');
}

/**
 * Material: `GET /material` y `GET /material?dominio=<dominio>`. Reúne la `VistaDeMaterial`:
 * - los dominios y lo que se puede descargar de cada uno (MATE-9), del modelo de Hoy (`dominiosDeHoy`; si rechaza, ninguno);
 * - con dominio: `listarMaterial`; si rechaza con `campo` `dominio`, la página es la de elegir dominio con
 *   `errorDelDominio` (no un 404);
 * - el borrador: `redactando` o `fallo` de la memoria; si no hay apunte, `pendiente_de_revisar` si `abrirRevision`
 *   acepta y alguno de sus grupos tiene piezas, y `ninguno` en los demás casos.
 * Con la pestaña Material marcada y el título «Material». Las acciones (`material/acciones-de-material.ts`), todas con
 * `dominio` en el formulario y redirigiendo a `/material?dominio=<encodeURIComponent(dominio)>` y, las dos que añaden
 * material, al fragmento del resultado para que el navegador le dé el foco: `#anadido-ficheros` (ficheros, haya o no
 * rechazos), y `#anadido` (éxito) o `#error-direccion` (rechazo) con la URL:
 * - `RUTA_DE_SUBIR`: los ficheros de `archivos.get('fichero')` a `anadirMaterial`, uno detrás de otro y en su orden, y
 *   guarda un `ResultadoDeAnadir` de origen `fichero` por fichero (el rechazo lleva el `nombre` del fichero). Un fichero
 *   de más de `BYTES_MAXIMOS_DESCARGA_WEB` (50 MiB) se rechaza sin llamar a la aplicación, con «Pasa de 50 MB.», y los
 *   demás entran. Un rechazo de causa `tipo_no_admitido` dice «Solo se admiten PDF, PPTX y DOCX.» (sin «y URL»). Sin
 *   ficheros, un único rechazo sin nombre con «Elige un fichero.», sin llamar a la aplicación. Una subida con
 *   `subidaDemasiadoGrande` (pasa de 200 MB: el servidor no leyó el cuerpo y no hay dominio) no añade nada: se apunta el
 *   aviso «No se ha añadido nada: la subida pasa de 200 MB. Sube menos ficheros cada vez.» y se redirige a
 *   `/material#aviso-de-subida`, antes de mirar el dominio;
 * - `RUTA_DE_LA_URL`: `url` (sin espacios de los lados) a `anadirMaterial`, y guarda el resultado (de origen `url`, con
 *   la `url` si se rechaza); sin url, un rechazo con «Escribe la dirección de una página.»;
 * - `RUTA_DE_REDACTAR`: `redactarEnSegundoPlano` con el `documento` del formulario, solo si está en `listarMaterial`.
 * Los resultados guardados son por dominio y origen: una subida sustituye a los de ficheros anteriores del dominio y una
 * URL, a la de antes, y cada origen deja los del otro. El `GET` que los lee los gasta: un rechazo sale una vez y no
 * reaparece al recargar.
 * Una acción con un dominio que no vale (las tres) no hace nada: apunta el aviso «No se ha añadido nada.» con el motivo de
 * `dominioValido` y redirige a `/material#aviso-de-subida`. Este aviso, y el de la subida demasiado grande, son uno solo
 * para todo el módulo (no por dominio): el `GET /material` sin dominio lo pone en `VistaDeMaterial.avisoDeSubida` y lo
 * gasta, y el `GET` con dominio no lo toca.
 */
export const pantalla: PantallaWeb = {
  ruta: RUTA_DE_MATERIAL,
  pagina: (peticion) => {
    const vista = reunirLaVista(peticion);
    if (!vista.ok) {
      return vista;
    }
    return aceptar({ titulo: 'Material', cuerpo: cuerpoDeMaterial(vista.valor), pestana: 'material' });
  },
  acciones: {
    [RUTA_DE_SUBIR]: accionDeSubir,
    [RUTA_DE_LA_URL]: accionDeLaUrl,
    [RUTA_DE_REDACTAR]: accionSobreElDominio(pedirElBorrador),
  },
};
