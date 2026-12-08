import { mkdir, mkdtemp, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buscarEstatico, huellaDeLosEstaticos, servirEstatico } from '../../../src/interfaz/estaticos.ts';
import type { CarpetasEstaticas } from '../../../src/interfaz/estaticos.ts';

// Los ficheros que se dan sin emparejar (PANT, «El servidor»), probados sobre carpetas de mentira para poder
// poner al lado lo que no debe salir: un secreto fuera de la carpeta, un directorio con nombre de fichero…

let base = '';
let carpetas: CarpetasEstaticas = { publica: '', cliente: '' };

async function escribir(ruta: string, contenido: string | Buffer): Promise<void> {
  await mkdir(path.dirname(ruta), { recursive: true });
  await writeFile(ruta, contenido);
}

beforeAll(async () => {
  base = await mkdtemp(path.join(tmpdir(), 'estaticos-'));
  carpetas = { publica: path.join(base, 'publica'), cliente: path.join(base, 'cliente') };
  const { publica, cliente } = carpetas;
  await escribir(path.join(publica, 'estilo.css'), 'body{}');
  await escribir(path.join(publica, 'Mayusculas.CSS'), 'p{}');
  await escribir(path.join(publica, 'fuentes', 'letra.woff2'), Buffer.from([0x77, 0x4f, 0x46, 0x32]));
  await escribir(path.join(publica, 'fuentes', 'LICENSE.txt'), 'licencia');
  await escribir(path.join(publica, 'dibujo.svg'), '<svg/>');
  await escribir(path.join(publica, 'app', 'icono.png'), 'PNG');
  await escribir(path.join(publica, 'reglas', 'precarga.json'), '{"prerender":[]}');
  await escribir(path.join(publica, 'codigo.js'), 'export {};');
  await escribir(path.join(publica, 'nota.md'), 'no se sirve');
  await mkdir(path.join(publica, 'carpeta.css'));
  await symlink('bucle.css', path.join(publica, 'bucle.css'));
  await escribir(path.join(base, 'secreto.css'), 'secreto');
  await escribir(path.join(cliente, 'hoja.ts'), 'export const uno: number = 1;\n');
  await escribir(path.join(cliente, 'mi-modulo_2.ts'), 'export const dos = 2;\n');
  await escribir(path.join(cliente, 'datos.ts.bak'), 'copia');
  await escribir(path.join(cliente, 'sub', 'otra.ts'), 'export const tres = 3;\n');
  await mkdir(path.join(cliente, 'carpeta.ts'));
});

afterAll(async () => {
  await rm(base, { recursive: true, force: true });
});

describe('buscarEstatico: lo que se sirve y con qué tipo', () => {
  it.each([
    ['/estilo.css', 'text/css; charset=utf-8', 'body{}'],
    ['/fuentes/LICENSE.txt', 'text/plain; charset=utf-8', 'licencia'],
    ['/dibujo.svg', 'image/svg+xml', '<svg/>'],
    ['/app/icono.png', 'image/png', 'PNG'],
    // Con otro tipo, Chrome ignora la regla de precarga sin avisar (decisión 4 de `pant-pantallas`).
    ['/reglas/precarga.json', 'application/speculationrules+json', '{"prerender":[]}'],
    ['/codigo.js', 'text/javascript; charset=utf-8', 'export {};'],
    ['/Mayusculas.CSS', 'text/css; charset=utf-8', 'p{}'],
    ['/fuentes/%6Cetra.woff2', 'font/woff2', 'wOF2'],
  ])('%s se sirve como %s', async (ruta, tipo, texto) => {
    const estatico = await buscarEstatico(carpetas, ruta);
    expect(estatico?.tipo).toBe(tipo);
    expect(Buffer.isBuffer(estatico?.cuerpo)).toBe(true);
    expect(estatico?.cuerpo.toString()).toBe(texto);
  });

  it('un módulo del cliente sale como JavaScript, en texto y sin los tipos', async () => {
    const estatico = await buscarEstatico(carpetas, '/cliente/hoja.ts');
    expect(estatico?.tipo).toBe('text/javascript; charset=utf-8');
    expect(typeof estatico?.cuerpo).toBe('string');
    expect(estatico?.cuerpo).toContain('export const uno');
    expect(estatico?.cuerpo).toContain('= 1;');
    expect(estatico?.cuerpo).not.toContain('number');
  });

  it('un módulo del cliente con guion y guion bajo en el nombre también', async () => {
    const estatico = await buscarEstatico(carpetas, '/cliente/mi-modulo_2.ts');
    expect(estatico?.cuerpo).toContain('export const dos = 2;');
  });

  it('el nombre del módulo se decodifica antes de mirarlo', async () => {
    const estatico = await buscarEstatico(carpetas, '/cliente/%68oja.ts');
    expect(estatico?.cuerpo).toContain('export const uno');
  });
});

