import { describe, expect, it } from 'vitest';
import { aceptar, rechazar } from '../../../src/aplicacion/comun/resultado.ts';
import type { Pagina, PantallaWeb } from '../../../src/interfaz/render/pantalla-web.ts';
import { NOMBRE_PROPIO, pedirConHost, servidorPorTest } from './servidor-de-prueba.ts';

// El servidor real de `node:http` en un puerto libre, con `fetch` (PANT, «Cómo se prueban las pantallas», 2).

const arrancar = servidorPorTest();

describe('el filtro de direcciones (PANT-1.2)', () => {
  it('rechaza con 403 sin datos a una dirección pública, y a la privada no emparejada', async () => {
    const { url } = await arrancar({ direccionRemota: () => '8.8.8.8' });
    const respuesta = await fetch(`${url}/`);
    expect(respuesta.status).toBe(403);
    expect(await respuesta.text()).not.toContain('<html');
  });

  it('rechaza una IPv4 pública que llega como ::ffff:…', async () => {
    const { url } = await arrancar({ direccionRemota: () => '::ffff:8.8.8.8' });
    expect((await fetch(`${url}/entrar?clave=x`)).status).toBe(403);
  });

  it('deja pasar una IPv4 privada que llega como ::ffff:…', async () => {
    const { url } = await arrancar({ direccionRemota: () => '::ffff:192.168.1.50' });
    expect((await fetch(`${url}/cliente/hoja.ts`)).status).toBe(200);
  });

  it('también rechaza los ficheros estáticos', async () => {
    const { url } = await arrancar({ direccionRemota: () => '203.0.113.9' });
    expect((await fetch(`${url}/cliente/hoja.ts`)).status).toBe(403);
  });
});

describe('el Host permitido', () => {
  it('da 421 sin datos con un Host que no está en la lista (DNS rebinding)', async () => {
    const { url, puerto } = await arrancar();
    const respuesta = await pedirConHost(`${url}/emparejar`, `mala.example:${String(puerto)}`);
    expect(respuesta.estado).toBe(421);
    expect(respuesta.cuerpo).not.toContain('svg');
  });

  it('da 421 con un Host permitido pero con otro puerto, o sin puerto', async () => {
    const { url, puerto } = await arrancar();
    expect((await pedirConHost(`${url}/`, `localhost:${String(puerto + 1)}`)).estado).toBe(421);
    expect((await pedirConHost(`${url}/`, 'localhost')).estado).toBe(421);
  });

  it.each(['localhost', '127.0.0.1', '[::1]', NOMBRE_PROPIO])(
    'deja pasar %s con el puerto del servidor',
    async (host) => {
      const { url, puerto } = await arrancar();
      const respuesta = await pedirConHost(`${url}/cliente/hoja.ts`, `${host}:${String(puerto)}`);
      expect(respuesta.estado).toBe(200);
    },
  );

  it('da 421 también a los ficheros estáticos y a /entrar', async () => {
    const { url, puerto } = await arrancar();
    const malo = `mala.example:${String(puerto)}`;
    expect((await pedirConHost(`${url}/cliente/hoja.ts`, malo)).estado).toBe(421);
    expect((await pedirConHost(`${url}/entrar?clave=x`, malo)).estado).toBe(421);
  });
});

describe('GET /emparejar (PANT-1.1)', () => {
  it('desde el propio PC da la página con el QR y el enlace, y una clave nueva en cada carga', async () => {
    const { url } = await arrancar();
    const primera = await (await fetch(`${url}/emparejar`)).text();
    const segunda = await (await fetch(`${url}/emparejar`)).text();
    expect(primera).toContain('<svg data-texto="http://192.168.1.20:3000/entrar?clave=');
    expect(primera).toContain('Lee este código');
    expect(primera).not.toBe(segunda);
  });

  it('también por 127.0.0.1 (llega como ::ffff:127.0.0.1) y por [::1]', async () => {
    const { puerto } = await arrancar();
    expect((await fetch(`http://127.0.0.1:${String(puerto)}/emparejar`)).status).toBe(200);
    expect((await fetch(`http://[::1]:${String(puerto)}/emparejar`)).status).toBe(200);
  });

  it('da 403 sin QR desde otro dispositivo de la red local', async () => {
    const { url } = await arrancar({ direccionRemota: () => '192.168.1.50' });
    const respuesta = await fetch(`${url}/emparejar`);
    expect(respuesta.status).toBe(403);
    expect(await respuesta.text()).not.toContain('svg');
  });

  it('da 403 con el Host de la red local, aunque la petición venga del PC', async () => {
    const { url, puerto } = await arrancar();
    const respuesta = await pedirConHost(`${url}/emparejar`, `${NOMBRE_PROPIO}:${String(puerto)}`);
    expect(respuesta.estado).toBe(403);
    expect(respuesta.cuerpo).not.toContain('svg');
  });
});

