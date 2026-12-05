import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { crearFicherosEnDisco, RutaFueraDeLaCarpeta } from '../../../../src/infraestructura/comun/ficheros-en-disco.ts';

// El adaptador de `Ficheros` (PANT): se prueba sobre carpetas temporales reales, sin dobles del sistema de ficheros.

let raiz: string;
let carpeta: string;
let fuera: string;

beforeEach(() => {
  raiz = mkdtempSync(path.join(tmpdir(), 'ficheros-en-disco-'));
  carpeta = path.join(raiz, 'datos-app');
  fuera = path.join(raiz, 'fuera');
  mkdirSync(carpeta);
  mkdirSync(fuera);
});

afterEach(() => {
  rmSync(raiz, { recursive: true, force: true });
});

const bytes = (...valores: number[]) => Uint8Array.from(valores);

/** Todos los nombres de fichero y carpeta bajo `base`, relativos a ella. */
function listar(base: string): string[] {
  return readdirSync(base, { recursive: true }).map(String).sort();
}

describe('leer y escribir', () => {
  it('devuelve los mismos bytes que se escribieron, también los que no son texto', () => {
    const ficheros = crearFicherosEnDisco(carpeta);
    const original = bytes(0, 255, 10, 13, 128, 1);
    ficheros.escribir('binario.bin', original);
    expect(Array.from(ficheros.leer('binario.bin') ?? [])).toEqual(Array.from(original));
  });

  it('da undefined si el fichero no existe', () => {
    expect(crearFicherosEnDisco(carpeta).leer('no-existe.json')).toBeUndefined();
  });

  it('da undefined si un segmento intermedio de la ruta es un fichero', () => {
    const ficheros = crearFicherosEnDisco(carpeta);
    ficheros.escribir('a', bytes(1));
    expect(ficheros.leer('a/b.json')).toBeUndefined();
  });

  it('crea las carpetas anidadas que falten', () => {
    const ficheros = crearFicherosEnDisco(carpeta);
    ficheros.escribir('contenido/borradores/ficticio.json', bytes(7));
    expect(readFileSync(path.join(carpeta, 'contenido/borradores/ficticio.json'))).toEqual(Buffer.from([7]));
  });

  it('crea también la propia carpeta de datos si todavía no existe', () => {
    const nueva = path.join(raiz, 'nueva', 'datos');
    crearFicherosEnDisco(nueva).escribir('a.txt', bytes(5));
    expect(readFileSync(path.join(nueva, 'a.txt'))).toEqual(Buffer.from([5]));
  });

  it('sustituye el fichero entero al escribir otra vez', () => {
    const ficheros = crearFicherosEnDisco(carpeta);
    ficheros.escribir('a.txt', bytes(1, 2, 3, 4));
    ficheros.escribir('a.txt', bytes(9));
    expect(Array.from(ficheros.leer('a.txt') ?? [])).toEqual([9]);
  });

  it('no deja ningún temporal en la carpeta tras escribir', () => {
    crearFicherosEnDisco(carpeta).escribir('sub/a.txt', bytes(1));
    expect(listar(carpeta)).toEqual(['sub', path.join('sub', 'a.txt')]);
  });

  it('no deja el temporal si la escritura falla, aquí porque el destino es una carpeta', () => {
    mkdirSync(path.join(carpeta, 'destino'));
    const ficheros = crearFicherosEnDisco(carpeta);
    expect(() => {
      ficheros.escribir('destino', bytes(1));
    }).toThrow();
    expect(listar(carpeta)).toEqual(['destino']);
  });

  it('propaga el error del sistema al leer algo que no es un fichero, como una carpeta', () => {
    mkdirSync(path.join(carpeta, 'sub'));
    expect(() => crearFicherosEnDisco(carpeta).leer('sub')).toThrow();
  });
});

