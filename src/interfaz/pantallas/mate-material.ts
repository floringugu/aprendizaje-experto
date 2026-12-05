import type { Aplicacion } from '../../aplicacion/comun/aplicacion.ts';
import { dominioValido } from '../../aplicacion/comun/dominio-valido.ts';
import { aceptar, rechazar } from '../../aplicacion/comun/resultado.ts';
import type { Resultado } from '../../aplicacion/comun/resultado.ts';
import { LimiteDeUsoDeLaIa } from '../../aplicacion/mate/limite-de-uso.ts';
import type { MaterialAnadido } from '../../aplicacion/mate/material.ts';
import { escapar } from '../render/documento.ts';
import type { PantallaWeb, PeticionDePantalla } from '../render/pantalla-web.ts';

// Material (§17.6), en `/material`: el material del dominio (PDF, PPTX, DOCX y URL), añadirlo y pedir un borrador a la
// IA. Maqueta: `docs/areas/PANT/maquetas/material.html`. «Material y lo que tarda en el PC» de `docs/areas/PANT.md` dice
// cómo se sube un fichero, cómo se redacta en segundo plano y cómo se actualiza el aviso. Revisión del material, que
// enlaza el borrador, es la siguiente parte del ticket `pant-pantallas-material`.

/** Las rutas `POST` de esta pantalla; los formularios las llevan en su `action`. */
export const RUTA_DE_SUBIR = '/material/subir';
export const RUTA_DE_LA_URL = '/material/url';
export const RUTA_DE_REDACTAR = '/material/redactar';

/** El texto de la decisión 7 de `pant-pantallas-material` para el límite de uso. */
export const TEXTO_DEL_LIMITE = 'Claude Code ha llegado a su límite de uso.';

/** El texto de la decisión 7 para cualquier otro fallo de la IA: no dice nada de lo que escribió `claude`. */
export const TEXTO_DEL_FALLO =
  'No se ha podido redactar el borrador. Tu material sigue guardado. Vuelve a intentarlo más tarde.';

/** Lo que dice el aviso del borrador (`#aviso-del-borrador`, el elemento que se sondea). */
type EstadoDelBorrador =
  | { readonly estado: 'ninguno' }
  | { readonly estado: 'pendiente_de_revisar' }
  | { readonly estado: 'redactando' }
  | { readonly estado: 'fallo'; readonly texto: string };

/** El último resultado de añadir material a un dominio, hasta el siguiente intento (como el feedback de la práctica). */
export type ResultadoDeAnadir =
  | {
      readonly origen: 'fichero' | 'url';
      readonly ok: true;
      readonly nombre: string;
      readonly paginasSinTexto: readonly number[];
    }
  | { readonly origen: 'fichero' | 'url'; readonly ok: false; readonly motivo: string; readonly url?: string };

/** Todo lo que hace falta para pintar Material: el modelo ya reunido, sin la aplicación. */
export interface VistaDeMaterial {
  /** El dominio abierto; sin él, la página es la de elegir dominio. */
  readonly dominio?: string;
  /** Si el nombre escrito no vale (`dominioValido`): el motivo, en el campo del nombre. */
  readonly errorDelDominio?: string;
  /** Los dominios del índice de Hoy, para elegir uno. */
  readonly dominios: readonly string[];
  /** El material del dominio, tal como se añadió (`listarMaterial`). */
  readonly documentos: readonly string[];
  readonly borrador: EstadoDelBorrador;
  readonly anadido?: ResultadoDeAnadir;
}

/** Lo que cae al abrir Material sin dominio o con uno que no vale: la página de elegir dominio. */
const RUTA_DE_MATERIAL = '/material';

/** Los campos ocultos que dicen de qué dominio es el formulario. */
function campoOcultoDelDominio(dominio: string): string {
  return `<input type="hidden" name="dominio" value="${escapar(dominio)}">`;
}

/** Los atributos del aviso: solo `redactando` lleva `data-sondear`, y al dejar de llevarlo el cliente deja de sondear. */
const ATRIBUTOS_DEL_AVISO = {
  pendiente_de_revisar: '',
  redactando: ' data-sondear role="status"',
  fallo: ' role="status"',
} as const;

const TEXTO_DEL_AVISO = {
  pendiente_de_revisar: 'Tiene piezas pendientes de revisar.',
  redactando: 'Redactando el borrador…',
} as const;