describe('GET /entrar (PANT-1.3, PANT-1.4, PANT-1.5)', () => {
  async function claveViva(url: string): Promise<string> {
    const pagina = await (await fetch(`${url}/emparejar`)).text();
    return /clave=([\w-]+)/.exec(pagina)?.[1] ?? '';
  }

  it('con la clave viva responde 303 a / con la cookie del dispositivo, HttpOnly, SameSite=Lax y de un año', async () => {
    const { url } = await arrancar();
    const clave = await claveViva(url);
    const respuesta = await fetch(`${url}/entrar?clave=${clave}`, { redirect: 'manual' });
    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get('location')).toBe('/');
    const cookie = respuesta.headers.get('set-cookie') ?? '';
    expect(cookie).toMatch(/^dispositivo=[\w-]{43};/);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).not.toContain('SameSite=Strict');
    expect(cookie).toContain('Max-Age=31536000');
    expect(cookie).toContain('Path=/');
  });

  it('con esa cookie se ven las pantallas', async () => {
    const { url } = await arrancar();
    const entrada = await fetch(`${url}/entrar?clave=${await claveViva(url)}`, { redirect: 'manual' });
    const cookie = (entrada.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
    const respuesta = await fetch(`${url}/`, { headers: { Cookie: cookie } });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.text()).toContain('<h1>Hoy</h1>');
  });

  it('con una clave que no es la viva da 403 con el aviso y sin cookie', async () => {
    const { url } = await arrancar();
    await claveViva(url);
    const respuesta = await fetch(`${url}/entrar?clave=otra`, { redirect: 'manual' });
    expect(respuesta.status).toBe(403);
    expect(respuesta.headers.get('set-cookie')).toBeNull();
    expect(await respuesta.text()).toBe('Esta clave no vale: abre otro QR en el PC');
  });

  it('sin clave da 403', async () => {
    const { url } = await arrancar();
    expect((await fetch(`${url}/entrar`, { redirect: 'manual' })).status).toBe(403);
  });

  it('la clave se gasta: la segunda vez da 403', async () => {
    const { url } = await arrancar();
    const clave = await claveViva(url);
    expect((await fetch(`${url}/entrar?clave=${clave}`, { redirect: 'manual' })).status).toBe(303);
    expect((await fetch(`${url}/entrar?clave=${clave}`, { redirect: 'manual' })).status).toBe(403);
  });
});

describe('las páginas exigen dispositivo emparejado (PANT-1.2)', () => {
  it.each(['/', '/practica', '/ajustes'])('%s da 403 sin cookie y sin datos', async (ruta) => {
    const { url } = await arrancar();
    const respuesta = await fetch(`${url}${ruta}`);
    expect(respuesta.status).toBe(403);
    expect(await respuesta.text()).toBe('Este móvil no está emparejado: abre /emparejar en el PC y lee el QR.');
  });

  it('da el mismo 403 con una cookie que no es de un dispositivo emparejado', async () => {
    const { url } = await arrancar();
    const respuesta = await fetch(`${url}/`, { headers: { Cookie: 'dispositivo=inventado' } });
    expect(respuesta.status).toBe(403);
  });

  it.each([
    ['/', '<h1>Hoy</h1>'],
    ['/practica?dominio=ficticio', '<h1 class="titulo-barra">Diagnóstico</h1>'],
    ['/ajustes', '<h1>Ajustes</h1>'],
  ])('%s da su pantalla al dispositivo emparejado, con el tema de las preferencias', async (ruta, titulo) => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    movil.aplicacion.cambiarPreferencias({ tema: 'oscuro' });
    const html = await (await fetch(`${movil.url}${ruta}`, { headers: { Cookie: `dispositivo=${token}` } })).text();
    expect(html).toContain(titulo);
    expect(html).toContain('<html lang="es" data-tema="oscuro" data-vibracion="si">');
    expect(html).toContain('<link rel="stylesheet" href="/estilo/estilo.css">');
  });

  it.each([
    ['/', '<a class="pestana" href="/" aria-current="page">'],
    ['/ajustes', '<a class="pestana" href="/ajustes" aria-current="page">'],
  ])('%s lleva la barra de pestañas con la suya marcada', async (ruta, marcada) => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    const html = await (await fetch(`${movil.url}${ruta}`, { headers: { Cookie: `dispositivo=${token}` } })).text();
    expect(html).toContain('<nav class="pestanas" aria-label="Pantallas">');
    expect(html).toContain(marcada);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  });

  it('la Sesión de práctica no lleva barra de pestañas', async () => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    const ruta = `${movil.url}/practica?dominio=ficticio`;
    const html = await (await fetch(ruta, { headers: { Cookie: `dispositivo=${token}` } })).text();
    expect(html).not.toContain('<nav');
  });

  it('una cookie entre otras se encuentra', async () => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    const respuesta = await fetch(`${movil.url}/`, { headers: { Cookie: `a=1; dispositivo=${token}; b=2` } });
    expect(respuesta.status).toBe(200);
  });

  it('una ruta que no existe da 404', async () => {
    const { url } = await arrancar();
    expect((await fetch(`${url}/no-existe`)).status).toBe(404);
  });
});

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

  it('una ruta que no es de ninguna pantalla da 404, aunque el dispositivo esté emparejado', async () => {
    const movil = await arrancar({ pantallas: [hola] });
    const token = movil.emparejarMovil();
    expect((await fetch(`${movil.url}/otra`, { headers: { Cookie: `dispositivo=${token}` } })).status).toBe(404);
  });
});