describe('rutas rechazadas por su texto', () => {
  const casos: [string, string][] = [
    ['con .. al principio', '../fuera/a.txt'],
    ['con .. en medio', 'a/../../fuera/a.txt'],
    ['con .. que se queda dentro, porque el contrato rechaza todo segmento ..', 'a/../b.txt'],
    ['con .. como último segmento', 'a/..'],
    ['con .. y separador de Windows', '..\\fuera\\a.txt'],
    ['absoluta', '/etc/passwd'],
    ['vacía', ''],
    ['con un byte nulo', 'a\0.txt'],
    ['que es la propia carpeta', '.'],
  ];

  it.each(casos)('rechaza al leer una ruta %s', (_descripcion, ruta) => {
    expect(() => crearFicherosEnDisco(carpeta).leer(ruta)).toThrow(RutaFueraDeLaCarpeta);
  });

  it.each(casos)('rechaza al escribir una ruta %s', (_descripcion, ruta) => {
    expect(() => {
      crearFicherosEnDisco(carpeta).escribir(ruta, bytes(1));
    }).toThrow(RutaFueraDeLaCarpeta);
    expect(listar(fuera)).toEqual([]);
    expect(listar(carpeta)).toEqual([]);
  });

  it('el error guarda la ruta pedida y dice que sale de la carpeta', () => {
    let capturado: unknown;
    try {
      crearFicherosEnDisco(carpeta).leer('../x');
    } catch (error) {
      capturado = error;
    }
    expect(capturado).toBeInstanceOf(RutaFueraDeLaCarpeta);
    expect((capturado as RutaFueraDeLaCarpeta).ruta).toBe('../x');
    expect((capturado as RutaFueraDeLaCarpeta).message).toContain('../x');
  });

  it('acepta un nombre que solo empieza por dos puntos y un segmento «.»', () => {
    const ficheros = crearFicherosEnDisco(carpeta);
    ficheros.escribir('./..oculto.txt', bytes(3));
    expect(Array.from(ficheros.leer('..oculto.txt') ?? [])).toEqual([3]);
  });
});

describe('enlaces simbólicos', () => {
  it('rechaza leer a través de un enlace a una carpeta de fuera', () => {
    writeFileSync(path.join(fuera, 'secreto.txt'), 'secreto');
    symlinkSync(fuera, path.join(carpeta, 'enlace'));
    expect(() => crearFicherosEnDisco(carpeta).leer('enlace/secreto.txt')).toThrow(RutaFueraDeLaCarpeta);
  });

  it('rechaza escribir a través de un enlace a una carpeta de fuera y no escribe nada fuera', () => {
    symlinkSync(fuera, path.join(carpeta, 'enlace'));
    const ficheros = crearFicherosEnDisco(carpeta);
    expect(() => {
      ficheros.escribir('enlace/a.txt', bytes(1));
    }).toThrow(RutaFueraDeLaCarpeta);
    expect(() => {
      ficheros.escribir('enlace/nueva/a.txt', bytes(1));
    }).toThrow(RutaFueraDeLaCarpeta);
    expect(listar(fuera)).toEqual([]);
  });

  it('rechaza leer y escribir un enlace a un fichero de fuera y no lo toca', () => {
    const destino = path.join(fuera, 'ajeno.txt');
    writeFileSync(destino, 'original');
    symlinkSync(destino, path.join(carpeta, 'ajeno.txt'));
    const ficheros = crearFicherosEnDisco(carpeta);
    expect(() => ficheros.leer('ajeno.txt')).toThrow(RutaFueraDeLaCarpeta);
    expect(() => {
      ficheros.escribir('ajeno.txt', bytes(1));
    }).toThrow(RutaFueraDeLaCarpeta);
    expect(readFileSync(destino, 'utf8')).toBe('original');
    expect(listar(fuera)).toEqual(['ajeno.txt']);
  });

  it('rechaza un enlace roto, porque no se puede comprobar adónde apunta', () => {
    symlinkSync(path.join(fuera, 'no-existe'), path.join(carpeta, 'roto'));
    const ficheros = crearFicherosEnDisco(carpeta);
    expect(() => ficheros.leer('roto')).toThrow(RutaFueraDeLaCarpeta);
    expect(() => {
      ficheros.escribir('roto', bytes(1));
    }).toThrow(RutaFueraDeLaCarpeta);
    expect(listar(fuera)).toEqual([]);
  });

  it('permite un enlace que apunta a otra carpeta dentro de la carpeta de datos', () => {
    mkdirSync(path.join(carpeta, 'real'));
    symlinkSync(path.join(carpeta, 'real'), path.join(carpeta, 'alias'));
    const ficheros = crearFicherosEnDisco(carpeta);
    ficheros.escribir('alias/a.txt', bytes(4));
    expect(readFileSync(path.join(carpeta, 'real', 'a.txt'))).toEqual(Buffer.from([4]));
    expect(Array.from(ficheros.leer('alias/a.txt') ?? [])).toEqual([4]);
  });

  it('funciona cuando la propia carpeta de datos es un enlace a otra carpeta', () => {
    const real = path.join(raiz, 'real');
    mkdirSync(real);
    const enlace = path.join(raiz, 'enlace-a-datos');
    symlinkSync(real, enlace);
    const ficheros = crearFicherosEnDisco(enlace);
    ficheros.escribir('sub/a.txt', bytes(8));
    expect(Array.from(ficheros.leer('sub/a.txt') ?? [])).toEqual([8]);
    expect(existsSync(path.join(real, 'sub', 'a.txt'))).toBe(true);
  });
});
