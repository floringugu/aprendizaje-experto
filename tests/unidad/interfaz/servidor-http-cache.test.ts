import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { huellaDeLosEstaticos } from '../../../src/interfaz/estaticos.ts';
import type { CarpetasEstaticas } from '../../../src/interfaz/estaticos.ts';
import { pantallaConAccion, servidorPorTest } from './servidor-de-prueba.ts';

// La caché de los estáticos del servidor real (PANT, «El servidor»): el CSS, el código y la fuente se dan bajo
// `/v/<huella>/…` con `immutable`; todo lo demás sigue con `no-store`.

const arrancar = servidorPorTest();

const INMUTABLE = 'public, max-age=31536000, immutable';
const RUTAS_VERSIONADAS = [
  ['el CSS', '/estilo/estilo.css'],
  ['un módulo del cliente', '/cliente/principal.ts'],
  ['la fuente', '/fuentes/InterVariable.woff2'],
  ['la hoja de diálogos', '/hoja-dialogo.css'],
] as const;

describe('los estáticos con versión (/v/<huella>/…)', () => {
  it.each(RUTAS_VERSIONADAS)('%s da 200 con la caché larga', async (_nombre, ruta) => {
    const { url, huella } = await arrancar();
    const respuesta = await fetch(`${url}/v/${huella}${ruta}`);
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('cache-control')).toBe(INMUTABLE);
  });

  it('da lo mismo que la ruta sin versión', async () => {
    const { url, huella } = await arrancar();
    const conVersion = await fetch(`${url}/v/${huella}/estilo/estilo.css`);
    const sinVersion = await fetch(`${url}/estilo/estilo.css`);
    expect(conVersion.headers.get('content-type')).toBe('text/css; charset=utf-8');
    expect(await conVersion.text()).toBe(await sinVersion.text());
  });

  it('con otra huella da 404 y no se guarda', async () => {
    const { url } = await arrancar();
    const respuesta = await fetch(`${url}/v/otra00000000/estilo/estilo.css`);
    expect(respuesta.status).toBe(404);
    expect(respuesta.headers.get('cache-control')).toBe('no-store');
  });

  it('se da sin emparejar, como los demás estáticos', async () => {
    const { url, huella } = await arrancar();
    expect((await fetch(`${url}/v/${huella}/cliente/principal.ts`)).status).toBe(200);
  });

  it('el filtro de direcciones también lo rechaza', async () => {
    const { url, huella } = await arrancar({ direccionRemota: () => '203.0.113.9' });
    const respuesta = await fetch(`${url}/v/${huella}/estilo/estilo.css`);
    expect(respuesta.status).toBe(403);
    expect(respuesta.headers.get('cache-control')).toBe('no-store');
  });
});

describe('lo que sigue con no-store', () => {
  it.each([
    ['el CSS sin versión', '/estilo/estilo.css'],
    ['un módulo sin versión', '/cliente/hoja.ts'],
    ['la fuente sin versión', '/fuentes/InterVariable.woff2'],
    ['las reglas de precarga', '/reglas/precarga.json'],
    ['la página de Hoy', '/'],
    ['el QR del PC', '/emparejar'],
    ['un 404', '/no-existe'],
  ])('%s', async (_nombre, ruta) => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    const respuesta = await fetch(`${movil.url}${ruta}`, { headers: { Cookie: `dispositivo=${token}` } });
    expect(respuesta.headers.get('cache-control')).toBe('no-store');
  });

  it('las rutas sin versión siguen dando 200', async () => {
    const { url } = await arrancar();
    for (const [, ruta] of RUTAS_VERSIONADAS) {
      expect((await fetch(`${url}${ruta}`)).status).toBe(200);
    }
  });

  it('el 403 de una página sin emparejar', async () => {
    const { url } = await arrancar();
    const respuesta = await fetch(`${url}/`);
    expect(respuesta.status).toBe(403);
    expect(respuesta.headers.get('cache-control')).toBe('no-store');
  });

  it('/tema.css, el tema personal', async () => {
    const movil = await arrancar();
    const token = movil.emparejarMovil();
    const respuesta = await fetch(`${movil.url}/tema.css`, { headers: { Cookie: `dispositivo=${token}` } });
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('cache-control')).toBe('no-store');
  });

  it('una acción (POST)', async () => {
    const movil = await arrancar({ pantallas: [pantallaConAccion('/ajustes', () => '/')] });
    const token = movil.emparejarMovil();
    const respuesta = await fetch(`${movil.url}/ajustes`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Origin: movil.url,
        Cookie: `dispositivo=${token}`,
      },
      body: 'a=1',
    });
    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get('cache-control')).toBe('no-store');
  });
});

describe('la huella de las páginas', () => {
  let base = '';
  let carpetas: CarpetasEstaticas = { publica: '', cliente: '' };

  beforeAll(async () => {
    base = await mkdtemp(path.join(tmpdir(), 'cache-'));
    carpetas = { publica: path.join(base, 'publica'), cliente: path.join(base, 'cliente') };
    await mkdir(carpetas.publica);
    await mkdir(carpetas.cliente);
    await writeFile(path.join(carpetas.publica, 'a.css'), 'a{}');
    await writeFile(path.join(carpetas.cliente, 'b.ts'), 'export {};');
  });

  afterAll(async () => {
    await rm(base, { recursive: true, force: true });
  });

  it('la del servidor es la de huellaDeLosEstaticos sobre sus carpetas', async () => {
    const servidor = await arrancar({ carpetas });
    expect(servidor.huella).toBe(await huellaDeLosEstaticos(carpetas));
    expect(servidor.huella).not.toBe((await arrancar()).huella);
  });

  it('es la que aparece en los enlaces de la página del QR y en la de las pantallas', async () => {
    const servidor = await arrancar({ carpetas });
    const token = servidor.emparejarMovil();
    const qr = await (await fetch(`${servidor.url}/emparejar`)).text();
    const hoy = await (await fetch(`${servidor.url}/`, { headers: { Cookie: `dispositivo=${token}` } })).text();
    for (const html of [qr, hoy]) {
      expect(html).toContain(`href="/v/${servidor.huella}/estilo/estilo.css"`);
      expect(html).toContain(`href="/v/${servidor.huella}/hoja-dialogo.css"`);
      expect(html).toContain(`src="/v/${servidor.huella}/cliente/principal.ts"`);
    }
  });
});
