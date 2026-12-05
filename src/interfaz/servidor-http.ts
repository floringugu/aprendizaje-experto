import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Aplicacion } from '../aplicacion/comun/aplicacion.ts';
import type { Ficheros } from '../aplicacion/comun/puertos.ts';
import { dispositivoEmparejado } from '../aplicacion/pant/emparejamiento.ts';
import { buscarEstatico } from './estaticos.ts';
import type { CarpetasEstaticas } from './estaticos.ts';
import { direccionPermitida, esLoopback } from './filtro.ts';
import { documento } from './render/documento.ts';
import type { PantallaWeb } from './render/pantalla-web.ts';
import {
  dispositivoDeLaPeticion,
  enviarEstatico,
  enviarFallo,
  enviarHostNoPermitido,
  enviarHtml,
  enviarMetodoNoPermitido,
  enviarNoEncontrado,
  enviarProhibido,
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
   * el tema de `consultarPreferencias` (`<html data-tema="…">`); si la página rechaza, 404 sin datos. Un `POST` a la
   * ruta de una de sus acciones la llama con el formulario y redirige (303) a lo que devuelva. Las dos cosas, solo
   * con un dispositivo emparejado (`dispositivoEmparejado`): sin él, el 403 de siempre. Un `POST` a otra ruta, 404.
   */
  readonly pantallas: readonly PantallaWeb[];
  /** De dónde sale la dirección del otro lado; por defecto, la del socket. Un cambio solo lo hacen las pruebas. */
  readonly direccionRemota?: (peticion: IncomingMessage) => string | undefined;
  /** Página del PC con el QR, con el texto que se le pasa como SVG. */
  readonly paginaDeEmparejamiento: (svg: string, enlace: string) => string;
}

export interface ServidorEnMarcha {
  readonly puerto: number;
  cerrar(): Promise<void>;
}

const NOMBRES_DE_LOOPBACK: readonly string[] = ['localhost', '127.0.0.1', '[::1]'];

/** El cuerpo más grande de un `POST` que se lee, en bytes (64 KiB), como texto: ESLint no admite números sueltos. */
const MAXIMO_DEL_CUERPO = Number('65536');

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
  enviarHtml(respuesta, opciones.paginaDeEmparejamiento(opciones.dibujarQr(texto), texto));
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
 * Si la página rechaza, 404 sin datos; si no, va envuelta en el documento con el tema de las preferencias.
 */
function mostrarPantalla(contexto: Contexto, pantalla: PantallaWeb, { peticion, respuesta, url }: Intercambio): void {
  const { opciones } = contexto;
  const dispositivo = dispositivoDeConfianza(opciones, peticion);
  if (dispositivo === undefined) {
    enviarProhibido(respuesta, FRASE_SIN_EMPAREJAR);
    return;
  }
  const { aplicacion } = opciones;
  const pagina = pantalla.pagina({ aplicacion, dispositivo, parametros: url.searchParams });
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
  enviarHtml(respuesta, documento({ tema, vibracion, titulo, cuerpo, pestana }));
}

async function darEstatico(contexto: Contexto, ruta: string, respuesta: ServerResponse): Promise<void> {
  const estatico = await buscarEstatico(contexto.opciones.carpetas, ruta);
  if (estatico === undefined) {
    enviarNoEncontrado(respuesta);
    return;
  }
  enviarEstatico(respuesta, estatico.tipo, estatico.cuerpo);
}

async function atenderGet(contexto: Contexto, intercambio: Intercambio): Promise<void> {
  const { respuesta, url } = intercambio;
  const pantalla = contexto.opciones.pantallas.find((candidata) => candidata.ruta === url.pathname);
  if (pantalla !== undefined) {
    mostrarPantalla(contexto, pantalla, intercambio);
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

async function leerCuerpo(peticion: IncomingMessage): Promise<string | undefined> {
  const trozos: Buffer[] = [];
  let leidos = 0;
  for await (const trozo of peticion) {
    const bytes = Buffer.from(trozo as Uint8Array);
    leidos += bytes.length;
    if (leidos > MAXIMO_DEL_CUERPO) {
      return undefined;
    }
    trozos.push(bytes);
  }
  return Buffer.concat(trozos).toString('utf8');
}

/** Un `POST`: el `Origin` y el dispositivo, igual para todas las acciones; después, la acción de la ruta, de la pantalla que la tenga. */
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
  const cuerpo = accion === undefined ? undefined : await leerCuerpo(peticion);
  if (accion === undefined || cuerpo === undefined) {
    enviarNoEncontrado(respuesta);
    return;
  }
  redirigir(
    respuesta,
    accion({ aplicacion: opciones.aplicacion, dispositivo, parametros: new URLSearchParams(cuerpo) }),
  );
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
  const contexto: Contexto = { opciones, puerto: () => (servidor.address() as AddressInfo).port };
  const servidor = createServer((peticion, respuesta) => {
    atender(contexto, peticion, respuesta).catch(() => {
      // Un fallo no previsto no cuenta nada de dentro: 500 sin detalle, y el servidor sigue.
      enviarFallo(respuesta);
    });
  });
  await escuchar(servidor, opciones.puerto);
  return {
    puerto: contexto.puerto(),
    cerrar: () =>
      new Promise((resolver) => {
        servidor.close(() => {
          resolver();
        });
        servidor.closeAllConnections();
      }),
  };
}