describe('buscarEstatico: lo que no se sirve', () => {
  it.each([
    ['una extensión que no está en la lista', '/nota.md'],
    ['una ruta sin extensión', '/fuentes'],
    ['un fichero que no existe', '/no-existe.css'],
    ['un directorio con nombre de fichero', '/carpeta.css'],
    ['un fichero dentro de un fichero (ENOTDIR)', '/estilo.css/otro.css'],
    ['un fichero fuera de la carpeta, subiendo con ..', '/..%2Fsecreto.css'],
    ['un fichero fuera de la carpeta, subiendo desde una subcarpeta', '/fuentes/..%2F..%2Fsecreto.css'],
    ['un % mal escapado', '/%E0%A4%A.css'],
    ['un byte nulo', '/estilo.css%00.css'],
    ['un módulo con carpetas', '/cliente/sub/otra.ts'],
    ['un módulo con .. en el nombre', '/cliente/..%2Fcliente%2Fhoja.ts'],
    ['un módulo con algo detrás de .ts', '/cliente/datos.ts.bak'],
    ['un módulo que no existe', '/cliente/no-existe.ts'],
    ['un directorio con nombre de módulo', '/cliente/carpeta.ts'],
    ['un fichero que no es .ts', '/cliente/hoja.js'],
    ['la carpeta del cliente', '/cliente/'],
    ['un módulo sin nombre', '/cliente/.ts'],
  ])('da undefined con %s', async (_caso, ruta) => {
    await expect(buscarEstatico(carpetas, ruta)).resolves.toBeUndefined();
  });

  it('no esconde un fallo que no es «no existe»: un nombre demasiado largo se propaga', async () => {
    await expect(buscarEstatico(carpetas, `/${'a'.repeat(300)}.css`)).rejects.toThrow(/ENAMETOOLONG/);
  });

  it('no esconde un fallo que no es «no existe»: un enlace que da vueltas sobre sí mismo se propaga', async () => {
    await expect(buscarEstatico(carpetas, '/bucle.css')).rejects.toThrow(/ELOOP/);
  });
});

/** Dos carpetas nuevas, con el mismo contenido que las de arriba si no se dice otra cosa, para cambiarles algo. */
async function carpetasNuevas(nombre: string): Promise<CarpetasEstaticas> {
  const raiz = path.join(base, nombre);
  const nuevas = { publica: path.join(raiz, 'publica'), cliente: path.join(raiz, 'cliente') };
  await escribir(path.join(nuevas.publica, 'estilo.css'), 'body{}');
  await escribir(path.join(nuevas.publica, 'fuentes', 'letra.woff2'), Buffer.from([0x77, 0x4f, 0x46, 0x32]));
  await escribir(path.join(nuevas.cliente, 'hoja.ts'), 'export const uno: number = 1;\n');
  await escribir(path.join(nuevas.cliente, 'sub', 'otra.ts'), 'export const tres = 3;\n');
  return nuevas;
}

describe('huellaDeLosEstaticos', () => {
  it('son 12 caracteres hexadecimales', async () => {
    expect(await huellaDeLosEstaticos(carpetas)).toMatch(/^[0-9a-f]{12}$/);
  });

  it('es la misma si se calcula dos veces', async () => {
    expect(await huellaDeLosEstaticos(carpetas)).toBe(await huellaDeLosEstaticos(carpetas));
  });

  it('es la misma en otras carpetas con los mismos nombres y contenidos', async () => {
    const una = await carpetasNuevas('igual-1');
    const otra = await carpetasNuevas('igual-2');
    expect(await huellaDeLosEstaticos(una)).toBe(await huellaDeLosEstaticos(otra));
  });

  it('no depende del orden en que se crearon los ficheros', async () => {
    const raiz = path.join(base, 'otro-orden');
    const otro = { publica: path.join(raiz, 'publica'), cliente: path.join(raiz, 'cliente') };
    await escribir(path.join(otro.cliente, 'sub', 'otra.ts'), 'export const tres = 3;\n');
    await escribir(path.join(otro.cliente, 'hoja.ts'), 'export const uno: number = 1;\n');
    await escribir(path.join(otro.publica, 'fuentes', 'letra.woff2'), Buffer.from([0x77, 0x4f, 0x46, 0x32]));
    await escribir(path.join(otro.publica, 'estilo.css'), 'body{}');
    expect(await huellaDeLosEstaticos(otro)).toBe(await huellaDeLosEstaticos(await carpetasNuevas('orden-normal')));
  });

  it.each([
    ['un fichero de publica', 'publica', 'estilo.css'],
    ['un fichero de una subcarpeta de publica', 'publica', path.join('fuentes', 'letra.woff2')],
    ['un fichero de cliente', 'cliente', 'hoja.ts'],
    ['un fichero de una subcarpeta de cliente', 'cliente', path.join('sub', 'otra.ts')],
  ])('cambia si cambia el contenido de %s', async (_caso, carpeta, fichero) => {
    const antes = await carpetasNuevas(`cambia-${carpeta}-${fichero.replace(path.sep, '-')}`);
    const huellaAntes = await huellaDeLosEstaticos(antes);
    await writeFile(path.join(antes[carpeta as keyof CarpetasEstaticas], fichero), 'otro contenido');
    expect(await huellaDeLosEstaticos(antes)).not.toBe(huellaAntes);
  });

  it.each([
    ['en publica', 'publica'],
    ['en cliente', 'cliente'],
  ])('cambia si se añade un fichero %s', async (_caso, carpeta) => {
    const nuevas = await carpetasNuevas(`anade-${carpeta}`);
    const antes = await huellaDeLosEstaticos(nuevas);
    await escribir(path.join(nuevas[carpeta as keyof CarpetasEstaticas], 'nuevo.txt'), 'hola');
    expect(await huellaDeLosEstaticos(nuevas)).not.toBe(antes);
  });

  it('cambia si se renombra un fichero sin tocar su contenido', async () => {
    const nuevas = await carpetasNuevas('renombra');
    const antes = await huellaDeLosEstaticos(nuevas);
    await rename(path.join(nuevas.publica, 'estilo.css'), path.join(nuevas.publica, 'estilo2.css'));
    expect(await huellaDeLosEstaticos(nuevas)).not.toBe(antes);
  });

  it('cambia si el mismo contenido pasa de una carpeta a la otra', async () => {
    const una = await carpetasNuevas('de-carpeta-1');
    const otra = await carpetasNuevas('de-carpeta-2');
    await escribir(path.join(una.publica, 'extra.txt'), 'x');
    await escribir(path.join(otra.cliente, 'extra.txt'), 'x');
    expect(await huellaDeLosEstaticos(una)).not.toBe(await huellaDeLosEstaticos(otra));
  });

  it('cambia si se quita un fichero', async () => {
    const nuevas = await carpetasNuevas('quita');
    const antes = await huellaDeLosEstaticos(nuevas);
    await rm(path.join(nuevas.cliente, 'sub', 'otra.ts'));
    expect(await huellaDeLosEstaticos(nuevas)).not.toBe(antes);
  });
});

