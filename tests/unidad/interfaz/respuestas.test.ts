import type { IncomingMessage, ServerResponse } from 'node:http';
import { describe, expect, it, vi } from 'vitest';
import {
  dispositivoDeLaPeticion,
  enviarEstatico,
  enviarFallo,
  ponerCabecerasDeSeguridad,
  redirigirParaSiempre,
} from '../../../src/interfaz/respuestas.ts';
import { pedirConHost, servidorPorTest } from './servidor-de-prueba.ts';

// Cómo contesta el servidor (PANT, «El servidor»): el tipo y el cuerpo exactos de cada respuesta fija.

const arrancar = servidorPorTest();

const TEXTO = 'text/plain; charset=utf-8';
const HTML = 'text/html; charset=utf-8';

async function contestar(url: string, init?: RequestInit): Promise<{ estado: number; tipo: string; cuerpo: string }> {
  const respuesta = await fetch(url, { redirect: 'manual', ...init });
  return {
    estado: respuesta.status,
    tipo: respuesta.headers.get('content-type') ?? '',
    cuerpo: await respuesta.text(),
  };
}

describe('las respuestas fijas', () => {
  it('404: «No hay nada aquí.»', async () => {
    const { url } = await arrancar();
    expect(await contestar(`${url}/no-existe`)).toEqual({ estado: 404, tipo: TEXTO, cuerpo: 'No hay nada aquí.' });
  });

  it('405: «Método no permitido.»', async () => {
    const { url } = await arrancar();
    expect(await contestar(`${url}/`, { method: 'PUT' })).toEqual({
      estado: 405,
      tipo: TEXTO,
      cuerpo: 'Método no permitido.',
    });
  });

  it('421: «Host no permitido.»', async () => {
    const { url, puerto } = await arrancar();
    const respuesta = await pedirConHost(`${url}/`, `mala.example:${String(puerto)}`);
    expect(respuesta.estado).toBe(421);
    expect(respuesta.cabeceras['content-type']).toBe(TEXTO);
    expect(respuesta.cuerpo).toBe('Host no permitido.');
  });

  it('403 sin emparejar: la frase de /emparejar en el PC', async () => {
    const { url } = await arrancar({ direccionRemota: () => '8.8.8.8' });
    expect(await contestar(`${url}/`)).toEqual({
      estado: 403,
      tipo: TEXTO,
      cuerpo: 'Este móvil no está emparejado: abre /emparejar en el PC y lee el QR.',
    });
  });

  it('403 con una clave que no vale', async () => {
    const { url } = await arrancar();
    expect(await contestar(`${url}/entrar?clave=otra`)).toEqual({
      estado: 403,
      tipo: TEXTO,
      cuerpo: 'Esta clave no vale: abre otro QR en el PC',
    });
  });

  it('303 al emparejar: sin cuerpo y como texto', async () => {
    const { url, aplicacion } = await arrancar();
    const clave = aplicacion.abrirEmparejamiento().texto.split('clave=')[1] ?? '';
    expect(await contestar(`${url}/entrar?clave=${clave}`)).toEqual({ estado: 303, tipo: TEXTO, cuerpo: '' });
  });
});

describe('las páginas y los estáticos', () => {
  it('una pantalla y la página del QR son HTML', async () => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    const pantalla = await contestar(`${movil.url}/`, { headers: { Cookie: `dispositivo=${token}` } });
    expect(pantalla.estado).toBe(200);
    expect(pantalla.tipo).toBe(HTML);
    expect((await contestar(`${movil.url}/emparejar`)).tipo).toBe(HTML);
  });

  it('un estático lleva el tipo de su extensión', async () => {
    const { url } = await arrancar();
    expect((await contestar(`${url}/fuentes/LICENSE.txt`)).tipo).toBe(TEXTO);
  });
});

describe('dispositivoDeLaPeticion', () => {
  function conCookie(cookie: string | undefined): IncomingMessage {
    return { headers: cookie === undefined ? {} : { cookie } } as IncomingMessage;
  }

  it.each([
    ['dispositivo=abc', 'abc'],
    ['a=1; dispositivo=abc; b=2', 'abc'],
    ['dispositivo=a=b=', 'a=b='],
    ['  dispositivo=abc', 'abc'],
    ['dispositivo=', ''],
  ])('de «%s» saca «%s»', (cookie, esperado) => {
    expect(dispositivoDeLaPeticion(conCookie(cookie))).toBe(esperado);
  });

  it.each([undefined, '', 'dispositivo', 'otro=abc', 'dispositivos=abc', 'a=dispositivo=abc'])(
    'de «%s» no saca nada',
    (cookie) => {
      expect(dispositivoDeLaPeticion(conCookie(cookie))).toBeUndefined();
    },
  );
});

