import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ejecutarEnMovil } from '../../scripts/arnes/comun/movil.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

/** Una carpeta con un movil/ cuyo package.json lleva esos scripts, con node_modules o sin él. */
function conMovil(scripts: Readonly<Record<string, string>>, conModulos = true): string {
  const raiz = directorioTemporal();
  escribirFicheros(raiz, { 'movil/package.json': JSON.stringify({ name: 'movil', private: true, scripts }) });
  if (conModulos) mkdirSync(path.join(raiz, 'movil/node_modules'));
  return raiz;
}

describe('ejecutarEnMovil', () => {
  it('se salta el paso sin movil/package.json', () => {
    expect(ejecutarEnMovil(directorioTemporal(), 'tipos').codigo).toBe(0);
  });

  it('falla sin node_modules y dice cómo instalarlos dentro de movil/', () => {
    const resultado = ejecutarEnMovil(conMovil({ tipos: 'exit 0' }, false), 'tipos');
    expect(resultado.codigo).toBe(1);
    expect(resultado.mensaje).toMatch(/npm ci --prefix movil/);
  });

  it('pasa si el script de movil/ pasa y falla con su código si falla', () => {
    const raiz = conMovil({ tipos: 'exit 0', test: 'exit 3' });
    expect(ejecutarEnMovil(raiz, 'tipos').codigo).toBe(0);
    expect(ejecutarEnMovil(raiz, 'test').codigo).toBe(3);
  });

  it('se salta el script que movil/ no tiene', () => {
    expect(ejecutarEnMovil(conMovil({ tipos: 'exit 1' }), 'test').codigo).toBe(0);
  });
});
