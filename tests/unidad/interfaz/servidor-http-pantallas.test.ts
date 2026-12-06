import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../src/aplicacion/comun/resultado.ts';
import type { Pagina, PantallaWeb } from '../../../src/interfaz/render/pantalla-web.ts';
import { servidorPorTest } from './servidor-de-prueba.ts';

// Las pantallas del registro en el servidor real (PANT, «Cómo se prueban las pantallas», 2): la puerta del dispositivo
// y qué hace con su página, también cuando la pantalla espera a la aplicación y da una promesa.

const arrancar = servidorPorTest();

describe('las pantallas del registro', () => {
  const llamadas: string[] = [];
  const hola: PantallaWeb = {
    ruta: '/hola',
    pagina: ({ dispositivo, parametros }) => {
      llamadas.push(dispositivo);
      const pagina: Pagina = { titulo: 'Hola <b>', cuerpo: `<main>${parametros.get('nombre') ?? 'nadie'}</main>` };
      return aceptar(pagina);
    },
  };
  const cerrada: PantallaWeb = { ruta: '/cerrada', pagina: () => rechazar('No hay nada que enseñar') };
  const esperada: PantallaWeb = {
    ruta: '/esperada',
    pagina: async () => {
      await new Promise((resolver) => setTimeout(resolver, 5));
      return aceptar<Pagina>({ titulo: 'Esperada', cuerpo: '<main>tras esperar</main>' });
    },
  };
  const esperadaYCerrada: PantallaWeb = {
    ruta: '/esperada-cerrada',
    pagina: async () => await Promise.resolve(rechazar('No hay nada que enseñar')),
  };

  it('un GET a su ruta da su página dentro del documento, con la consulta y el dispositivo de la petición', async () => {
    llamadas.length = 0;
    const movil = await arrancar({ pantallas: [hola] });
    const token = movil.emparejarMovil();
    const respuesta = await fetch(`${movil.url}/hola?nombre=Ana`, { headers: { Cookie: `dispositivo=${token}` } });
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toBe('text/html; charset=utf-8');
    const html = await respuesta.text();
    expect(html).toContain('<title>Hola &lt;b&gt;</title>');
    expect(html).toContain('<body><main>Ana</main></body>');
    expect(llamadas).toEqual([token]);
  });

  it('sin dispositivo emparejado da el 403 de siempre y no pide la página', async () => {
    llamadas.length = 0;
    const { url } = await arrancar({ pantallas: [hola] });
    const respuesta = await fetch(`${url}/hola`);
    expect(respuesta.status).toBe(403);
    expect(await respuesta.text()).toBe('Este móvil no está emparejado: abre /emparejar en el PC y lee el QR.');
    expect(llamadas).toEqual([]);
  });

  it('si la página rechaza, da 404 sin datos', async () => {
    const movil = await arrancar({ pantallas: [cerrada] });
    const token = movil.emparejarMovil();
    const respuesta = await fetch(`${movil.url}/cerrada`, { headers: { Cookie: `dispositivo=${token}` } });
    expect(respuesta.status).toBe(404);
    expect(await respuesta.text()).toBe('No hay nada aquí.');
  });

  it('si la página es una promesa, espera a que se resuelva antes de contestar', async () => {
    const movil = await arrancar({ pantallas: [esperada] });
    const token = movil.emparejarMovil();
    const respuesta = await fetch(`${movil.url}/esperada`, { headers: { Cookie: `dispositivo=${token}` } });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.text()).toContain('<body><main>tras esperar</main></body>');
  });

  it('si la promesa de la página rechaza, da el mismo 404 sin datos', async () => {
    const movil = await arrancar({ pantallas: [esperadaYCerrada] });
    const token = movil.emparejarMovil();
    const respuesta = await fetch(`${movil.url}/esperada-cerrada`, { headers: { Cookie: `dispositivo=${token}` } });
    expect(respuesta.status).toBe(404);
    expect(await respuesta.text()).toBe('No hay nada aquí.');
  });

  it('una ruta que no es de ninguna pantalla da 404, aunque el dispositivo esté emparejado', async () => {
    const movil = await arrancar({ pantallas: [hola] });
    const token = movil.emparejarMovil();
    expect((await fetch(`${movil.url}/otra`, { headers: { Cookie: `dispositivo=${token}` } })).status).toBe(404);
  });
});