/**
 * El elemento `#aviso-del-borrador` según el estado. Siempre existe, aunque esté vacío: el sondeo del cliente lo
 * busca por su `id` y, si faltara, no podría ponerlo cuando aparezca el aviso.
 */
function avisoDelBorrador(dominio: string, borrador: EstadoDelBorrador): string {
  if (borrador.estado === 'ninguno') {
    return '<div id="aviso-del-borrador"></div>';
  }
  const texto = borrador.estado === 'fallo' ? borrador.texto : TEXTO_DEL_AVISO[borrador.estado];
  return (
    `<section class="bloque bloque--limon" id="aviso-del-borrador"${ATRIBUTOS_DEL_AVISO[borrador.estado]} aria-labelledby="titulo-borrador">` +
    `<h2 id="titulo-borrador">Borrador de ${escapar(dominio)}</h2><p>${escapar(texto)}</p></section>`
  );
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
  const lista =
    vista.documentos.length === 0
      ? '<p>Aún no hay material de este dominio.</p>'
      : `<ul class="lista">${vista.documentos.map(itemDelDocumento).join('')}</ul>`;
  const redactar =
    vista.documentos.length === 0 || vista.borrador.estado === 'redactando'
      ? ''
      : formularioDeRedactar(dominio, vista.documentos);
  return (
    `<section class="bloque" aria-labelledby="titulo-material"><h2 id="titulo-material">Material de ${escapar(dominio)}</h2>` +
    `${lista}${redactar}</section>`
  );
}

/** «La página 2 no tiene texto» o «Las páginas 2, 5 y 7 no tienen texto» (@MATE-1.7): el último número va con «y». */
function paginasEnTexto(paginas: readonly number[]): string {
  const ultima = String(paginas.at(-1));
  const anteriores = paginas.slice(0, -1).join(', ');
  return paginas.length === 1
    ? `La página ${ultima} no tiene texto`
    : `Las páginas ${anteriores} y ${ultima} no tienen texto`;
}

/** El aviso de un fichero o una página añadidos, con las páginas sin texto si las hay. */
function avisoDeAnadido(nombre: string, paginasSinTexto: readonly number[]): string {
  const sinTexto = paginasSinTexto.length === 0 ? '' : `<p>${paginasEnTexto(paginasSinTexto)}.</p>`;
  return `<p role="status">Se ha añadido «${escapar(nombre)}».</p>${sinTexto}`;
}

/** El motivo de un rechazo del origen dado, o `undefined` si el último resultado no es un rechazo de ese origen. */
function rechazoDe(anadido: ResultadoDeAnadir | undefined, origen: 'fichero' | 'url'): string | undefined {
  return anadido?.ok === false && anadido.origen === origen ? anadido.motivo : undefined;
}

/** Los atributos del campo con error y su párrafo: `aria-invalid` y `aria-describedby` apuntan al mismo `id`. */
function errorDelCampo(idDelError: string, motivo: string | undefined): { atributos: string; parrafo: string } {
  if (motivo === undefined) {
    return { atributos: '', parrafo: '' };
  }
  return {
    atributos: ` aria-invalid="true" aria-describedby="${idDelError}"`,
    parrafo: `<p class="campo__error" id="${idDelError}">${escapar(motivo)}</p>`,
  };
}

function formularioDeSubir(dominio: string, motivo: string | undefined): string {
  const error = errorDelCampo('error-fichero', motivo);
  const clase = motivo === undefined ? 'campo' : 'campo campo--error';
  return (
    `<form class="${clase}" method="post" action="${RUTA_DE_SUBIR}" enctype="multipart/form-data">${campoOcultoDelDominio(dominio)}` +
    '<label for="fichero">Subir un fichero</label>' +
    `<input id="fichero" name="fichero" type="file" accept=".pdf,.pptx,.docx" required${error.atributos}>${error.parrafo}` +
    '<p class="texto-suave">PDF, PPTX o DOCX.</p>' +
    '<button class="boton boton--ancho" type="submit">Subir el fichero</button></form>'
  );
}

