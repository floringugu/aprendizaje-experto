import { afterEach, describe, expect, it } from 'vitest';
import { arrancarServidor } from './servidor-de-prueba.ts';
import type { ServidorDePrueba } from './servidor-de-prueba.ts';

// Los `POST` del servidor real: el `Origin`, el dispositivo y los fallos (PANT, «Cómo se prueban las pantallas», 2).

let servidor: ServidorDePrueba | undefined;

afterEach(async () => {
  await servidor?.cerrar();
  servidor = undefined;
});

async function arrancar(...argumentos: Parameters<typeof arrancarServidor>): Promise<ServidorDePrueba> {
  servidor = await arrancarServidor(...argumentos);
  return servidor;
}

describe('POST (el Origen y el dispositivo)', () => {
  const acciones = new Map([
    ['/ajustes', (formulario: URLSearchParams) => `/hecho?tema=${formulario.get('tema') ?? ''}`],
  ]);

  async function publicar(movil: ServidorDePrueba, cabeceras: Record<string, string>, cuerpo = 'tema=oscuro') {
    return fetch(`${movil.url}/ajustes`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...cabeceras },
      body: cuerpo,
    });
  }

  it('con el Origin del propio servidor y un dispositivo emparejado ejecuta la acción y redirige con 303', async () => {
    const movil = await arrancar({ acciones });
    const token = movil.emparejarMovil();
    const respuesta = await publicar(movil, { Origin: movil.url, Cookie: `dispositivo=${token}` });
    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get('location')).toBe('/hecho?tema=oscuro');
  });

  it('sin Origin da 403 y no ejecuta la acción', async () => {
    const llamadas: string[] = [];
    const movil = await arrancar({
      acciones: new Map([['/ajustes', () => (llamadas.push('x'), '/')]]),
    });
    const token = movil.emparejarMovil();
    expect((await publicar(movil, { Cookie: `dispositivo=${token}` })).status).toBe(403);
    expect(llamadas).toEqual([]);
  });

  it.each(['http://mala.example', 'http://localhost:1', 'null', 'no es una url', 'http://localhost'])(
    'con el Origin %s da 403',
    async (origen) => {
      const llamadas: string[] = [];
      const movil = await arrancar({ acciones: new Map([['/ajustes', () => (llamadas.push('x'), '/')]]) });
      const token = movil.emparejarMovil();
      expect((await publicar(movil, { Origin: origen, Cookie: `dispositivo=${token}` })).status).toBe(403);
      expect(llamadas).toEqual([]);
    },
  );

  it('con buen Origin pero sin dispositivo emparejado da 403', async () => {
    const movil = await arrancar({ acciones });
    expect((await publicar(movil, { Origin: movil.url })).status).toBe(403);
    expect((await publicar(movil, { Origin: movil.url, Cookie: 'dispositivo=inventado' })).status).toBe(403);
  });

  it('una acción que no existe da 404', async () => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    expect((await publicar(movil, { Origin: movil.url, Cookie: `dispositivo=${token}` })).status).toBe(404);
  });

  it('un cuerpo de más de 64 KiB da 404 sin ejecutar la acción', async () => {
    const llamadas: string[] = [];
    const movil = await arrancar({ acciones: new Map([['/ajustes', () => (llamadas.push('x'), '/')]]) });
    const token = movil.emparejarMovil();
    const grande = `tema=${'a'.repeat(70_000)}`;
    expect((await publicar(movil, { Origin: movil.url, Cookie: `dispositivo=${token}` }, grande)).status).toBe(404);
    expect(llamadas).toEqual([]);
  });
});

describe('los otros métodos y los fallos', () => {
  it.each(['PUT', 'DELETE', 'PATCH'])('%s da 405', async (metodo) => {
    const { url } = await arrancar();
    expect((await fetch(`${url}/`, { method: metodo })).status).toBe(405);
  });

  it('un fallo de la acción da 500 sin detalle y el servidor sigue', async () => {
    const movil = await arrancar({
      acciones: new Map([
        [
          '/ajustes',
          () => {
            throw new Error('secreto interno');
          },
        ],
      ]),
    });
    const token = movil.emparejarMovil();
    const respuesta = await fetch(`${movil.url}/ajustes`, {
      method: 'POST',
      headers: { Origin: movil.url, Cookie: `dispositivo=${token}` },
      body: 'a=b',
    });
    expect(respuesta.status).toBe(500);
    expect(await respuesta.text()).not.toContain('secreto');
    expect((await fetch(`${movil.url}/no-existe`)).status).toBe(404);
  });
});
