import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ejecutarConEmulador } from '../../scripts/arnes/comun/emulador.ts';
import { directorioTemporal } from './temporal.ts';

/** Una orden falsa de shell que anota sus argumentos en `anotacion` y acaba con `codigo`. */
function ordenFalsa(directorio: string, nombre: string, codigo: number): string {
  const ruta = path.join(directorio, nombre);
  writeFileSync(ruta, `#!/bin/sh\nprintf '%s\\n' "$@" > "${directorio}/${nombre}.args"\nexit ${String(codigo)}\n`);
  chmodSync(ruta, 0o755);
  return ruta;
}

describe('ejecutarConEmulador', () => {
  it('arranca el emulador de Firestore alrededor del paso, con el proyecto de los escenarios', () => {
    const raiz = directorioTemporal();
    const firebase = ordenFalsa(raiz, 'firebase', 0);
    const resultado = ejecutarConEmulador(raiz, 'aceptacion', { java: ordenFalsa(raiz, 'java', 0), firebase });
    expect(resultado).toEqual({ codigo: 0, mensaje: '' });
    expect(readFileSync(`${firebase}.args`, 'utf8').trim().split('\n')).toEqual([
      'emulators:exec',
      '--only',
      'firestore',
      '--project',
      'demo-movil',
      'npm run --silent aceptacion',
    ]);
  });

  it('devuelve el código con que acaba el paso', () => {
    const raiz = directorioTemporal();
    const firebase = ordenFalsa(raiz, 'firebase', 3);
    expect(ejecutarConEmulador(raiz, 'aceptacion', { java: ordenFalsa(raiz, 'java', 0), firebase }).codigo).toBe(3);
  });

  it('sin Java dice qué falta y no arranca el emulador', () => {
    const raiz = directorioTemporal();
    const firebase = ordenFalsa(raiz, 'firebase', 0);
    const resultado = ejecutarConEmulador(raiz, 'aceptacion', { java: path.join(raiz, 'no-hay-java'), firebase });
    expect(resultado.codigo).toBe(1);
    expect(resultado.mensaje).toMatch(/Falta Java/);
    expect(existsSync(`${firebase}.args`)).toBe(false);
  });

  it('un Java que falla cuenta como Java que falta', () => {
    const raiz = directorioTemporal();
    const resultado = ejecutarConEmulador(raiz, 'aceptacion', {
      java: ordenFalsa(raiz, 'java', 1),
      firebase: ordenFalsa(raiz, 'firebase', 0),
    });
    expect(resultado.mensaje).toMatch(/Falta Java/);
  });

  it('dice si no puede lanzar firebase-tools', () => {
    const raiz = directorioTemporal();
    const resultado = ejecutarConEmulador(raiz, 'aceptacion', {
      java: ordenFalsa(raiz, 'java', 0),
      firebase: path.join(raiz, 'no-hay-firebase'),
    });
    expect(resultado.codigo).toBe(1);
    expect(resultado.mensaje).toMatch(/No se pudo lanzar firebase-tools/);
  });
});