describe('enviarFallo', () => {
  it('con la cabecera ya enviada corta la conexión en vez de escribir otra respuesta', () => {
    const destroy = vi.fn();
    const end = vi.fn();
    enviarFallo({ headersSent: true, destroy, end, setHeader: vi.fn() } as unknown as ServerResponse);
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(end).not.toHaveBeenCalled();
  });

  it('con la cabecera sin enviar contesta 500 y no corta nada', () => {
    const destroy = vi.fn();
    const end = vi.fn();
    const respuesta = { headersSent: false, destroy, end, setHeader: vi.fn(), statusCode: 0 };
    enviarFallo(respuesta as unknown as ServerResponse);
    expect(respuesta.statusCode).toBe(500);
    expect(end).toHaveBeenCalledWith('Ha fallado el servidor.');
    expect(destroy).not.toHaveBeenCalled();
  });
});

describe('enviarEstatico', () => {
  /** Una respuesta de mentira que guarda las cabeceras, el estado y el cuerpo, con las de seguridad ya puestas. */
  function respuestaDeMentira(): {
    respuesta: ServerResponse;
    cabeceras: Map<string, string>;
    final: ReturnType<typeof vi.fn>;
  } {
    const cabeceras = new Map<string, string>();
    const final = vi.fn();
    const respuesta = {
      statusCode: 0,
      setHeader: (nombre: string, valor: string) => cabeceras.set(nombre, valor),
      end: final,
    } as unknown as ServerResponse;
    ponerCabecerasDeSeguridad(respuesta);
    return { respuesta, cabeceras, final };
  }

  it('con versionado, el navegador lo guarda un año y no lo vuelve a pedir', () => {
    const { respuesta, cabeceras } = respuestaDeMentira();
    enviarEstatico(respuesta, { tipo: 'text/css; charset=utf-8', cuerpo: 'body{}', versionado: true });
    expect(cabeceras.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
  });

  it('sin versionado, sigue con no-store', () => {
    const { respuesta, cabeceras } = respuestaDeMentira();
    enviarEstatico(respuesta, { tipo: 'text/css; charset=utf-8', cuerpo: 'body{}', versionado: false });
    expect(cabeceras.get('Cache-Control')).toBe('no-store');
  });

  it.each([true, false])('con versionado %s, el tipo, el estado y el cuerpo son los de siempre', (versionado) => {
    const { respuesta, cabeceras, final } = respuestaDeMentira();
    const cuerpo = Buffer.from('wOF2');
    enviarEstatico(respuesta, { tipo: 'font/woff2', cuerpo, versionado });
    expect(cabeceras.get('Content-Type')).toBe('font/woff2');
    expect(respuesta.statusCode).toBe(200);
    expect(final).toHaveBeenCalledWith(cuerpo);
  });

  it.each([true, false])('con versionado %s, las demás cabeceras de seguridad se quedan', (versionado) => {
    const { respuesta, cabeceras } = respuestaDeMentira();
    enviarEstatico(respuesta, { tipo: 'text/css; charset=utf-8', cuerpo: '', versionado });
    expect(cabeceras.get('X-Content-Type-Options')).toBe('nosniff');
    expect(cabeceras.get('Referrer-Policy')).toBe('same-origin');
    expect(cabeceras.get('Content-Security-Policy')).toBe("default-src 'self'");
  });
});

describe('redirigirParaSiempre', () => {
  it('contesta 301 con la cabecera Location y sin cuerpo', () => {
    const cabeceras: Record<string, string> = {};
    const fin = vi.fn();
    const respuesta = {
      statusCode: 0,
      setHeader: (nombre: string, valor: string) => {
        cabeceras[nombre] = valor;
      },
      end: fin,
    } as unknown as ServerResponse;
    redirigirParaSiempre(respuesta, 'https://periciapp.ts.net/material?x=1');
    expect(respuesta.statusCode).toBe(301);
    expect(cabeceras['Location']).toBe('https://periciapp.ts.net/material?x=1');
    expect(fin).toHaveBeenCalledWith('');
  });
});