describe('las cabeceras', () => {
  it.each([
    ['una página', '/'],
    ['el QR del PC', '/emparejar'],
    ['un 403', '/entrar?clave=x'],
    ['un estático', '/cliente/hoja.ts'],
    ['un 404', '/no-existe'],
  ])('%s lleva las de seguridad', async (_nombre, ruta) => {
    const { url } = await arrancar();
    const { headers } = await fetch(`${url}${ruta}`);
    expect(headers.get('cache-control')).toBe('no-store');
    expect(headers.get('x-content-type-options')).toBe('nosniff');
    expect(headers.get('referrer-policy')).toBe('same-origin');
    expect(headers.get('content-security-policy')).toBe("default-src 'self'");
  });

  it('el 421 y el 403 del filtro también', async () => {
    const { url, puerto } = await arrancar();
    const respuesta = await pedirConHost(`${url}/`, `mala.example:${String(puerto)}`);
    expect(respuesta.cabeceras['cache-control']).toBe('no-store');
    expect(respuesta.cabeceras['content-security-policy']).toBe("default-src 'self'");
    const filtrado = await arrancar({ direccionRemota: () => '8.8.8.8' });
    expect((await fetch(`${filtrado.url}/`)).headers.get('referrer-policy')).toBe('same-origin');
  });
});

describe('los ficheros estáticos, sin emparejar', () => {
  it('da la fuente Inter y su licencia', async () => {
    const { url } = await arrancar();
    const fuente = await fetch(`${url}/fuentes/InterVariable.woff2`);
    expect(fuente.status).toBe(200);
    expect(fuente.headers.get('content-type')).toBe('font/woff2');
    expect(new TextDecoder().decode((await fuente.arrayBuffer()).slice(0, 4))).toBe('wOF2');
    const licencia = await fetch(`${url}/fuentes/LICENSE.txt`);
    expect(licencia.status).toBe(200);
    const texto = await licencia.text();
    expect(texto).toContain('The Inter Project Authors');
    expect(texto).toContain('SIL OPEN FONT LICENSE');
  });

  it('da un módulo del cliente como JavaScript, sin los tipos', async () => {
    const { url } = await arrancar();
    const respuesta = await fetch(`${url}/cliente/hoja.ts`);
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toBe('text/javascript; charset=utf-8');
    const codigo = await respuesta.text();
    expect(codigo).toContain('export function empiezaElArrastre(desplazamientoPx');
    expect(codigo).not.toMatch(/\binterface\b|desplazamientoPx: number|\): boolean/);
  });

  it('no sirve lo que no es un módulo del cliente', async () => {
    const { url } = await arrancar();
    for (const ruta of ['/cliente/tsconfig.json', '/cliente/', '/cliente/no-existe.ts', '/cliente/a/b.ts']) {
      expect((await fetch(`${url}${ruta}`)).status).toBe(404);
    }
  });

  it('no deja salir de la carpeta pública', async () => {
    const { puerto } = await arrancar();
    for (const ruta of [
      '/..%2Fservidor.ts',
      '/fuentes/..%2F..%2Fservidor.ts',
      '/%2e%2e/%2e%2e/package.json',
      '/%00.css',
    ]) {
      const respuesta = await pedirConHost(`http://localhost:${String(puerto)}${ruta}`, `localhost:${String(puerto)}`);
      expect(respuesta.estado).toBe(404);
    }
  });

  it('no sirve una extensión que no está en la lista, ni una carpeta, ni un % mal escrito', async () => {
    const { url } = await arrancar();
    expect((await fetch(`${url}/fuentes`)).status).toBe(404);
    expect((await fetch(`${url}/fuentes/`)).status).toBe(404);
    expect((await fetch(`${url}/%E0%A4%A.css`)).status).toBe(404);
  });
});
