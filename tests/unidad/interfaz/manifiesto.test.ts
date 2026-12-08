import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { aceptar } from '../../../src/aplicacion/comun/resultado.ts';
import type { Pagina, PantallaWeb } from '../../../src/interfaz/render/pantalla-web.ts';
import { manifiesto } from '../../../src/interfaz/paginas.ts';
import { pedirConHost, servidorPorTest } from './servidor-de-prueba.ts';

// El manifiesto de la app instalable (pant-pantalla-completa, «Periciapp se instala en el móvil»): sus campos, que se sirve
// sin emparejar, que sus iconos existen y miden lo que dicen, y que cada página lo enlaza.

const arrancar = servidorPorTest();

const HUELLA = 'abc123def456';
const ENLACE = '<link rel="manifest" href="/manifest.webmanifest">';
const TIPO_DEL_MANIFIESTO = 'application/manifest+json';

/** Los PNG llevan el ancho y el alto como enteros de 32 bits en la cabecera IHDR: bytes 16–19 y 20–23. */
const DESPLAZAMIENTO_DEL_ANCHO = Number('16');
const DESPLAZAMIENTO_DEL_ALTO = Number('20');

interface IconoDelManifiesto {
  readonly src: string;
  readonly sizes: string;
  readonly type: string;
  readonly purpose: string;
}

interface ManifiestoLeido {
  readonly icons: readonly IconoDelManifiesto[];
  readonly [campo: string]: unknown;
}

function leerManifiesto(json: string): ManifiestoLeido {
  return JSON.parse(json) as ManifiestoLeido;
}

describe('manifiesto: los campos', () => {
  const datos = leerManifiesto(manifiesto(HUELLA));

  it('lleva el nombre comercial, la raíz como id, inicio y alcance, y la pantalla completa', () => {
    expect(datos).toMatchObject({
      name: 'Periciapp',
      short_name: 'Periciapp',
      lang: 'es',
      id: '/',
      start_url: '/',
      scope: '/',
      display: 'fullscreen',
    });
  });

  it('lleva los colores del tema por defecto: el papel de Base claro y su acento', () => {
    expect(datos).toMatchObject({ background_color: '#f6f1e7', theme_color: '#014ec4' });
  });

  it('lleva cuatro iconos: 192 y 512 px, cada uno any y maskable, con la ruta versionada', () => {
    expect(datos.icons).toEqual([
      { src: `/v/${HUELLA}/app/icono-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `/v/${HUELLA}/app/icono-192.png`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: `/v/${HUELLA}/app/icono-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/v/${HUELLA}/app/icono-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ]);
  });
});

describe('GET /manifest.webmanifest', () => {
  it('sin cookie da 200 con application/manifest+json, no-store y el manifiesto de la huella real', async () => {
    const servidor = await arrancar();
    const respuesta = await fetch(`${servidor.url}/manifest.webmanifest`);
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toBe(TIPO_DEL_MANIFIESTO);
    expect(respuesta.headers.get('cache-control')).toBe('no-store');
    expect(await respuesta.text()).toBe(manifiesto(servidor.huella));
  });

  it('pide el Host como cualquier otra ruta: con uno ajeno, 421', async () => {
    const servidor = await arrancar();
    const respuesta = await pedirConHost(`${servidor.url}/manifest.webmanifest`, 'mala.example');
    expect(respuesta.estado).toBe(421);
  });
});

describe('los iconos del manifiesto', () => {
  it('cada ruta responde 200 con image/png, versionada, y los PNG miden 192x192 y 512x512', async () => {
    const servidor = await arrancar();
    const datos = leerManifiesto(await (await fetch(`${servidor.url}/manifest.webmanifest`)).text());
    for (const icono of datos.icons) {
      const respuesta = await fetch(`${servidor.url}${icono.src}`);
      expect(respuesta.status).toBe(200);
      expect(respuesta.headers.get('content-type')).toBe('image/png');
      const bytes = Buffer.from(await respuesta.arrayBuffer());
      const lado = icono.sizes.split('x')[0];
      expect(bytes.readUInt32BE(DESPLAZAMIENTO_DEL_ANCHO)).toBe(Number(lado));
      expect(bytes.readUInt32BE(DESPLAZAMIENTO_DEL_ALTO)).toBe(Number(lado));
    }
  });

  it('las rutas sin versión también salen, por si el navegador pide el icono suelto', async () => {
    const servidor = await arrancar();
    for (const ruta of ['/app/icono-192.png', '/app/icono-512.png']) {
      const respuesta = await fetch(`${servidor.url}${ruta}`);
      expect(respuesta.status).toBe(200);
      expect(respuesta.headers.get('content-type')).toBe('image/png');
    }
  });

  it('el icono en SVG, el original de los PNG, existe', async () => {
    const servidor = await arrancar();
    const respuesta = await fetch(`${servidor.url}/app/icono.svg`);
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toBe('image/svg+xml');
    expect(await respuesta.text()).toContain('<svg');
  });
});

describe('cada página enlaza el manifiesto', () => {
  const hola: PantallaWeb = {
    ruta: '/hola',
    pagina: () => aceptar<Pagina>({ titulo: 'Hola', cuerpo: '<main>hola</main>' }),
  };

  it('una pantalla, con el dispositivo emparejado', async () => {
    const servidor = await arrancar({ pantallas: [hola] });
    const token = servidor.emparejarMovil();
    const respuesta = await fetch(`${servidor.url}/hola`, { headers: { Cookie: `dispositivo=${token}` } });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.text()).toContain(ENLACE);
  });

  it('la de emparejar, la del PC', async () => {
    const servidor = await arrancar();
    const respuesta = await fetch(`${servidor.url}/emparejar`);
    expect(respuesta.status).toBe(200);
    expect(await respuesta.text()).toContain(ENLACE);
  });

  it('la del 403 de un móvil sin emparejar', async () => {
    const servidor = await arrancar({ pantallas: [hola] });
    const respuesta = await fetch(`${servidor.url}/hola`);
    expect(respuesta.status).toBe(403);
    expect(await respuesta.text()).toContain(ENLACE);
  });
});

describe('los colores del manifiesto y del icono son los de Base', () => {
  const PUBLICO = path.resolve(import.meta.dirname, '..', '..', '..', 'src', 'interfaz', 'publico');

  // Los tres sitios repiten el literal (el manifiesto en `paginas.ts`, el icono en su SVG, el tema en `tokens.css`):
  // si Base cambia de papel o de acento, esta prueba obliga a cambiar los otros.
  it('el fondo es el papel de Base en claro y el acento es el foco de Base en claro', async () => {
    const tokens = await readFile(path.join(PUBLICO, 'estilo', 'tokens.css'), 'utf8');
    const icono = await readFile(path.join(PUBLICO, 'app', 'icono.svg'), 'utf8');
    const datos = JSON.parse(manifiesto(HUELLA)) as { background_color: string; theme_color: string };
    expect(tokens).toContain(`--papel: light-dark(${datos.background_color},`);
    expect(tokens).toContain(`--foco: light-dark(${datos.theme_color},`);
    expect(icono).toContain(`fill="${datos.theme_color}"`);
  });
});
