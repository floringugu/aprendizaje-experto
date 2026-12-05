import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { crearWebConFetch } from '../../../../src/infraestructura/mate/web-con-fetch.ts';

// El adaptador de `Web` (PANT, «Adaptadores»): se prueba contra un servidor `node:http` real en 127.0.0.1, sin dobles
// de `fetch`. Cada ruta del servidor provoca un caso.

type Respuesta = ServerResponse;
type Ruta = (res: Respuesta) => void;

let servidor: Server;
let base: string;

/** Responde 200 con ese cuerpo (el `Content-Length` lo pone Node) y, si se da, ese `Content-Type`. */
function responder200(cuerpo: Uint8Array, tipo?: string): Ruta {
  return (res) => {
    if (tipo === undefined) res.writeHead(200);
    else res.writeHead(200, { 'Content-Type': tipo });
    res.end(cuerpo);
  };
}

/** Responde con una redirección al destino, que puede ser relativo o llevar la base del servidor. */
const redirigir = (estado: number, destino: () => string): Ruta => {
  return (res) => {
    res.writeHead(estado, { Location: destino() });
    res.end();
  };
};

const bytesDe = (cantidad: number) => new Uint8Array(cantidad).fill(7);

const MAXIMO = 50;

/** Un trozo suelto, sin `Content-Length` ni final: el cuerpo llega «chunked». */
const trozo = (res: Respuesta, cantidad: number) => {
  res.write(bytesDe(cantidad));
};

const rutas = new Map<string, Ruta>([
  ['/ok', responder200(Uint8Array.from([1, 2, 3, 255]), 'text/html; charset=utf-8')],
  ['/pdf', responder200(Uint8Array.from([9]), 'application/pdf')],
  ['/sin-tipo', responder200(Uint8Array.from([5, 6]))],
  [
    '/404',
    (res) => {
      res.writeHead(404);
      res.end('no está');
    },
  ],
  [
    '/500',
    (res) => {
      res.writeHead(500);
      res.end('roto');
    },
  ],
  ['/bucle', redirigir(302, () => '/bucle')],
  [
    '/sin-location',
    (res) => {
      res.writeHead(302);
      res.end();
    },
  ],
  ['/a-file', redirigir(302, () => 'file:///etc/passwd')],
  ['/a-ftp', redirigir(302, () => 'ftp://x/')],
  ['/grande-con-longitud', responder200(bytesDe(MAXIMO + 1), 'text/plain')],
  [
    '/grande-troceado',
    (res) => {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      trozo(res, MAXIMO / 2);
      trozo(res, MAXIMO / 2);
      trozo(res, 1);
      res.end();
    },
  ],
  [
    '/justo-troceado',
    (res) => {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      trozo(res, MAXIMO / 2);
      trozo(res, MAXIMO / 2);
      res.end();
    },
  ],
  ['/justo', responder200(bytesDe(MAXIMO), 'text/plain')],
  ['/vacio', responder200(new Uint8Array(0), 'text/plain')],
  // Estas dos no terminan nunca: la prueba las corta con el plazo.
  ['/silencio', () => undefined],
  [
    '/a-medias',
    (res) => {
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Content-Length': '100' });
      trozo(res, 10);
    },
  ],
]);

/** Las rutas con parámetro: `/redirige-<tipo>/<estado>` y `/cadena/<n>`. */
function rutaDinamica(ruta: string): Ruta | undefined {
  const redireccion = /^\/redirige-(relativa|absoluta)\/(\d{3})$/.exec(ruta);
  if (redireccion !== null) {
    const destino = redireccion[1] === 'relativa' ? () => '../ok' : () => `${base}/ok`;
    return redirigir(Number(redireccion[2]), destino);
  }
  const cadena = /^\/cadena\/(\d+)$/.exec(ruta);
  if (cadena !== null) {
    const faltan = Number(cadena[1]);
    if (faltan === 0) return responder200(Uint8Array.from([42]), 'text/plain');
    return redirigir(302, () => `/cadena/${String(faltan - 1)}`);
  }
  return undefined;
}

beforeAll(async () => {
  servidor = createServer((peticion, res) => {
    const ruta = new URL(peticion.url ?? '/', 'http://127.0.0.1').pathname;
    const manejador = rutas.get(ruta) ?? rutaDinamica(ruta);
    if (manejador === undefined) {
      res.writeHead(404);
      res.end();
      return;
    }
    manejador(res);
  });
  await new Promise<void>((resolver) => {
    servidor.listen(0, '127.0.0.1', resolver);
  });
  base = `http://127.0.0.1:${String((servidor.address() as AddressInfo).port)}`;
});

afterAll(async () => {
  // Corta también las conexiones colgadas de las rutas que no terminan, o `close` no acabaría.
  servidor.closeAllConnections();
  await new Promise<void>((resolver) => {
    servidor.close(() => {
      resolver();
    });
  });
});

const descargar = (ruta: string, opciones = {}) => crearWebConFetch(opciones).descargar(`${base}${ruta}`);

