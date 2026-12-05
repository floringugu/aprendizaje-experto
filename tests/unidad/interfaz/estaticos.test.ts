import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buscarEstatico } from '../../../src/interfaz/estaticos.ts';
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
