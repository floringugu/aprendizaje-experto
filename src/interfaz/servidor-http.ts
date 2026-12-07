import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Aplicacion } from '../aplicacion/comun/aplicacion.ts';
import type { Ficheros } from '../aplicacion/comun/puertos.ts';
import { BYTES_MAXIMOS_DESCARGA_WEB } from '../dominio/comun/unidades.ts';
import { dispositivoEmparejado } from '../aplicacion/pant/emparejamiento.ts';
import { huellaDeLosEstaticos, servirEstatico } from './estaticos.ts';
import type { CarpetasEstaticas } from './estaticos.ts';
import { direccionPermitida, esLoopback } from './filtro.ts';
import { paginaSinEmparejar } from './paginas.ts';
import { documento } from './render/documento.ts';
import type { ArchivoSubido, PantallaWeb, PeticionDePantalla, RecursoDePantalla } from './render/pantalla-web.ts';
import {
  dispositivoDeLaPeticion,
  enviarEstatico,
  enviarFallo,
  enviarHostNoPermitido,
  enviarHtml,
  enviarMetodoNoPermitido,
  enviarNoEncontrado,
  enviarProhibido,
  enviarProhibidoConPagina,
  enviarRecurso,
  FRASE_CLAVE_QUE_NO_VALE,
  FRASE_SIN_EMPAREJAR,
  ponerCabecerasDeSeguridad,
  redirigir,
} from './respuestas.ts';

// El servidor `node:http` (PANT, «El servidor»). Traduce HTTP a las llamadas de `Aplicacion` y un modelo de pantalla
// a HTML; no sabe de qué va cada pantalla. La raíz de composición, que lo arranca con los adaptadores, es `servidor.ts`.

export interface OpcionesServidor {
  /** Toda la aplicación: el servidor usa el emparejamiento y las preferencias, y se la pasa a cada pantalla. */
  readonly aplicacion: Aplicacion;
  /** Para saber si el dispositivo de un `POST` está emparejado, con el mismo predicado que `abrirPantalla`. */
  readonly ficheros: Ficheros;
  /** El puerto en el que escuchar; `0` elige uno libre. */
  readonly puerto: number;
  /** Los `Host` que valen además de `localhost`, `127.0.0.1` y `[::1]`, sin puerto: la dirección del QR y `DIRECCION`. */
  readonly nombresPropios: readonly string[];
  readonly carpetas: CarpetasEstaticas;
  /** El QR de un texto, como `<svg>`. */
  readonly dibujarQr: (texto: string) => string;
  /**
   * Las pantallas, de `cargarPantallas`. Un `GET` a la ruta de una pide su página y la envuelve con `documento`, con
   * el modo de `consultarPreferencias` (`<html data-tema="…">`) y el tema de `consultarTemaElegido` (`data-paleta`, `/tema.css`); si la página rechaza, 404 sin datos. Un `POST` a la
   * ruta de una de sus acciones la llama con el formulario y redirige (303) a lo que devuelva. Las dos cosas, solo
   * con un dispositivo emparejado (`dispositivoEmparejado`): sin él, el 403 de siempre. Un `POST` a otra ruta, 404.
   */
  readonly pantallas: readonly PantallaWeb[];
  /** De dónde sale la dirección del otro lado; por defecto, la del socket. Un cambio solo lo hacen las pruebas. */
  readonly direccionRemota?: (peticion: IncomingMessage) => string | undefined;
  /** Página del PC con el QR, con el texto que se le pasa como SVG y la huella de la versión de los estáticos. */
  readonly paginaDeEmparejamiento: (svg: string, enlace: string, huella: string) => string;
}

export interface ServidorEnMarcha {
  readonly puerto: number;
  /** La huella de la versión de los estáticos (`huellaDeLosEstaticos`), calculada al arrancar: la de `/v/<huella>/…`. */
  readonly huella: string;
  cerrar(): Promise<void>;
}

const NOMBRES_DE_LOOPBACK: readonly string[] = ['localhost', '127.0.0.1', '[::1]'];

/** El cuerpo más grande de un `POST` que se lee, en bytes (64 KiB), como texto: ESLint no admite números sueltos. */
const MAXIMO_DEL_CUERPO = Number('65536');

/**
 * El cuerpo más grande de un `POST` multipart: el tope de una descarga más el margen del envoltorio (las cabeceras de
 * cada parte y los separadores), que reutiliza el tope de un formulario normal.
 */
const MAXIMO_DEL_MULTIPART = BYTES_MAXIMOS_DESCARGA_WEB + MAXIMO_DEL_CUERPO;

/** Cómo empieza el `Content-Type` de un formulario con ficheros (en minúsculas). */
const TIPO_MULTIPART = 'multipart/form-data';