function formularioDeLaUrl(dominio: string, anadido: ResultadoDeAnadir | undefined): string {
  const motivo = rechazoDe(anadido, 'url');
  const error = errorDelCampo('error-direccion', motivo);
  const clase = motivo === undefined ? 'campo' : 'campo campo--error';
  const conservada = anadido?.ok === false && anadido.url !== undefined ? ` value="${escapar(anadido.url)}"` : '';
  return (
    `<form class="${clase}" method="post" action="${RUTA_DE_LA_URL}">${campoOcultoDelDominio(dominio)}` +
    '<label for="direccion">Dirección de una página</label>' +
    `<input id="direccion" name="url" type="url" inputmode="url"${conservada} required${error.atributos}>${error.parrafo}` +
    '<button class="boton boton--ancho" type="submit">Añadir la página</button></form>'
  );
}

function bloqueDeAnadir(dominio: string, anadido: ResultadoDeAnadir | undefined): string {
  const aviso = anadido?.ok === true ? avisoDeAnadido(anadido.nombre, anadido.paginasSinTexto) : '';
  return (
    '<section class="bloque" aria-labelledby="titulo-anadir"><h2 id="titulo-anadir">Añadir material</h2>' +
    `${aviso}${formularioDeSubir(dominio, rechazoDe(anadido, 'fichero'))}${formularioDeLaUrl(dominio, anadido)}</section>`
  );
}

/**
 * Pendiente de decisión del dueño (`pant-pantallas-material`): la página de elegir dominio, sin `vista.dominio`. Se
 * deja aparte para que `cuerpoDeMaterial` no cambie cuando se escriba.
 */
function cuerpoDeElegirDominio(vista: VistaDeMaterial): string {
  // La vista va como `cause`: lo único que hace falta para depurar mientras no se escriba la página.
  throw new Error('sin implementar: elegir dominio, pendiente de la decisión del dueño', { cause: vista });
}

/**
 * El `<main class="pantalla">` de Material, con `<h1>Material</h1>`, como `maquetas/material.html` y con las clases del
 * CSS servido (sin CSS nuevo: la hoja es igual a la de las maquetas, `estilo.test.ts`). Todo texto de fuera (nombres,
 * URL, motivos) va escapado con `escapar`.
 *
 * Sin `vista.dominio`: un solo bloque «Dominio» (`titulo-dominio`) con
 * - los dominios de `vista.dominios` como enlaces `/material?dominio=<encodeURIComponent>` en una `ul.lista`, o «Aún no
 *   hay ningún dominio con contenido aprobado.» si no hay;
 * - un formulario `GET` a `/material` con el campo `dominio` («Nombre del dominio», `label for`, `type="text"`,
 *   `autocomplete="off"`, `autocapitalize="none"`, `required`) en un `div.campo`, con `campo--error`, `aria-invalid="true"`
 *   y `p.campo__error` enlazado con `aria-describedby` si hay `errorDelDominio`, y el botón «Abrir el dominio».
 *
 * Con `vista.dominio`, en este orden:
 * 1. `#aviso-del-borrador`: SIEMPRE presente, porque el sondeo lo busca por su `id`. Según `borrador`:
 *    - `ninguno`: `<div id="aviso-del-borrador"></div>`, vacío;
 *    - `pendiente_de_revisar`: `<section class="bloque bloque--limon" id="aviso-del-borrador" aria-labelledby="titulo-borrador">`
 *      con `<h2 id="titulo-borrador">Borrador de <dominio></h2>` y «Tiene piezas pendientes de revisar.» (sin enlace
 *      todavía: la pantalla de revisión no existe en este corte);
 *    - `redactando`: la misma sección con `data-sondear`, `role="status"`, y «Redactando el borrador…»;
 *    - `fallo`: la misma sección con `role="status"` y `texto`, escapado.
 * 2. El bloque del material (`titulo-material`, «Material de <dominio>»): la `ul.lista` de `documentos`, una `li` por
 *    documento con su nombre y su `span.marca` («URL» si empieza por `http://` o `https://`; si no, la extensión en
 *    mayúsculas: PDF, PPTX, DOCX), o «Aún no hay material de este dominio.» sin documentos. Con documentos y sin
 *    `redactando`, el formulario `POST` a `RUTA_DE_REDACTAR` con el `dominio` oculto, el documento (un `input` oculto si
 *    solo hay uno; si hay varios, un `select name="documento"` con su `label` «Documento») y el botón
 *    `boton boton--secundario boton--ancho` «Redactar un borrador».
 * 3. El bloque «Añadir material» (`titulo-anadir`):
 *    - el aviso de `anadido` si es un éxito: `<p role="status">Se ha añadido «<nombre>».</p>` y, si hay
 *      `paginasSinTexto`, `<p>` con «La página 2 no tiene texto.» / «Las páginas 2, 5 y 7 no tienen texto.» (las frases de
 *      @MATE-1.7);
 *    - el formulario de subir: `POST` a `RUTA_DE_SUBIR`, `enctype="multipart/form-data"`, `dominio` oculto, `label`
 *      «Subir un fichero» y `input type="file" name="fichero" accept=".pdf,.pptx,.docx" required`, «PDF, PPTX o DOCX.»
 *      (`texto-suave`) y el botón «Subir el fichero»;
 *    - el formulario de la URL, como la maqueta: `POST` a `RUTA_DE_LA_URL`, `dominio` oculto, `label` «Dirección de una
 *      página», `input type="url" name="url" inputmode="url" required`, y el botón «Añadir la página». Con un
 *      `anadido` rechazado de origen `url`, el campo conserva su `url`, lleva `campo--error`, `aria-invalid="true"` y
 *      el `motivo` en `p.campo__error` (`aria-describedby`); el de origen `fichero` hace lo mismo en el formulario de
 *      subir, sin valor.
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
    bloqueDeAnadir(dominio, vista.anadido) +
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

/** El último resultado de añadir material de cada dominio, hasta el siguiente intento. */
const ultimosAnadidos = new Map<string, ResultadoDeAnadir>();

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

