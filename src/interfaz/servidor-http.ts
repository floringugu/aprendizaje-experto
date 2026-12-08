import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Aplicacion } from '../aplicacion/comun/aplicacion.ts';
import type { Ficheros } from '../aplicacion/comun/puertos.ts';
import { dispositivoEmparejado } from '../aplicacion/pant/emparejamiento.ts';
import { huellaDeLosEstaticos, servirEstatico } from './estaticos.ts';
import type { CarpetasEstaticas } from './estaticos.ts';
import { direccionPermitida, esLoopback } from './filtro.ts';
import { manifiesto, paginaSinEmparejar } from './paginas.ts';
import { leerFormulario } from './formulario-http.ts';
import { documento, RUTA_DEL_MANIFIESTO } from './render/documento.ts';
import type { PantallaWeb, RecursoDePantalla } from './render/pantalla-web.ts';
import {
  cookieDelDispositivo,
  dispositivoDeLaPeticion,
  enviarEstatico,
  enviarFallo,
  enviarHostNoPermitido,
  enviarHtml,
  enviarManifiesto,
  enviarMetodoNoPermitido,
  enviarNoEncontrado,
  enviarProhibido,
  enviarProhibidoConPagina,
  enviarRecurso,
  FRASE_CLAVE_QUE_NO_VALE,
  FRASE_SIN_EMPAREJAR,
  ponerCabecerasDeSeguridad,
  redirigir,
  redirigirParaSiempre,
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
  /**
   * El origen HTTPS (`origenIndicado`, de `ORIGEN`), sin barra final; sin él, todo igual que antes. Con él:
   * - el `Host` del origen (`new URL(origen).host`, sin puerto) vale además de los de loopback, y los de `nombresPropios`
   *   dejan de valer;
   * - un `GET` o `HEAD` con otro `Host` que no sea de loopback (`localhost`, `127.0.0.1`, `[::1]`, con cualquier puerto) da
   *   301 a `<origen><ruta><consulta>`; el resto de peticiones con un `Host` que no vale, el 421 de siempre;
   * - la cookie `dispositivo` lleva `Secure`.
   * `/emparejar` sigue pidiendo `Host` de loopback con su puerto (`tailscale serve` llega con el `Host` del origen) y, con origen,
   * niega además lo que traiga `X-Forwarded-For`: lo que llega por el proxy nunca es el PC.
   */
  readonly origen?: string | undefined;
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

/** La cabecera que activa las reglas de especulación, y su valor: la URL de la regla, entre comillas dobles (es un *structured field*). */
const CABECERA_DE_PRECARGA = 'Speculation-Rules';
const REGLAS_DE_PRECARGA = '"/reglas/precarga.json"';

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
  /** El `Host` del origen (`new URL(origen).host`), calculado una vez; `undefined` si no hay origen. */
  readonly hostDelOrigen: string | undefined;
}

function direccionDe(opciones: OpcionesServidor, peticion: IncomingMessage): string | undefined {
  return (opciones.direccionRemota ?? ((origen) => origen.socket.remoteAddress))(peticion);
}

function hostPermitido(contexto: Contexto, host: string | undefined, nombres: readonly string[]): boolean {
  return host !== undefined && nombres.some((nombre) => host === `${nombre}:${String(contexto.puerto())}`);
}

/** Si el `Host` es de loopback, con cualquier puerto o sin él: el del PC, que nunca se redirige. */
function hostEsDeLoopback(host: string): boolean {
  return NOMBRES_DE_LOOPBACK.some((nombre) => host.startsWith(nombre) && /^(:\d+)?$/.test(host.slice(nombre.length)));
}

/**
 * Si el `Host` vale para este servidor. Sin origen: loopback y `nombresPropios`, con el puerto del servidor. Con origen:
 * loopback con el puerto del servidor, o exactamente el host del origen (`tailscale serve` no pone puerto); los
 * `nombresPropios` dejan de valer, para que la dirección vieja lleve a la nueva.
 */
function hostValeParaElServidor(contexto: Contexto, host: string | undefined): boolean {
  const { hostDelOrigen, opciones } = contexto;
  if (hostDelOrigen === undefined) {
    return hostPermitido(contexto, host, [...NOMBRES_DE_LOOPBACK, ...opciones.nombresPropios]);
  }
  return host === hostDelOrigen || hostPermitido(contexto, host, NOMBRES_DE_LOOPBACK);
}

/**
 * Si la petición viene de un proxy inverso (`X-Forwarded-For`) con `origen`: `tailscale serve` reenvía todo desde
 * 127.0.0.1 y pone esa cabecera, así que la dirección ya no distingue al PC de un dispositivo de la red.
 */