/** `Max-Age` de la cookie del dispositivo: un año, en segundos. */
const SEGUNDOS_DE_UN_ANIO = '31536000';

/** La cabecera que activa las reglas de especulación, y su valor: la URL de la regla, entre comillas dobles (es un *structured field*). */
const CABECERA_DE_PRECARGA = 'Speculation-Rules';
const REGLAS_DE_PRECARGA = '"/reglas/precarga.json"';

const COOKIE_DEL_DISPOSITIVO = (token: string): string =>
  `dispositivo=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SEGUNDOS_DE_UN_ANIO}`;

/** Una petición, la respuesta que se le da y su URL ya leída (la ruta y la consulta). */
interface Intercambio {
  readonly peticion: IncomingMessage;
  readonly respuesta: ServerResponse;
  readonly url: URL;
}

interface Contexto {
  readonly opciones: OpcionesServidor;
  readonly puerto: () => number;
  /** La huella de los estáticos, calculada una vez al arrancar. */
  readonly huella: string;
}

function direccionDe(opciones: OpcionesServidor, peticion: IncomingMessage): string | undefined {
  return (opciones.direccionRemota ?? ((origen) => origen.socket.remoteAddress))(peticion);
}

function hostPermitido(contexto: Contexto, host: string | undefined, nombres: readonly string[]): boolean {
  return host !== undefined && nombres.some((nombre) => host === `${nombre}:${String(contexto.puerto())}`);
}

function emparejarEnElPc(contexto: Contexto, { peticion, respuesta }: Intercambio): void {
  const { opciones } = contexto;
  if (
    !esLoopback(direccionDe(opciones, peticion)) ||
    !hostPermitido(contexto, peticion.headers.host, NOMBRES_DE_LOOPBACK)
  ) {
    enviarProhibido(respuesta, FRASE_SIN_EMPAREJAR);
    return;
  }
  const { texto } = opciones.aplicacion.abrirEmparejamiento();
  enviarHtml(respuesta, opciones.paginaDeEmparejamiento(opciones.dibujarQr(texto), texto, contexto.huella));
}

function entrar(contexto: Contexto, url: URL, respuesta: ServerResponse): void {
  const emparejado = contexto.opciones.aplicacion.emparejar({ clave: url.searchParams.get('clave') ?? '' });
  if (!emparejado.ok) {
    enviarProhibido(respuesta, FRASE_CLAVE_QUE_NO_VALE);
    return;
  }
  redirigir(respuesta, '/', { 'Set-Cookie': COOKIE_DEL_DISPOSITIVO(emparejado.valor.dispositivo) });
}

/**
 * El token del dispositivo de la petición, solo si está emparejado; si no, `undefined`. `dispositivoEmparejado` da un
 * `boolean` y no estrecha el tipo, y las pantallas necesitan el token como texto.
 */
function dispositivoDeConfianza(opciones: OpcionesServidor, peticion: IncomingMessage): string | undefined {
  const dispositivo = dispositivoDeLaPeticion(peticion);
  return dispositivoEmparejado(opciones.ficheros, dispositivo) ? dispositivo : undefined;
}

/**
 * Un `GET` a la ruta de una pantalla: la puerta del dispositivo es la misma para todas y va antes de pedir su página.
 * Si la página rechaza, 404 sin datos; si no, va envuelta en el documento con el modo de las preferencias y el tema elegido.
 */
async function mostrarPantalla(
  contexto: Contexto,
  pantalla: PantallaWeb,
  { peticion, respuesta, url }: Intercambio,
): Promise<void> {
  const { opciones } = contexto;
  const dispositivo = dispositivoDeConfianza(opciones, peticion);
  if (dispositivo === undefined) {
    enviarProhibidoConPagina(respuesta, paginaSinEmparejar(contexto.huella));
    return;
  }
  const { aplicacion } = opciones;
  const pagina = await pantalla.pagina({ aplicacion, dispositivo, parametros: url.searchParams });
  if (!pagina.ok) {
    enviarNoEncontrado(respuesta);
    return;
  }
  const { titulo, cuerpo, pestana, precarga } = pagina.valor;
  if (precarga === true) {
    // La regla prerenderiza los enlaces con `data-precarga` (decisión 4): la siguiente pregunta ya está lista al tocar.
    respuesta.setHeader(CABECERA_DE_PRECARGA, REGLAS_DE_PRECARGA);
  }
  const { tema, vibracion } = aplicacion.consultarPreferencias();
  const temaElegido = aplicacion.consultarTemaElegido();
  enviarHtml(respuesta, documento({ huella: contexto.huella, tema, temaElegido, vibracion, titulo, cuerpo, pestana }));
}

