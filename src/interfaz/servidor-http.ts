import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Aplicacion } from '../aplicacion/comun/aplicacion.ts';
import type { Ficheros } from '../aplicacion/comun/puertos.ts';
import { dispositivoEmparejado } from '../aplicacion/pant/emparejamiento.ts';
import type { NombreDePantalla, ModeloDePantalla } from '../aplicacion/pant/pantallas.ts';
import type { Preferencias } from '../aplicacion/pant/preferencias.ts';
import { buscarEstatico } from './estaticos.ts';
import type { CarpetasEstaticas } from './estaticos.ts';
import { direccionPermitida, esLoopback } from './filtro.ts';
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

/**
 * Una acción `POST`: recibe el cuerpo del formulario, hace lo que pide con la aplicación y devuelve la ruta a la
 * que se redirige después (303). Solo se llama con un dispositivo emparejado y un `Origin` del propio servidor.
 */
export type Accion = (formulario: URLSearchParams) => string;

export interface OpcionesServidor {
  readonly aplicacion: Pick<
    Aplicacion,
    'abrirEmparejamiento' | 'abrirPantalla' | 'consultarPreferencias' | 'emparejar'
  >;
  /** Para saber si el dispositivo de un `POST` está emparejado, con el mismo predicado que `abrirPantalla`. */
  readonly ficheros: Ficheros;
  /** El puerto en el que escuchar; `0` elige uno libre. */
  readonly puerto: number;
  /** Los `Host` que valen además de `localhost`, `127.0.0.1` y `[::1]`, sin puerto: la dirección del QR y `DIRECCION`. */
  readonly nombresPropios: readonly string[];
  readonly carpetas: CarpetasEstaticas;
  /** El QR de un texto, como `<svg>`. */
  readonly dibujarQr: (texto: string) => string;
  /** La página completa de una pantalla, con el tema de las preferencias (`<html data-tema="…">`). */
  readonly renderizar: (modelo: ModeloDePantalla, preferencias: Preferencias) => string;
  /** Las acciones `POST`, por ruta. Sin ninguna, todo `POST` válido da 404. */
  readonly acciones?: ReadonlyMap<string, Accion>;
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

const PANTALLAS: ReadonlyMap<string, NombreDePantalla> = new Map([
  ['/', 'hoy'],
  ['/practica', 'practica'],
  ['/ajustes', 'ajustes'],
]);

/** El cuerpo más grande de un `POST` que se lee, en bytes (64 KiB), como texto: ESLint no admite números sueltos. */
const MAXIMO_DEL_CUERPO = Number('65536');

/** `Max-Age` de la cookie del dispositivo: un año, en segundos. */
const SEGUNDOS_DE_UN_ANIO = '31536000';

const COOKIE_DEL_DISPOSITIVO = (token: string): string =>
  `dispositivo=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SEGUNDOS_DE_UN_ANIO}`;

/** Una petición y la respuesta que se le da. */
interface Intercambio {
  readonly peticion: IncomingMessage;
  readonly respuesta: ServerResponse;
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

function mostrarPantalla(contexto: Contexto, pantalla: NombreDePantalla, { peticion, respuesta }: Intercambio): void {
  const { aplicacion, renderizar } = contexto.opciones;
  const modelo = aplicacion.abrirPantalla({ dispositivo: dispositivoDeLaPeticion(peticion), pantalla });
  if (!modelo.ok) {
    enviarProhibido(respuesta, FRASE_SIN_EMPAREJAR);
    return;
  }
  enviarHtml(respuesta, renderizar(modelo.valor, aplicacion.consultarPreferencias()));
}

async function darEstatico(contexto: Contexto, ruta: string, respuesta: ServerResponse): Promise<void> {
  const estatico = await buscarEstatico(contexto.opciones.carpetas, ruta);
  if (estatico === undefined) {
    enviarNoEncontrado(respuesta);
    return;
  }
  enviarEstatico(respuesta, estatico.tipo, estatico.cuerpo);
}

async function atenderGet(contexto: Contexto, intercambio: Intercambio, url: URL): Promise<void> {
  const { respuesta } = intercambio;
  const pantalla = PANTALLAS.get(url.pathname);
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

async function atenderPost(contexto: Contexto, { peticion, respuesta }: Intercambio, url: URL): Promise<void> {
  const { acciones, ficheros } = contexto.opciones;
  if (!origenDelServidor(peticion) || !dispositivoEmparejado(ficheros, dispositivoDeLaPeticion(peticion))) {
    enviarProhibido(respuesta, FRASE_SIN_EMPAREJAR);
    return;
  }
  const accion = acciones?.get(url.pathname);
  const cuerpo = accion === undefined ? undefined : await leerCuerpo(peticion);
  if (accion === undefined || cuerpo === undefined) {
    enviarNoEncontrado(respuesta);
    return;
  }
  redirigir(respuesta, accion(new URLSearchParams(cuerpo)));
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
    await atenderGet(contexto, { peticion, respuesta }, new URL(peticion.url ?? '/', 'http://servidor'));
  } else if (peticion.method === 'POST') {
    await atenderPost(contexto, { peticion, respuesta }, new URL(peticion.url ?? '/', 'http://servidor'));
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
