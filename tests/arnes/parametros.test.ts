import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { leerParametros, validarParametros } from '../../scripts/arnes/comun/parametros.ts';
import { directorioTemporal, escribirFicheros } from './temporal.ts';

const SECCIONES = new Set(['2.3', '3', '4']);

const VALIDO = {
  descripcion: 'Acierto mínimo para dar un objetivo por dominado.',
  valor: 0.85,
  seccion: ['4', '3'],
  nivel_evidencia: 'bien establecido',
  extrapolacion: true,
  nota: 'La cifra exacta es de la sección 4, que la declara extrapolación.',
};

function problemas(parametro: unknown): string[] {
  return validarParametros({ umbral: parametro }, SECCIONES);
}

describe('validarParametros', () => {
  it('acepta un parámetro completo', () => {
    expect(problemas(VALIDO)).toEqual([]);
    expect(problemas({ ...VALIDO, extrapolacion: false, nota: undefined })).toEqual([]);
  });

  it('exige que cada fichero sea un objeto, y nombra el fichero de cada parámetro', () => {
    expect(validarParametros({ umbral: [], otro: VALIDO, tercero: 'x' }, SECCIONES)).toEqual([
      'config/parametros/umbral.json: debe ser un objeto con descripcion, valor, seccion, nivel_evidencia y extrapolacion.',
      'config/parametros/tercero.json: debe ser un objeto con descripcion, valor, seccion, nivel_evidencia y extrapolacion.',
    ]);
  });

  it('exige descripción, valor y la marca de extrapolación', () => {
    expect(problemas({ seccion: ['4'], nivel_evidencia: 'prometedor' })).toEqual([
      'config/parametros/umbral.json: falta «descripcion» (qué controla el parámetro).',
      'config/parametros/umbral.json: falta «valor».',
      'config/parametros/umbral.json: «extrapolacion» debe ser true o false.',
    ]);
  });

  it('rechaza campos desconocidos y secciones que el informe no tiene', () => {
    expect(problemas({ ...VALIDO, fuente: 'blog', seccion: ['4', '9'] })).toEqual([
      'config/parametros/umbral.json: campo desconocido «fuente». Los permitidos son: descripcion, valor, seccion, nivel_evidencia, extrapolacion, nota.',
      'config/parametros/umbral.json: la sección «9» no existe en docs/investigacion.md.',
    ]);
    expect(problemas({ ...VALIDO, seccion: [] })).toHaveLength(1);
  });

  it('solo acepta los niveles de evidencia del informe', () => {
    expect(problemas({ ...VALIDO, nivel_evidencia: 'probado' })[0]).toMatch(/«nivel_evidencia» debe ser uno de/);
  });

  it('una extrapolación del autor se marca como extrapolación y lleva nota', () => {
    expect(problemas({ ...VALIDO, nivel_evidencia: 'extrapolación del autor', extrapolacion: false })).toEqual([
      'config/parametros/umbral.json: un valor con nivel «extrapolación del autor» debe tener "extrapolacion": true.',
    ]);
    expect(problemas({ ...VALIDO, nota: ' ' })[0]).toMatch(/una extrapolación necesita «nota»/);
  });
});

describe('leerParametros', () => {
  function raizCon(ficheros: Readonly<Record<string, string>>): string {
    const raiz = directorioTemporal();
    escribirFicheros(raiz, ficheros);
    return raiz;
  }

  it('reúne un fichero por parámetro en un objeto, con la clave del nombre del fichero y en orden alfabético', () => {
    const raiz = raizCon({
      'config/parametros/umbral_dominio.json': JSON.stringify(VALIDO),
      'config/parametros/fase_intercalado.json': '{ "valor": "intermedio" }',
    });
    const parametros = leerParametros(raiz);
    expect(parametros).toEqual({ fase_intercalado: { valor: 'intermedio' }, umbral_dominio: VALIDO });
    expect(Object.keys(parametros)).toEqual(['fase_intercalado', 'umbral_dominio']);
  });

  it('sin la carpeta, o con la carpeta vacía, no hay parámetros', () => {
    const raiz = directorioTemporal();
    expect(leerParametros(raiz)).toEqual({});
    mkdirSync(path.join(raiz, 'config/parametros'), { recursive: true });
    expect(leerParametros(raiz)).toEqual({});
  });

  it('falla nombrando el fichero si uno no es JSON', () => {
    const raiz = raizCon({ 'config/parametros/umbral.json': '{ "valor": 0,85 }' });
    expect(() => leerParametros(raiz)).toThrow(/^config\/parametros\/umbral\.json no es JSON válido: /);
  });

  it('falla nombrando el fichero si la carpeta tiene algo que no es un .json', () => {
    const raiz = raizCon({ 'config/parametros/umbral.json': '{}', 'config/parametros/LEEME.md': '' });
    expect(() => leerParametros(raiz)).toThrow(
      'config/parametros/LEEME.md sobra: la carpeta solo tiene un <clave>.json por parámetro.',
    );
  });
});