const MOTIVO_SIN_FICHERO = 'Elige un fichero.';
const MOTIVO_SIN_URL = 'Escribe la dirección de una página.';

/** Los dominios del índice de Hoy, para elegir uno; si la aplicación rechaza, ninguno. */
function dominiosDeHoy(aplicacion: Aplicacion, dispositivo: string): readonly string[] {
  const modelo = aplicacion.abrirPantalla({ dispositivo, pantalla: 'hoy' });
  // `abrirPantalla` devuelve el modelo de cualquier pantalla: para `hoy` siempre es el de Hoy, pero el tipo no lo sabe.
  return modelo.ok && modelo.valor.pantalla === 'hoy' ? modelo.valor.dominios.map(({ dominio }) => dominio) : [];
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
  dominios: readonly string[],
): Resultado<VistaDeMaterial> {
  const material = aplicacion.listarMaterial({ dominio });
  if (!material.ok) {
    // Un nombre que no vale no es un 404: se vuelve a pedir en la página de elegir dominio.
    const sinDominio = { dominios, documentos: [], borrador: { estado: 'ninguno' } } as const;
    return material.campo === 'dominio' ? aceptar({ ...sinDominio, errorDelDominio: material.motivo }) : material;
  }
  const anadido = ultimosAnadidos.get(dominio);
  return aceptar({
    dominio,
    dominios,
    documentos: material.valor,
    borrador: borradorDe(aplicacion, dominio),
    ...(anadido === undefined ? {} : { anadido }),
  });
}

/** Reúne la vista de `GET /material`: con `dominio` en la consulta, la del dominio; sin él, la de elegir uno. */
function reunirLaVista({ aplicacion, dispositivo, parametros }: PeticionDePantalla): Resultado<VistaDeMaterial> {
  const dominios = dominiosDeHoy(aplicacion, dispositivo);
  const dominio = parametros.get('dominio');
  if (dominio === null) {
    return aceptar({ dominios, documentos: [], borrador: { estado: 'ninguno' } });
  }
  return vistaDelDominio(aplicacion, dominio, dominios);
}

/** Adonde redirige una acción: el Material del dominio. */
function materialDe(dominio: string): string {
  return `${RUTA_DE_MATERIAL}?dominio=${encodeURIComponent(dominio)}`;
}

/**
 * Una acción sobre el dominio del formulario que redirige a su Material. Con un dominio que no vale no hace nada y
 * redirige a la página de elegir dominio.
 */
