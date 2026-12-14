import { describe, expect, it } from 'vitest';
import type { ContenidoDominio } from '../../../../src/aplicacion/comun/contenido.ts';
import {
  BYTES_POR_MIB,
  COLECCION_DE_USUARIOS,
  coleccionDePeticiones,
  coleccionDeTrozos,
  compararPeticiones,
  ESTADO_CON_ERROR,
  ESTADO_EN_CURSO,
  ESTADO_HECHA,
  ESTADO_PENDIENTE,
  esUnTrozoDeUnaPeticion,
  huellaDelMaterial,
  huellaDelPdf,
  MOTIVO_LA_IA_NO_PUDO,
  MOTIVO_PIEZA_YA_NO_ESTA,
  MOTIVO_SIN_DOCUMENTO,
  MOTIVO_SIN_TEXTO,
  MOTIVO_TIPO_DESCONOCIDO,
  rutaDelManifiestoDeLaCopia,
  rutaDelMaterial,
  rutaDeUnaPeticion,
  rutaDeUnTrozoDeLaCopia,
  rutaDeUnTrozoDeUnaPeticion,
  SUBCOLECCION_DE_TROZOS,
  TIPO_CORREGIR,
  TIPO_REDACTAR,
  TIPO_REVISAR,
  UID_DEL_DUENO,
  VERSION_DE_LA_COPIA,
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

  it('calcula la huella sobre un SharedArrayBuffer sin lanzar TypeError', async () => {
    const compartido = new SharedArrayBuffer(3);
    const bytes = new Uint8Array(compartido);
    bytes.set(new TextEncoder().encode('abc'));
    expect(await huellaDelPdf(bytes)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('rutas y constantes del contrato', () => {
  it('mantiene los estados, tipos, motivos y constantes del contrato', () => {
    expect(ESTADO_PENDIENTE).toBe('pendiente');
    expect(ESTADO_EN_CURSO).toBe('en_curso');
    expect(ESTADO_HECHA).toBe('hecha');
    expect(ESTADO_CON_ERROR).toBe('error');
    expect(TIPO_CORREGIR).toBe('corregir');
    expect(TIPO_REDACTAR).toBe('redactar');
    expect(TIPO_REVISAR).toBe('revisar');
    expect(MOTIVO_LA_IA_NO_PUDO).toBe('ia_no_pudo');
    expect(MOTIVO_TIPO_DESCONOCIDO).toBe('tipo_desconocido');
    expect(MOTIVO_SIN_TEXTO).toBe('sin_texto');
    expect(MOTIVO_SIN_DOCUMENTO).toBe('sin_documento');
    expect(MOTIVO_PIEZA_YA_NO_ESTA).toBe('pieza_no_encontrada');
    expect(UID_DEL_DUENO).toBe('dueno-de-prueba');
    expect(COLECCION_DE_USUARIOS).toBe('usuarios');
    expect(SUBCOLECCION_DE_TROZOS).toBe('trozos');
    expect(VERSION_DE_LA_COPIA).toBe(1);
    expect(BYTES_POR_MIB).toBe(1_048_576);
  });

  it('construye y reconoce las rutas del contrato bajo usuarios/{uid}', () => {
    expect(rutaDelManifiestoDeLaCopia('u1')).toBe('usuarios/u1/copia/manifiesto');
    expect(rutaDeUnTrozoDeLaCopia('u1', 3)).toBe('usuarios/u1/copia/trozo-3');
    expect(rutaDelMaterial('u1', 'algebra')).toBe('usuarios/u1/material/algebra');
    expect(coleccionDePeticiones('u1')).toBe('usuarios/u1/peticiones');
    expect(rutaDeUnaPeticion('u1', 'p1')).toBe('usuarios/u1/peticiones/p1');
    expect(coleccionDeTrozos('u1', 'p1')).toBe('usuarios/u1/peticiones/p1/trozos');
    expect(rutaDeUnTrozoDeUnaPeticion('u1', 'p1', 2)).toBe('usuarios/u1/peticiones/p1/trozos/2');
    expect(esUnTrozoDeUnaPeticion('usuarios/u1/peticiones/p1/trozos/0')).toBe(true);
    expect(esUnTrozoDeUnaPeticion('usuarios/u1/peticiones/p1')).toBe(false);
  });
});