function llegaPorElProxy(contexto: Contexto, peticion: IncomingMessage): boolean {
  return contexto.hostDelOrigen !== undefined && peticion.headers['x-forwarded-for'] !== undefined;
}

function emparejarEnElPc(contexto: Contexto, { peticion, respuesta }: Intercambio): void {
  const { opciones } = contexto;
  if (
    llegaPorElProxy(contexto, peticion) ||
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
  redirigir(respuesta, '/', {
    'Set-Cookie': cookieDelDispositivo(emparejado.valor.dispositivo, contexto.hostDelOrigen !== undefined),
  });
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

/**
 * Lo que el servidor contesta por sí mismo, sin pantalla ni recurso que lo capture: el emparejamiento, el manifiesto
 * (sin emparejar, como los estáticos; no lleva nada del progreso) y, si no es ninguno, un estático.
 */
async function atenderRutaDelServidor(contexto: Contexto, intercambio: Intercambio): Promise<void> {
  const { respuesta, url } = intercambio;
  if (url.pathname === '/emparejar') {
    emparejarEnElPc(contexto, intercambio);
  } else if (url.pathname === '/entrar') {
    entrar(contexto, url, respuesta);
  } else if (url.pathname === RUTA_DEL_MANIFIESTO) {
    enviarManifiesto(respuesta, manifiesto(contexto.huella));
  } else {
    await darEstatico(contexto, url.pathname, respuesta);
  }
}

async function atenderGet(contexto: Contexto, intercambio: Intercambio): Promise<void> {
  const { url } = intercambio;
  const { pantallas } = contexto.opciones;
  const pantalla = pantallas.find((candidata) => candidata.ruta === url.pathname);
  const recurso = pantallas
    .map((candidata) => candidata.recursos?.[url.pathname])
    .find((buscado) => buscado !== undefined);
  if (pantalla !== undefined) {
    await mostrarPantalla(contexto, pantalla, intercambio);
  } else if (recurso !== undefined) {
    mostrarRecurso(contexto, recurso, intercambio);
  } else {
    await atenderRutaDelServidor(contexto, intercambio);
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

/**
 * Un `Host` que no vale. Con origen, un `GET` o `HEAD` cuyo `Host` no es de loopback (la dirección vieja, la de la wifi,
 * un nombre ajeno) va con 301 a la misma ruta y consulta bajo el origen: se construye con la `url` ya leída y con el
 * origen de la configuración, así que ningún texto de la petición saca al navegador de él. El resto, el 421 de siempre.
 */
function responderAHostQueNoVale(contexto: Contexto, peticion: IncomingMessage, respuesta: ServerResponse): void {
  const { origen } = contexto.opciones;
  const { method } = peticion;
  const { host } = peticion.headers;
  const esLectura = method === 'GET' || method === 'HEAD';
  if (origen === undefined || !esLectura || host === undefined || hostEsDeLoopback(host)) {
    enviarHostNoPermitido(respuesta);
    return;
  }
  const { pathname, search } = intercambioDe(peticion, respuesta).url;
  redirigirParaSiempre(respuesta, `${origen}${pathname}${search}`);
}

/** El reparto por método, ya con la dirección y el `Host` aceptados. */
async function repartirPorMetodo(
  contexto: Contexto,
  peticion: IncomingMessage,
  respuesta: ServerResponse,
): Promise<void> {
  if (peticion.method === 'GET') {
    await atenderGet(contexto, intercambioDe(peticion, respuesta));
  } else if (peticion.method === 'POST') {
    await atenderPost(contexto, intercambioDe(peticion, respuesta));
  } else {
    enviarMetodoNoPermitido(respuesta);
  }
}

/** Filtro de direcciones, `Host` permitido y, después, el reparto por método. */
async function atender(contexto: Contexto, peticion: IncomingMessage, respuesta: ServerResponse): Promise<void> {
  ponerCabecerasDeSeguridad(respuesta);
  if (!direccionPermitida(direccionDe(contexto.opciones, peticion))) {
    enviarProhibido(respuesta, FRASE_SIN_EMPAREJAR);
  } else if (!hostValeParaElServidor(contexto, peticion.headers.host)) {
    responderAHostQueNoVale(contexto, peticion, respuesta);
  } else {
    await repartirPorMetodo(contexto, peticion, respuesta);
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
  const hostDelOrigen = opciones.origen === undefined ? undefined : new URL(opciones.origen).host;
  const contexto: Contexto = {
    opciones,
    huella,
    hostDelOrigen,
    puerto: () => (servidor.address() as AddressInfo).port,
  };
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
