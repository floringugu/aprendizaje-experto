import { describe, expect, it } from 'vitest';
import { TEXTO_DEL_AVISO } from '../../../src/aplicacion/pant/aviso.ts';
import { aceptar, rechazar } from '../../../src/aplicacion/comun/resultado.ts';
import type { Pagina, PantallaWeb } from '../../../src/interfaz/render/pantalla-web.ts';
import { borradorDeFabrica } from '../../../src/dominio/pant/temas-de-fabrica.ts';
import { hojaDelTema } from '../../../src/interfaz/render/hoja-de-tema.ts';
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
    expect(html).toContain('<title>Hola &lt;b&gt; · Periciapp</title>');
    expect(html).toContain('<body><main>Ana</main></body>');
    expect(llamadas).toEqual([token]);
  });

  it('sin dispositivo emparejado da el 403 de siempre y no pide la página', async () => {
    llamadas.length = 0;
    const { url } = await arrancar({ pantallas: [hola] });
    const respuesta = await fetch(`${url}/hola`);
    expect(respuesta.status).toBe(403);
    expect(await respuesta.text()).toContain('<title>Este dispositivo no está emparejado · Periciapp</title>');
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

describe('el tema elegido en las páginas y en /tema.css (@PANT-4.3, @PANT-4.5)', () => {
  /** El borrador de un tema personal que se lee bien: Mar con otro acento. */
  const BORRADOR = { ...borradorDeFabrica('Mar'), acento: '#1d6a4f' };

  it('una página lleva data-paleta="mar" tras elegir Mar, y no enlaza /tema.css', async () => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    movil.aplicacion.elegirTema({ nombre: 'Mar' });
    const html = await (await fetch(`${movil.url}/ajustes`, { headers: { Cookie: `dispositivo=${token}` } })).text();
    expect(html).toContain('data-paleta="mar"');
    expect(html).not.toContain('/tema.css');
  });

  it('con Base, que es el de una instalación nueva, la página no lleva data-paleta', async () => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    const html = await (await fetch(`${movil.url}/ajustes`, { headers: { Cookie: `dispositivo=${token}` } })).text();
    expect(html).not.toContain('data-paleta');
  });

  it('con un tema personal, la página enlaza /tema.css y GET /tema.css da su hoja como text/css', async () => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    movil.aplicacion.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    movil.aplicacion.elegirTema({ nombre: 'Bosque' });
    const cabeceras = { headers: { Cookie: `dispositivo=${token}` } };
    const html = await (await fetch(`${movil.url}/ajustes`, cabeceras)).text();
    expect(html).toContain('data-paleta="mar"');
    // `/tema.css` es del usuario y no lleva versión; el CSS de detrás, sí.
    expect(html).toContain(
      `<link rel="stylesheet" href="/v/${movil.huella}/estilo/estilo.css"><link rel="stylesheet" href="/tema.css">`,
    );
    const hoja = await fetch(`${movil.url}/tema.css`, cabeceras);
    expect(hoja.status).toBe(200);
    expect(hoja.headers.get('content-type')).toBe('text/css; charset=utf-8');
    expect(await hoja.text()).toBe(hojaDelTema(movil.aplicacion.consultarTemaElegido()));
  });

  it('con un tema de fábrica, GET /tema.css da una hoja vacía', async () => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    movil.aplicacion.elegirTema({ nombre: 'Prado' });
    const hoja = await fetch(`${movil.url}/tema.css`, { headers: { Cookie: `dispositivo=${token}` } });
    expect(hoja.status).toBe(200);
    expect(await hoja.text()).toBe('');
  });

  it('sin dispositivo emparejado, GET /tema.css da el 403 de siempre', async () => {
    const movil = await arrancar();
    movil.aplicacion.guardarTemaPersonal({ nombre: 'Bosque', borrador: BORRADOR });
    movil.aplicacion.elegirTema({ nombre: 'Bosque' });
    const hoja = await fetch(`${movil.url}/tema.css`);
    expect(hoja.status).toBe(403);
    expect(await hoja.text()).not.toContain('light-dark');
  });
});

describe('el aviso de que la aplicación no da títulos, por HTTP (@PANT-9.1, @PANT-9.3, @PANT-9.5)', () => {
  it('la primera petición a / lleva el texto, la segunda no, y /ajustes lo lleva siempre', async () => {
    const movil = await arrancar();
    const cabeceras = { headers: { Cookie: `dispositivo=${movil.emparejarMovil()}` } };
    const pedir = async (ruta: string): Promise<string> => await (await fetch(`${movil.url}${ruta}`, cabeceras)).text();
    expect(await pedir('/')).toContain(TEXTO_DEL_AVISO);
    expect(await pedir('/')).not.toContain(TEXTO_DEL_AVISO);
    expect(await pedir('/ajustes')).toContain(TEXTO_DEL_AVISO);
    expect(await pedir('/ajustes')).toContain(TEXTO_DEL_AVISO);
  });
});
