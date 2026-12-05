import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// `Tema` está escrito en el cliente y en la aplicación (D-PANT-1): el cliente no puede importar `src/aplicacion`.
// Esta prueba lee los dos tipos y exige que tengan los mismos valores, para que uno no cambie sin el otro.

const RAIZ = path.resolve(import.meta.dirname, '..', '..', '..', 'src');

function valoresDeTema(ruta: string): readonly string[] {
  const fuente = readFileSync(path.join(RAIZ, ruta), 'utf8');
  const declaracion = /export type Tema = ([^;]+);/.exec(fuente)?.[1] ?? '';
  return [...declaracion.matchAll(/'(\w+)'/g)].map((valor) => valor[1] ?? '');
}

describe('el tipo Tema del cliente y el de la aplicación', () => {
  it('tienen los mismos valores', () => {
    const delCliente = valoresDeTema('interfaz/cliente/tema.ts');
    expect(delCliente).toEqual(['automatico', 'claro', 'oscuro']);
    expect(valoresDeTema('aplicacion/pant/preferencias.ts')).toEqual(delCliente);
  });
});
