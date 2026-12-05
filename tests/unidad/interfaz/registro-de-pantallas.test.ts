import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cargarPantallas } from '../../../src/interfaz/registro-de-pantallas.ts';
import { directorioTemporal, escribirFicheros } from '../../arnes/temporal.ts';

// El registro de las pantallas es su carpeta (PANT, «Una pantalla por fichero»). Cada prueba arma una carpeta
// temporal con ficheros `.ts` mínimos: `cargarPantallas` los importa de verdad.

/** El texto de un fichero que exporta una pantalla en `ruta`, con acciones `POST` en `acciones`. */
function pantalla(ruta: string, acciones: readonly string[] = []): string {
  const lista = acciones.map((accion) => `'${accion}': () => '/'`).join(', ');
  return `export const pantalla = { ruta: '${ruta}', pagina: () => ({ ok: false, motivo: 'x' }), acciones: { ${lista} } };`;
}

async function cargarDe(ficheros: Readonly<Record<string, string>>): Promise<readonly string[]> {
  const carpeta = directorioTemporal();
  escribirFicheros(carpeta, ficheros);
  return (await cargarPantallas(carpeta)).map(({ ruta }) => ruta);
}

async function errorAlCargar(ficheros: Readonly<Record<string, string>>): Promise<string> {
  const carpeta = directorioTemporal();
  escribirFicheros(carpeta, ficheros);
  return cargarPantallas(carpeta).then(
    () => 'no falló',
    (error: unknown) => (error instanceof Error ? error.message : 'no es un Error'),
  );
}

describe('cargarPantallas', () => {
  it('devuelve la pantalla que exporta cada fichero, en orden alfabético de ficheros', async () => {
    const rutas = await cargarDe({
      'zeta-ultima.ts': pantalla('/ultima'),
      'alfa-primera.ts': pantalla('/primera'),
      'medio-segunda.ts': pantalla('/segunda'),
    });
    expect(rutas).toEqual(['/primera', '/segunda', '/ultima']);
  });

  it('devuelve el objeto tal como lo exporta el fichero', async () => {
    const carpeta = directorioTemporal();
    escribirFicheros(carpeta, { 'a-uno.ts': pantalla('/uno', ['/hacer']) });
    const [cargada] = await cargarPantallas(carpeta);
    expect(cargada?.ruta).toBe('/uno');
    expect(Object.keys(cargada?.acciones ?? {})).toEqual(['/hacer']);
  });

  it('una carpeta vacía da una lista vacía', async () => {
    expect(await cargarDe({})).toEqual([]);
  });

  it('ignora las subcarpetas y los ficheros que no son .ts', async () => {
    const rutas = await cargarDe({
      'a-uno.ts': pantalla('/uno'),
      'practica/b-dos.ts': 'export const loQueSea = 1;',
      'notas.md': '# no es una pantalla',
      'datos.json': '{}',
    });
    expect(rutas).toEqual(['/uno']);
  });

  it('una pantalla puede tener una acción en su propia ruta: GET y POST son métodos distintos', async () => {
    expect(await cargarDe({ 'a-ajustes.ts': pantalla('/ajustes', ['/ajustes']) })).toEqual(['/ajustes']);
  });

  it('acepta acciones con rutas distintas en pantallas distintas', async () => {
    const rutas = await cargarDe({
      'a-uno.ts': pantalla('/uno', ['/uno/hacer']),
      'b-dos.ts': pantalla('/dos', ['/dos/hacer']),
    });
    expect(rutas).toEqual(['/uno', '/dos']);
  });
});

describe('cargarPantallas con un registro roto', () => {
  it('un fichero que no exporta `pantalla` falla y dice cuál es', async () => {
    const mensaje = await errorAlCargar({
      'a-buena.ts': pantalla('/buena'),
      'b-sin-pantalla.ts': 'export const otra = 1;',
    });
    expect(mensaje).toContain('b-sin-pantalla.ts');
    expect(mensaje).toContain('`pantalla`');
  });

  it.each([
    ['sin ruta', 'export const pantalla = { pagina: () => 1 };'],
    ['con una ruta que no es texto', 'export const pantalla = { ruta: 3, pagina: () => 1 };'],
    ['con una ruta que no empieza por /', "export const pantalla = { ruta: 'hoy', pagina: () => 1 };"],
    ['sin pagina', "export const pantalla = { ruta: '/x' };"],
    ['con una pagina que no es una función', "export const pantalla = { ruta: '/x', pagina: 'no' };"],
    ['que no es un objeto', "export const pantalla = '/x';"],
    ['que es null', 'export const pantalla = null;'],
  ])('un fichero cuya pantalla va %s falla y dice cuál es', async (_caso, contenido) => {
    const mensaje = await errorAlCargar({ 'c-rota.ts': contenido });
    expect(mensaje).toContain('c-rota.ts');
  });

  it('dos pantallas con la misma ruta fallan y dicen la ruta y los dos ficheros', async () => {
    const mensaje = await errorAlCargar({ 'a-uno.ts': pantalla('/misma'), 'b-dos.ts': pantalla('/misma') });
    expect(mensaje).toContain('/misma');
    expect(mensaje).toContain('a-uno.ts');
    expect(mensaje).toContain('b-dos.ts');
  });

  it('una acción que choca con la ruta de otra pantalla falla y dice la ruta', async () => {
    const mensaje = await errorAlCargar({ 'a-uno.ts': pantalla('/uno'), 'b-dos.ts': pantalla('/dos', ['/uno']) });
    expect(mensaje).toContain('/uno');
    expect(mensaje).toContain('b-dos.ts');
  });

  it('una acción que choca con la de otra pantalla falla y dice la ruta', async () => {
    const mensaje = await errorAlCargar({
      'a-uno.ts': pantalla('/uno', ['/hacer']),
      'b-dos.ts': pantalla('/dos', ['/hacer']),
    });
    expect(mensaje).toContain('/hacer');
  });

  it('un recurso que choca con la ruta de otra pantalla falla y dice la ruta y el fichero', async () => {
    const conRecurso = "export const pantalla = { ruta: '/dos', pagina: () => 1, recursos: { '/uno': () => 1 } };";
    const mensaje = await errorAlCargar({ 'a-uno.ts': pantalla('/uno'), 'b-dos.ts': conRecurso });
    expect(mensaje).toContain('/uno');
    expect(mensaje).toContain('b-dos.ts');
  });

  it('un fichero que no se puede importar deja pasar el error, sin tragárselo', async () => {
    const mensaje = await errorAlCargar({ 'a-rota.ts': "throw new Error('no arranca');" });
    expect(mensaje).toContain('no arranca');
  });
});

describe('cargarPantallas con la carpeta de verdad', () => {
  it('carga todas las pantallas de src/interfaz/pantallas/ sin rutas repetidas', async () => {
    const carpeta = path.join(import.meta.dirname, '..', '..', '..', 'src', 'interfaz', 'pantallas');
    const pantallas = await cargarPantallas(carpeta);
    const rutas = pantallas.map(({ ruta }) => ruta);
    expect(rutas).toEqual(expect.arrayContaining(['/', '/practica', '/ajustes']));
    expect(new Set(rutas).size).toBe(rutas.length);
  });
});
