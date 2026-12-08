import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ESQUEMA_DE_LOS_NOMBRES,
  ESQUEMA_DEL_CONTENIDO,
} from '../../../../src/infraestructura/mate/esquema-del-contenido.ts';
import {
  aprobado,
  bloqueDeLaEntrada,
  CATALOGO_DE_PRUEBA,
  crear,
  despuesDe,
  enCarpeta,
  ENTREGA,
  leer,
  pegaDeRedaccion,
  peticionDeNombres,
  peticionPdf,
  peticionTexto,
  RESPUESTA_BUENA,
  temporalesDelAdaptador,
  usarCarpetaDePrueba,
} from './claude-code-de-prueba.ts';

// La petición a la IA con nombre e icono en el adaptador de `ClaudeCode`: el catálogo viaja en cada redacción
// (@MATE-10.3, O2) y una `PeticionDeNombres` se lanza sin documento y con su propio esquema (@MATE-10.7, O3).

usarCarpetaDePrueba();

describe('redactor.redactar con una petición de redacción: el catálogo de iconos', () => {
  it('@MATE-10.3 la entrada es la petición, una línea en blanco y el JSON con documento, fichero, texto, páginas, aprobado y catálogo', async () => {
    await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar(peticionPdf);
    const { catalogoDeIconos } = peticionPdf;
    expect(bloqueDeLaEntrada()).toEqual({
      documento: 'apuntes.pdf',
      fichero: 'documento.pdf',
      texto: 'documento.txt',
      paginas: { desde: 11, hasta: 12 },
      aprobado,
      catalogoDeIconos,
    });
  });

  it('@MATE-10.3 el bloque JSON de la entrada lleva el catálogo de iconos, con un texto', async () => {
    await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar(peticionTexto);
    const bloque = bloqueDeLaEntrada();
    expect(bloque['catalogoDeIconos']).toEqual(CATALOGO_DE_PRUEBA);
    expect(bloque['documento']).toBe('https://ejemplo.org/pagina');
    expect(bloque['fichero']).toBe('documento.txt');
  });

  it('@MATE-10.3 el esquema es el del contenido', async () => {
    await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar(peticionPdf);
    expect(JSON.parse(despuesDe('--json-schema') ?? '')).toEqual(ESQUEMA_DEL_CONTENIDO);
  });
});

describe('redactor.redactar con una PeticionDeNombres', () => {
  it('@MATE-10.7 no escribe ningún fichero: la carpeta de trabajo está vacía al lanzar el programa', async () => {
    await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar(peticionDeNombres);
    expect(leer('listado.txt')).toBe('');
    expect(() => readFileSync(enCarpeta('copia-pdf.bin'))).toThrow();
    expect(() => readFileSync(enCarpeta('copia-txt.bin'))).toThrow();
  });

  it('@MATE-10.7 el bloque JSON lleva solo `nombresDe` y `catalogoDeIconos`, detrás del texto de la petición', async () => {
    await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar(peticionDeNombres);
    const bloque = bloqueDeLaEntrada();
    expect(bloque).toEqual({ nombresDe: peticionDeNombres.nombresDe, catalogoDeIconos: CATALOGO_DE_PRUEBA });
    for (const clave of ['documento', 'aprobado', 'fichero']) expect(clave in bloque).toBe(false);
  });

  it('@MATE-10.7 el argumento `--json-schema` es el esquema de los nombres', async () => {
    await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar(peticionDeNombres);
    expect(JSON.parse(despuesDe('--json-schema') ?? '')).toEqual(ESQUEMA_DE_LOS_NOMBRES);
  });

  it('@MATE-10.7 el resto sigue igual: modelo, esfuerzo y `structured_output` de la respuesta', async () => {
    const entrega = await crear(pegaDeRedaccion(RESPUESTA_BUENA)).redactor.redactar(peticionDeNombres);
    expect(entrega).toEqual(ENTREGA);
    expect(['--model', '--effort'].map(despuesDe)).toEqual(['opus', 'low']);
  });

  it('@MATE-10.7 rechaza sin la salida en bruto y borra la carpeta temporal si el programa falla', async () => {
    const claude = crear(pegaDeRedaccion('{"is_error":true}'));
    await expect(claude.redactor.redactar(peticionDeNombres)).rejects.toThrow('Claude Code avisó de un error');
    expect(temporalesDelAdaptador()).toEqual([]);
  });
});