describe('respuestas 2xx', () => {
  it('devuelve los bytes y el Content-Type tal cual', async () => {
    const pagina = await descargar('/ok');
    expect(pagina?.tipoContenido).toBe('text/html; charset=utf-8');
    expect(Array.from(pagina?.bytes ?? [])).toEqual([1, 2, 3, 255]);
  });

  it('da la cadena vacía si la respuesta no trae Content-Type', async () => {
    const pagina = await descargar('/sin-tipo');
    expect(pagina?.tipoContenido).toBe('');
    expect(Array.from(pagina?.bytes ?? [])).toEqual([5, 6]);
  });

  it('un cuerpo vacío da 0 bytes, no undefined', async () => {
    const pagina = await descargar('/vacio');
    expect(pagina?.bytes.length).toBe(0);
    expect(pagina?.tipoContenido).toBe('text/plain');
  });
});

describe('respuestas que no son 2xx', () => {
  it.each(['/404', '/500'])('%s da undefined', async (ruta) => {
    expect(await descargar(ruta)).toBeUndefined();
  });
});

describe('redirecciones', () => {
  const estados = ['301', '302', '303', '307', '308'];
  const casos = estados.flatMap((estado) =>
    (['relativa', 'absoluta'] as const).map((tipo): [string, string] => [estado, tipo]),
  );

  it.each(casos)('sigue una redirección %s %s', async (estado, tipo) => {
    const pagina = await descargar(`/redirige-${tipo}/${estado}`);
    expect(pagina?.tipoContenido).toBe('text/html; charset=utf-8');
    expect(Array.from(pagina?.bytes ?? [])).toEqual([1, 2, 3, 255]);
  });

  it('un bucle de redirecciones da undefined', async () => {
    expect(await descargar('/bucle')).toBeUndefined();
  });

  it('una cadena más larga que maximoRedirecciones da undefined', async () => {
    expect(await descargar('/cadena/3', { maximoRedirecciones: 2 })).toBeUndefined();
  });

  it('una cadena justo del máximo llega al final', async () => {
    const pagina = await descargar('/cadena/2', { maximoRedirecciones: 2 });
    expect(Array.from(pagina?.bytes ?? [])).toEqual([42]);
  });

  it('con maximoRedirecciones 0 no sigue ninguna', async () => {
    expect(await descargar('/redirige-relativa/302', { maximoRedirecciones: 0 })).toBeUndefined();
  });

  it('por defecto sigue hasta 5 redirecciones y no 6', async () => {
    expect(Array.from((await descargar('/cadena/5'))?.bytes ?? [])).toEqual([42]);
    expect(await descargar('/cadena/6')).toBeUndefined();
  });

  it('una redirección sin Location da undefined', async () => {
    expect(await descargar('/sin-location')).toBeUndefined();
  });

  it.each(['/a-file', '/a-ftp'])('una redirección a un esquema no permitido (%s) da undefined', async (ruta) => {
    expect(await descargar(ruta)).toBeUndefined();
  });
});

describe('URL de entrada', () => {
  it.each(['file:///etc/passwd', 'data:text/plain,hola', 'javascript:alert(1)', 'no es una url', ''])(
    'da undefined para «%s»',
    async (url) => {
      expect(await crearWebConFetch().descargar(url)).toBeUndefined();
    },
  );
});

describe('tamaño máximo', () => {
  const opciones = { maximoBytes: MAXIMO };

  it('un cuerpo mayor que el máximo, con Content-Length, da undefined', async () => {
    expect(await descargar('/grande-con-longitud', opciones)).toBeUndefined();
  });

  it('un cuerpo mayor que el máximo, sin Content-Length, da undefined', async () => {
    expect(await descargar('/grande-troceado', opciones)).toBeUndefined();
  });

  it('un cuerpo justo del máximo pasa, con Content-Length', async () => {
    expect((await descargar('/justo', opciones))?.bytes.length).toBe(MAXIMO);
  });

  it('un cuerpo justo del máximo pasa, sin Content-Length', async () => {
    expect((await descargar('/justo-troceado', opciones))?.bytes.length).toBe(MAXIMO);
  });
});

describe('plazo y red', () => {
  const PLAZO_MS = 200;

  it('un servidor que no responde dentro del plazo da undefined', async () => {
    expect(await descargar('/silencio', { plazoMs: PLAZO_MS })).toBeUndefined();
  });

  it('el plazo vale también para un cuerpo que se queda a medias', async () => {
    expect(await descargar('/a-medias', { plazoMs: PLAZO_MS })).toBeUndefined();
  });

  it('un puerto cerrado da undefined, sin rechazar', async () => {
    const efimero = createServer();
    await new Promise<void>((resolver) => {
      efimero.listen(0, '127.0.0.1', resolver);
    });
    const puerto = (efimero.address() as AddressInfo).port;
    await new Promise<void>((resolver) => {
      efimero.close(() => {
        resolver();
      });
    });
    expect(await crearWebConFetch().descargar(`http://127.0.0.1:${String(puerto)}/`)).toBeUndefined();
  });
});