function accionSobreElDominio(
  hacer: (peticion: PeticionDePantalla, dominio: string) => Promise<void>,
): (peticion: PeticionDePantalla) => Promise<string> {
  return async (peticion) => {
    const dominio = peticion.parametros.get('dominio') ?? '';
    if (!dominioValido(dominio).ok) {
      return RUTA_DE_MATERIAL;
    }
    await hacer(peticion, dominio);
    return materialDe(dominio);
  };
}

/**
 * El resultado de la aplicación como lo pinta la página. `nombre` es el del fichero o la URL: con la URL, un rechazo
 * la conserva para devolverla al campo.
 */
function resultadoDeAnadir(
  origen: 'fichero' | 'url',
  nombre: string,
  resultado: Resultado<MaterialAnadido>,
): ResultadoDeAnadir {
  if (resultado.ok) {
    return { origen, ok: true, nombre, paginasSinTexto: resultado.valor.paginasSinTexto };
  }
  return { origen, ok: false, motivo: resultado.motivo, ...(origen === 'url' ? { url: nombre } : {}) };
}

async function subirElFichero({ aplicacion, archivos }: PeticionDePantalla, dominio: string): Promise<void> {
  const fichero = archivos?.get('fichero');
  const resultado =
    fichero === undefined
      ? rechazar(MOTIVO_SIN_FICHERO)
      : await aplicacion.anadirMaterial({ dominio, nombre: fichero.nombre, bytes: fichero.bytes });
  ultimosAnadidos.set(dominio, resultadoDeAnadir('fichero', fichero?.nombre ?? '', resultado));
}

async function anadirLaPagina({ aplicacion, parametros }: PeticionDePantalla, dominio: string): Promise<void> {
  const url = (parametros.get('url') ?? '').trim();
  const resultado = url === '' ? rechazar(MOTIVO_SIN_URL) : await aplicacion.anadirMaterial({ dominio, url });
  ultimosAnadidos.set(dominio, resultadoDeAnadir('url', url, resultado));
}

/** Solo redacta un documento del material del dominio: lo que no está en la lista no llega a la IA. */
function pedirElBorrador({ aplicacion, parametros }: PeticionDePantalla, dominio: string): Promise<void> {
  const documento = parametros.get('documento') ?? '';
  const material = aplicacion.listarMaterial({ dominio });
  if (material.ok && material.valor.includes(documento)) {
    redactarEnSegundoPlano(aplicacion, dominio, documento);
  }
  return Promise.resolve();
}

/**
 * Material: `GET /material` y `GET /material?dominio=<dominio>`. Reúne la `VistaDeMaterial`:
 * - los dominios, del modelo de Hoy (`aplicacion.abrirPantalla({ dispositivo, pantalla: 'hoy' })`; si rechaza, ninguno);
 * - con dominio: `listarMaterial`; si rechaza con `campo` `dominio`, la página es la de elegir dominio con
 *   `errorDelDominio` (no un 404);
 * - el borrador: `redactando` o `fallo` de la memoria; si no hay apunte, `pendiente_de_revisar` si `abrirRevision`
 *   acepta y alguno de sus grupos tiene piezas, y `ninguno` en los demás casos.
 * Con la pestaña Material marcada y el título «Material». Las acciones, todas con `dominio` en el formulario y
 * redirigiendo a `/material?dominio=<encodeURIComponent(dominio)>`:
 * - `RUTA_DE_SUBIR`: el fichero de `archivos.get('fichero')` a `anadirMaterial`, y guarda el resultado como
 *   `ResultadoDeAnadir` (de origen `fichero`); sin fichero, un rechazo con el motivo «Elige un fichero.»;
 * - `RUTA_DE_LA_URL`: `url` (sin espacios de los lados) a `anadirMaterial`, y guarda el resultado (de origen `url`, con
 *   la `url` si se rechaza); sin url, un rechazo con «Escribe la dirección de una página.»;
 * - `RUTA_DE_REDACTAR`: `redactarEnSegundoPlano` con el `documento` del formulario, solo si está en `listarMaterial`.
 * Una acción con un dominio que no vale redirige a `/material` sin hacer nada.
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
    [RUTA_DE_SUBIR]: accionSobreElDominio(subirElFichero),
    [RUTA_DE_LA_URL]: accionSobreElDominio(anadirLaPagina),
    [RUTA_DE_REDACTAR]: accionSobreElDominio(pedirElBorrador),
  },
};