describe('servirEstatico', () => {
  let huella = '';

  beforeAll(async () => {
    huella = await huellaDeLosEstaticos(carpetas);
  });

  it.each(['/estilo.css', '/fuentes/letra.woff2', '/cliente/hoja.ts'])(
    'con la huella vigente, %s da lo mismo que buscarEstatico, con versionado',
    async (ruta) => {
      const esperado = await buscarEstatico(carpetas, ruta);
      expect(esperado).toBeDefined();
      const servido = await servirEstatico(carpetas, huella, `/v/${huella}${ruta}`);
      expect(servido).toEqual({ ...esperado, versionado: true });
    },
  );

  it.each([
    ['otra huella', () => '/v/otra/estilo.css'],
    ['la huella vigente con algo más pegado', () => `/v/${huella}x/estilo.css`],
    ['sin huella', () => '/v/estilo.css'],
    ['la huella sin la barra de después', () => `/v/${huella}`],
    ['la huella vigente con un % delante', () => `/v/%${huella}/estilo.css`],
    ['un fichero que no existe bajo la huella vigente', () => `/v/${huella}/no-existe.css`],
    ['una ruta que sube con ..%2F bajo la huella vigente', () => `/v/${huella}/..%2Fsecreto.css`],
    [
      'una ruta que sube desde una subcarpeta bajo la huella vigente',
      () => `/v/${huella}/fuentes/..%2F..%2Fsecreto.css`,
    ],
  ])('da undefined con %s', async (_caso, ruta) => {
    await expect(servirEstatico(carpetas, huella, ruta())).resolves.toBeUndefined();
  });

  it('la huella se compara distinguiendo mayúsculas de minúsculas', async () => {
    // Huella fija con letras: con la real, un hash sin letras haría que la prueba no probara nada.
    const servido = await servirEstatico(carpetas, 'abcdef012345', '/v/ABCDEF012345/estilo.css');
    expect(servido).toBeUndefined();
  });

  it('la huella se compara sin decodificar', async () => {
    // `%76` es una `v`: decodificada, la ruta sería `/v/<huella>/…`, pero tal cual no empieza por `/v/`.
    const servido = await servirEstatico(carpetas, huella, `/%76/${huella}/estilo.css`);
    expect(servido).toBeUndefined();
  });

  it.each(['/estilo.css', '/cliente/hoja.ts', '/fuentes/letra.woff2'])(
    'sin /v/, %s da lo de siempre, con versionado false',
    async (ruta) => {
      const esperado = await buscarEstatico(carpetas, ruta);
      expect(esperado).toBeDefined();
      expect(await servirEstatico(carpetas, huella, ruta)).toEqual({ ...esperado, versionado: false });
    },
  );

  it('sin /v/ y sin nada que servir da undefined', async () => {
    await expect(servirEstatico(carpetas, huella, '/no-existe.css')).resolves.toBeUndefined();
  });
});