/** Un `GET` a un recurso de una pantalla (el diagrama): la misma puerta del dispositivo y, si rechaza, 404 sin datos. */
function mostrarRecurso(
  contexto: Contexto,
  recurso: RecursoDePantalla,
  { peticion, respuesta, url }: Intercambio,
): void {
  const { opciones } = contexto;
  const dispositivo = dispositivoDeConfianza(opciones, peticion);
  if (dispositivo === undefined) {
    enviarProhibido(respuesta, FRASE_SIN_EMPAREJAR);
    return;
  }
  const contenido = recurso({ aplicacion: opciones.aplicacion, dispositivo, parametros: url.searchParams });
  if (contenido.ok) {
    enviarRecurso(respuesta, contenido.valor);
  } else {
    enviarNoEncontrado(respuesta);
  }
}

async function darEstatico(contexto: Contexto, ruta: string, respuesta: ServerResponse): Promise<void> {
  const estatico = await servirEstatico(contexto.opciones.carpetas, contexto.huella, ruta);
  if (estatico === undefined) {
    enviarNoEncontrado(respuesta);
    return;
  }
  enviarEstatico(respuesta, estatico);
}

async function atenderGet(contexto: Contexto, intercambio: Intercambio): Promise<void> {
  const { respuesta, url } = intercambio;
  const { pantallas } = contexto.opciones;
  const pantalla = pantallas.find((candidata) => candidata.ruta === url.pathname);
  const recurso = pantallas
    .map((candidata) => candidata.recursos?.[url.pathname])
    .find((buscado) => buscado !== undefined);
  if (pantalla !== undefined) {
    await mostrarPantalla(contexto, pantalla, intercambio);
  } else if (recurso !== undefined) {
    mostrarRecurso(contexto, recurso, intercambio);
  } else if (url.pathname === '/emparejar') {
    emparejarEnElPc(contexto, intercambio);
  } else if (url.pathname === '/entrar') {
    entrar(contexto, url, respuesta);
  } else {
    await darEstatico(contexto, url.pathname, respuesta);
  }
}

/** Si el `Origin` de un `POST` es el propio servidor: su host, sin el esquema, es el `Host` de la petición. */
function origenDelServidor(peticion: IncomingMessage): boolean {
  const { origin, host } = peticion.headers;
  if (origin === undefined || host === undefined) {
    return false;
  }
  try {
    return new URL(origin).host === host;
  } catch (error) {
    // `new URL` solo lanza `TypeError`, con un `Origin` que no es una URL (el navegador manda `null` en algunos casos).
    if (error instanceof TypeError) {
      return false;
    }
    throw error;
  }
}

/** Lee el cuerpo de la petición como bytes; `undefined` si pasa de `tope` (se deja de leer en cuanto se pasa). */
async function leerBytes(peticion: IncomingMessage, tope: number): Promise<Buffer | undefined> {
  const trozos: Buffer[] = [];
  let leidos = 0;
  for await (const trozo of peticion) {
    const bytes = Buffer.from(trozo as Uint8Array);
    leidos += bytes.length;
    if (leidos > tope) {
      return undefined;
    }
    trozos.push(bytes);
  }
  return Buffer.concat(trozos);
}

/** Lo que una acción recibe del cuerpo de un `POST`: los campos de texto y, si era multipart, los ficheros. */
type Formulario = Pick<PeticionDePantalla, 'parametros' | 'archivos'>;

/** Reparte las partes de un multipart: el texto a los parámetros y los ficheros con contenido a los archivos. */
async function repartirPartes(formulario: FormData): Promise<Formulario> {
  const parametros = new URLSearchParams();
  const archivos = new Map<string, ArchivoSubido>();
  for (const [campo, valor] of formulario) {
    if (typeof valor === 'string') {
      parametros.append(campo, valor);
    } else if (valor.size > 0) {
      // Un campo de fichero sin fichero elegido llega como un fichero vacío: no cuenta como subido.
      archivos.set(campo, { nombre: valor.name, bytes: new Uint8Array(await valor.arrayBuffer()) });
    }
  }
  return { parametros, archivos };
}

/** Lo único que se usa de un `Response`: `undici-types` marca `formData()` como obsoleto para cuerpos sin tope. */
interface LectorDePartes {
  formData(): Promise<FormData>;
}

/**
 * Parte un multipart con el analizador de Node. El aviso de `formData()` es por leer el cuerpo entero en memoria: aquí
 * ya está leído, con tope (`MAXIMO_DEL_MULTIPART`), y no hay dependencia de npm que lo cambie (no se añaden).
 */
function leerPartes(bytes: Buffer, tipo: string): Promise<FormData> {
  const lector: LectorDePartes = new Response(bytes, { headers: { 'content-type': tipo } });
  return lector.formData();
}

/**
 * Un cuerpo `multipart/form-data`. El tope es el de una descarga más el margen del envoltorio (cabeceras de cada parte
 * y separadores). `undefined` si es demasiado grande o si no se puede leer como multipart (roto, sin `boundary`).
 */
