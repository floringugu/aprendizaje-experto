import { describe, expect, it } from 'vitest';
import type { ContenidoDominio } from '../../../../src/aplicacion/comun/contenido.ts';
import {
  compararPeticiones,
  ESTADO_PENDIENTE,
  huellaDelMaterial,
  huellaDelPdf,
  type PeticionDeLaNube,
} from '../../../../src/aplicacion/movil/rutas.ts';

// Las funciones puras del contrato de la nube: la huella del material (MOVI-5.10), el orden de la cola (MOVI-2.2) y la huella del
// PDF de redactar (MOVI-9).

const contenidoDe = (enunciado: string): ContenidoDominio => ({
  dominio: 'algebra',
  objetivos: [{ id: 'O1', instruccion: enunciado, ejemplos_resueltos: [] }],
  categorias: [],
  items: [],
  tareas: [],
});

describe('huellaDelMaterial @MOVI-5.10', () => {
  it('es un entero seguro', () => {
    expect(Number.isSafeInteger(huellaDelMaterial(contenidoDe('Instrucción')))).toBe(true);
  });

  it('el mismo contenido da siempre la misma huella', () => {
    expect(huellaDelMaterial(contenidoDe('Instrucción'))).toBe(huellaDelMaterial(contenidoDe('Instrucción')));
  });

  it('cambiar un solo carácter la cambia, aunque el largo no cambie', () => {
    expect(huellaDelMaterial(contenidoDe('Suma'))).not.toBe(huellaDelMaterial(contenidoDe('Sumo')));
  });

  it('cuenta las unidades de código UTF-16: dos caracteres distintos fuera del plano básico no dan la misma', () => {
    expect(huellaDelMaterial(contenidoDe('😀'))).not.toBe(huellaDelMaterial(contenidoDe('😁')));
  });

  it('un contenido vacío y otro con otro dominio tienen huellas distintas', () => {
    const vacio: ContenidoDominio = { dominio: 'a', objetivos: [], categorias: [], items: [], tareas: [] };
    expect(huellaDelMaterial(vacio)).not.toBe(huellaDelMaterial({ ...vacio, dominio: 'b' }));
  });

  it('es la cyrb53 de su JSON: el valor de referencia de un contenido conocido no cambia', () => {
    // Calculado con la cyrb53 canónica sobre `JSON.stringify`; si cambia, la app y el PC dejarían de entenderse.
    const vacio: ContenidoDominio = { dominio: 'a', objetivos: [], categorias: [], items: [], tareas: [] };
    expect(huellaDelMaterial(vacio)).toBe(4_480_525_891_729_244);
  });
});

const peticion = (id: string, creada: number): PeticionDeLaNube => ({
  id,
  tipo: 'corregir',
  estado: ESTADO_PENDIENTE,
  creada,
  campos: {},
});

describe('compararPeticiones @MOVI-2.2', () => {
  it('ordena de la más antigua a la más nueva', () => {
    const cola = [peticion('b', 30), peticion('a', 10), peticion('c', 20)];
    expect(cola.sort(compararPeticiones).map(({ id }) => id)).toStrictEqual(['a', 'c', 'b']);
  });

  it('si empatan en `creada`, ordena por `id`', () => {
    const cola = [peticion('p3', 5), peticion('p1', 5), peticion('p2', 5)];
    expect(cola.sort(compararPeticiones).map(({ id }) => id)).toStrictEqual(['p1', 'p2', 'p3']);
  });

  it('compara los `id` por unidades de código: las mayúsculas van antes que las minúsculas', () => {
    expect(compararPeticiones(peticion('B', 1), peticion('a', 1))).toBeLessThan(0);
    expect(compararPeticiones(peticion('a', 1), peticion('B', 1))).toBeGreaterThan(0);
  });

  it('dos iguales dan cero', () => {
    expect(compararPeticiones(peticion('a', 1), peticion('a', 1))).toBe(0);
  });
});

describe('huellaDelPdf @MOVI-9', () => {
  it('es el SHA-256 en hexadecimal minúscula', async () => {
    const bytes = new TextEncoder().encode('abc');
    expect(await huellaDelPdf(bytes)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('conserva los ceros de la izquierda: siempre 64 cifras', async () => {
    const huellas = await Promise.all(Array.from({ length: 40 }, (_, n) => huellaDelPdf(new Uint8Array([n]))));
    expect(huellas.every((huella) => /^[0-9a-f]{64}$/.test(huella))).toBe(true);
  });

  it('cambiar un byte cambia la huella', async () => {
    expect(await huellaDelPdf(new Uint8Array([1, 2, 3]))).not.toBe(await huellaDelPdf(new Uint8Array([1, 2, 4])));
  });
});
