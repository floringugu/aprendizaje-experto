import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { crearLectorDeParametros } from '../../../../src/infraestructura/comun/parametros-en-disco.ts';

// El lector de `config/parametros/` (PANT): se prueba sobre carpetas temporales reales y sobre la configuración del repositorio.

let carpeta: string;

beforeEach(() => {
  carpeta = mkdtempSync(path.join(tmpdir(), 'parametros-en-disco-'));
});

afterEach(() => {
  rmSync(carpeta, { recursive: true, force: true });
});

function escribir(nombre: string, contenido: string): void {
  writeFileSync(path.join(carpeta, nombre), contenido);
}

describe('leer los parámetros', () => {
  it('devuelve todos los .json por clave, que es el nombre sin .json', () => {
    escribir('umbral_a.json', JSON.stringify({ valor: 0.8, nota: 'ignorada por la aplicación' }));
    escribir('lista.json', JSON.stringify({ valor: ['a', 'b'] }));
    expect(crearLectorDeParametros(carpeta)()).toEqual({
      umbral_a: { valor: 0.8 },
      lista: { valor: ['a', 'b'] },
    });
  });

  it('da un objeto vacío si la carpeta no tiene ningún .json', () => {
    expect(crearLectorDeParametros(carpeta)()).toEqual({});
  });

  it('ignora lo que no termina en .json', () => {
    escribir('bueno.json', JSON.stringify({ valor: 1 }));
    escribir('LEEME.md', '# no es JSON');
    escribir('roto.json.bak', 'no es JSON');
    mkdirSync(path.join(carpeta, 'subcarpeta'));
    expect(crearLectorDeParametros(carpeta)()).toEqual({ bueno: { valor: 1 } });
  });

  it('admite cualquier valor, también null y falso', () => {
    escribir('nulo.json', JSON.stringify({ valor: null }));
    escribir('falso.json', JSON.stringify({ valor: false }));
    expect(crearLectorDeParametros(carpeta)()).toEqual({ nulo: { valor: null }, falso: { valor: false } });
  });

  it('no guarda nada entre llamadas: un cambio en el fichero se nota en la siguiente', () => {
    const leer = crearLectorDeParametros(carpeta);
    escribir('a.json', JSON.stringify({ valor: 1 }));
    expect(leer()).toEqual({ a: { valor: 1 } });
    escribir('a.json', JSON.stringify({ valor: 2 }));
    escribir('b.json', JSON.stringify({ valor: 3 }));
    expect(leer()).toEqual({ a: { valor: 2 }, b: { valor: 3 } });
  });
});

describe('errores', () => {
  it('nombra el fichero si no es JSON', () => {
    escribir('roto.json', '{ valor: ');
    expect(() => crearLectorDeParametros(carpeta)()).toThrow(/roto\.json/);
  });

  it.each([
    ['un número', '5'],
    ['null', 'null'],
    ['una lista', '[1, 2]'],
    ['un texto', '"hola"'],
  ])('nombra el fichero si el JSON es %s y no un objeto', (_descripcion, contenido) => {
    escribir('malo.json', contenido);
    expect(() => crearLectorDeParametros(carpeta)()).toThrow(/malo\.json/);
  });

  it('nombra el fichero si el objeto no tiene valor', () => {
    escribir('bien.json', JSON.stringify({ valor: 1 }));
    escribir('sin_valor.json', JSON.stringify({ descripcion: 'falta el valor' }));
    expect(() => crearLectorDeParametros(carpeta)()).toThrow(/sin_valor\.json/);
  });

  it('lanza el error del sistema si la carpeta no existe', () => {
    const inexistente = path.join(carpeta, 'no-existe');
    expect(() => crearLectorDeParametros(inexistente)()).toThrow(/ENOENT/);
  });
});

describe('la configuración real del repositorio', () => {
  const real = path.resolve(import.meta.dirname, '../../../../config/parametros');

  it('se lee sin error y trae el valor de aciertos_para_cerrar_item_en_sesion', () => {
    const parametros = crearLectorDeParametros(real)();
    expect(parametros['aciertos_para_cerrar_item_en_sesion']).toMatchObject({ valor: 1 });
  });
});