async function leerMultipart(peticion: IncomingMessage, tipo: string): Promise<Formulario | undefined> {
  const bytes = await leerBytes(peticion, MAXIMO_DEL_MULTIPART);
  if (bytes === undefined) {
    return undefined;
  }
  let partes: FormData;
  try {
    partes = await leerPartes(bytes, tipo);
  } catch (error) {
    // `formData()` lanza `TypeError` con un multipart que no se entiende.
    if (error instanceof TypeError) {
      return undefined;
    }
    throw error;
  }
  return repartirPartes(partes);
}

/** El formulario de un `POST`: multipart si la cabecera lo dice, y si no, urlencoded con el tope de 64 KiB. */
async function leerFormulario(peticion: IncomingMessage): Promise<Formulario | undefined> {
  const tipo = peticion.headers['content-type'] ?? '';
  if (tipo.toLowerCase().startsWith(TIPO_MULTIPART)) {
    return leerMultipart(peticion, tipo);
  }
  const cuerpo = await leerBytes(peticion, MAXIMO_DEL_CUERPO);
  return cuerpo === undefined ? undefined : { parametros: new URLSearchParams(cuerpo.toString('utf8')) };
}

/**
 * Un `POST`: el `Origin` y el dispositivo, igual para todas las acciones; después, la acción de la ruta, de la pantalla
 * que la tenga. La acción puede ser asíncrona: un rechazo acaba igual que una excepción, en el 500 de `iniciarServidor`.
 */
async function atenderPost(contexto: Contexto, { peticion, respuesta, url }: Intercambio): Promise<void> {
  const { opciones } = contexto;
  const dispositivo = dispositivoDeConfianza(opciones, peticion);
  if (!origenDelServidor(peticion) || dispositivo === undefined) {
    enviarProhibido(respuesta, FRASE_SIN_EMPAREJAR);
    return;
  }
  const accion = opciones.pantallas
    .map((pantalla) => pantalla.acciones?.[url.pathname])
    .find((buscada) => buscada !== undefined);
  const formulario = accion === undefined ? undefined : await leerFormulario(peticion);
  if (accion === undefined || formulario === undefined) {
    enviarNoEncontrado(respuesta);
    return;
  }
  redirigir(respuesta, await accion({ aplicacion: opciones.aplicacion, dispositivo, ...formulario }));
}

function intercambioDe(peticion: IncomingMessage, respuesta: ServerResponse): Intercambio {
  return { peticion, respuesta, url: new URL(peticion.url ?? '/', 'http://servidor') };
}

/** Filtro de direcciones, `Host` permitido y, después, el reparto por método. */
async function atender(contexto: Contexto, peticion: IncomingMessage, respuesta: ServerResponse): Promise<void> {
  const { opciones } = contexto;
  ponerCabecerasDeSeguridad(respuesta);
  if (!direccionPermitida(direccionDe(opciones, peticion))) {
    enviarProhibido(respuesta, FRASE_SIN_EMPAREJAR);
  } else if (!hostPermitido(contexto, peticion.headers.host, [...NOMBRES_DE_LOOPBACK, ...opciones.nombresPropios])) {
    enviarHostNoPermitido(respuesta);
  } else if (peticion.method === 'GET') {
    await atenderGet(contexto, intercambioDe(peticion, respuesta));
  } else if (peticion.method === 'POST') {
    await atenderPost(contexto, intercambioDe(peticion, respuesta));
  } else {
    enviarMetodoNoPermitido(respuesta);
  }
}

function escuchar(servidor: Server, puerto: number): Promise<void> {
  return new Promise((resolver, rechazar) => {
    servidor.once('error', rechazar);
    servidor.listen(puerto, '::', () => {
      servidor.off('error', rechazar);
      resolver();
    });
  });
}

/** Arranca el servidor en `::` (IPv4 e IPv6 a la vez en Linux) y espera a que escuche. */
export async function iniciarServidor(opciones: OpcionesServidor): Promise<ServidorEnMarcha> {
  const huella = await huellaDeLosEstaticos(opciones.carpetas);
  const contexto: Contexto = { opciones, huella, puerto: () => (servidor.address() as AddressInfo).port };
  const servidor = createServer((peticion, respuesta) => {
    atender(contexto, peticion, respuesta).catch(() => {
      // Un fallo no previsto no cuenta nada de dentro: 500 sin detalle, y el servidor sigue.
      enviarFallo(respuesta);
    });
  });
  await escuchar(servidor, opciones.puerto);
  return {
    puerto: contexto.puerto(),
    huella,
    cerrar: () =>
      new Promise((resolver) => {
        servidor.close(() => {
          resolver();
        });
        servidor.closeAllConnections();
      }),
  };
}
