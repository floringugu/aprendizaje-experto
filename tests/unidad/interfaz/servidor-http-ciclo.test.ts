import { once } from 'node:events';
import { connect } from 'node:net';
import { describe, expect, it } from 'vitest';
import { pantallaConAccion, servidorPorTest } from './servidor-de-prueba.ts';
import type { AccionDePantalla } from '../../../src/interfaz/render/pantalla-web.ts';

// Arrancar y cerrar el servidor, y el borde del tamaño del cuerpo (PANT, «El servidor»).

const arrancar = servidorPorTest();

describe('arrancar y cerrar', () => {
  it('cerrar espera a que el puerto quede libre', async () => {
    const servidor = await arrancar();
    const { url } = servidor;
    expect((await fetch(`${url}/no-existe`)).status).toBe(404);
    await servidor.cerrar();
    await expect(fetch(`${url}/no-existe`)).rejects.toThrow();
  });

  it('cerrar corta una conexión que no ha terminado su petición, sin esperar a que se canse', async () => {
    const servidor = await arrancar();
    const { puerto } = servidor;
    const socket = connect(puerto, 'localhost');
    // Sin leer, el cliente no se enteraría de que el servidor cortó; y un corte con reset no es un fallo.
    socket.resume();
    socket.on('error', () => undefined);
    await once(socket, 'connect');
    socket.write(`POST / HTTP/1.1\r\nHost: localhost:${String(puerto)}\r\nContent-Length: 10\r\n\r\nabc`);
    await new Promise((resolver) => setTimeout(resolver, 50));
    const cerrada = once(socket, 'close');
    await servidor.cerrar();
    await cerrada;
    expect(socket.destroyed).toBe(true);
  });

  it('un puerto ocupado hace fallar el arranque con el error de Node', async () => {
    const { puerto } = await arrancar();
    await expect(arrancar({ puerto })).rejects.toThrow(/EADDRINUSE/);
  });
});

describe('el tamaño del cuerpo de un POST', () => {
  const MAXIMO = 65_536;

  async function enviarDe(bytes: number): Promise<{ estado: number; llamadas: number }> {
    let llamadas = 0;
    const accion: AccionDePantalla = () => {
      llamadas += 1;
      return '/';
    };
    const movil = await arrancar({ pantallas: [pantallaConAccion('/ajustes', accion)] });
    const token = movil.emparejarMovil();
    const respuesta = await fetch(`${movil.url}/ajustes`, {
      method: 'POST',
      redirect: 'manual',
      headers: { Origin: movil.url, Cookie: `dispositivo=${token}` },
      body: 'a'.repeat(bytes),
    });
    return { estado: respuesta.status, llamadas };
  }

  it('uno de justo 64 KiB todavía se lee', async () => {
    expect(await enviarDe(MAXIMO)).toEqual({ estado: 303, llamadas: 1 });
  });

  it('uno de un byte más ya no', async () => {
    expect(await enviarDe(MAXIMO + 1)).toEqual({ estado: 404, llamadas: 0 });
  });
});
