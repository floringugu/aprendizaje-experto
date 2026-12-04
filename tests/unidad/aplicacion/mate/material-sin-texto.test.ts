import { describe, expect, it } from 'vitest';
import { documentosDelMaterial } from '../../../../src/aplicacion/mate/material-guardado.ts';
import { anadirMaterial } from '../../../../src/aplicacion/mate/material.ts';
import type { LibreOffice, Web } from '../../../../src/aplicacion/comun/puertos.ts';
import type { Resultado } from '../../../../src/aplicacion/comun/resultado.ts';
import { pdfDePrueba } from '../../../aceptacion/soporte/pdf.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';

// Páginas sin texto al añadir material (@MATE-1.6 a @MATE-1.9). Los casos del alta con texto están en material.test.ts.

const DOMINIO = 'ficticio';
const URL_TEMA3 = 'https://ejemplo.org/tema3';
const HTML_TEMA3 = '<html><body><h1>Tema 3</h1><p>El paso P1 va antes que el paso P2.</p></body></html>';
const HTML_SOLO_IMAGENES = '<html><body><img src="grafico.png"><p> </p></body></html>';
const MOTIVO_DE_IMAGENES = /im[aá]genes/i;

function bytesDe(texto: string): Uint8Array {
  return new Uint8Array(Buffer.from(texto, 'utf8'));
}

/** Ficheros en memoria, un LibreOffice que convierte siempre en `convertido` y una web que sirve `URL_TEMA3`. */
function entorno(
  externos: { readonly convertido?: Uint8Array; readonly web?: { tipo: string; bytes: Uint8Array } } = {},
) {
  const memoria = ficherosEnMemoria();
  const libreOffice: LibreOffice = {
    instalado: () => Promise.resolve(externos.convertido !== undefined),
    convertirAPdf: () => Promise.resolve(externos.convertido ?? new Uint8Array()),
  };
  const web: Web = {
    descargar: (url) =>
      Promise.resolve(
        externos.web !== undefined && url === URL_TEMA3
          ? { tipoContenido: externos.web.tipo, bytes: externos.web.bytes }
          : undefined,
      ),
  };
  return { ...memoria, externos: { ficheros: memoria.ficheros, libreOffice, web } };
}

type Entorno = ReturnType<typeof entorno>;

function anadirFichero(mesa: Entorno, nombre: string, bytes: Uint8Array) {
  return anadirMaterial(mesa.externos, { dominio: DOMINIO, nombre, bytes });
}

function documentos(mesa: Entorno): readonly string[] {
  return documentosDelMaterial(mesa.ficheros, DOMINIO);
}

/** Si alguno de los ficheros guardados tiene exactamente estos bytes, sea cual sea su ruta. */
function seGuardo(mesa: Entorno, bytes: Uint8Array): boolean {
  return [...mesa.contenidos.values()].some((guardado) => Buffer.from(guardado).equals(bytes));
}

/** El motivo del rechazo, que es lo que lee la persona; con un resultado aceptado, el test falla. */
function motivoDe(resultado: Resultado<unknown>): string {
  if (resultado.ok) {
    throw new Error('Se esperaba un rechazo y se aceptó');
  }
  return resultado.motivo;
}

/** Un rechazo por `documento_sin_texto` no deja nada: ningún fichero escrito y nada en la lista. */
function comprobarRechazoSinTexto(resultado: Resultado<unknown>, mesa: Entorno): void {
  expect(resultado).toMatchObject({ ok: false, causa: 'documento_sin_texto' });
  expect(resultado).not.toHaveProperty('campo');
  expect(mesa.contenidos.size).toBe(0);
  expect(documentos(mesa)).toEqual([]);
}

describe('anadirMaterial: páginas sin texto de un fichero', () => {
  it.each(['escaneado.pdf', 'ESCANEADO.PDF'])(
    '@MATE-1.6 %s, con 3 páginas sin texto, se rechaza y se dice que no se leen imágenes',
    async (nombre) => {
      const mesa = entorno();

      const resultado = await anadirFichero(mesa, nombre, pdfDePrueba([[], [], []]));

      comprobarRechazoSinTexto(resultado, mesa);
      expect(motivoDe(resultado)).toMatch(MOTIVO_DE_IMAGENES);
    },
  );

  it('@MATE-1.6 un PPTX cuyo PDF convertido no tiene texto se rechaza y no guarda ni el original', async () => {
    const mesa = entorno({ convertido: pdfDePrueba([[], [], []]) });

    const resultado = await anadirFichero(mesa, 'diapositivas.pptx', bytesDe('contenido'));

    comprobarRechazoSinTexto(resultado, mesa);
    expect(motivoDe(resultado)).toMatch(MOTIVO_DE_IMAGENES);
  });

  it('@MATE-1.6 las páginas con solo espacios cuentan como sin texto: si son todas, se rechaza', async () => {
    const mesa = entorno();

    const resultado = await anadirFichero(mesa, 'blancas.pdf', pdfDePrueba([[' '], ['   ', ' '], []]));

    comprobarRechazoSinTexto(resultado, mesa);
  });

  it.each([
    ['solo la 2', [['Uno'], [], ['Tres'], ['Cuatro'], ['Cinco']], [2]],
    ['la 2 y la 4', [['Uno'], [], ['Tres'], [], ['Cinco']], [2, 4]],
    ['solo la 2, que tiene espacios', [['Uno'], [' ', '  '], ['Tres'], ['Cuatro'], ['Cinco']], [2]],
  ])(
    '@MATE-1.7 un PDF de 5 páginas con sin texto %s se añade y devuelve cuáles son',
    async (_caso, paginas, sinTexto) => {
      const mesa = entorno();
      const pdf = pdfDePrueba(paginas);

      const resultado = await anadirFichero(mesa, 'mixto.pdf', pdf);

      expect(resultado).toEqual({ ok: true, valor: { paginasSinTexto: sinTexto } });
      expect(documentos(mesa)).toEqual(['mixto.pdf']);
      expect(seGuardo(mesa, pdf)).toBe(true);
    },
  );

  it('@MATE-1.8 una página que solo dice «3» tiene texto: no se avisa de ninguna', async () => {
    const mesa = entorno();
    const pdf = pdfDePrueba([['Uno'], ['Dos'], ['3'], ['Cuatro'], ['Cinco']]);

    const resultado = await anadirFichero(mesa, 'mixto.pdf', pdf);

    expect(resultado).toEqual({ ok: true, valor: { paginasSinTexto: [] } });
    expect(documentos(mesa)).toEqual(['mixto.pdf']);
  });
});

describe('anadirMaterial: páginas sin texto de una URL', () => {
  function anadirUrl(mesa: Entorno) {
    return anadirMaterial(mesa.externos, { dominio: DOMINIO, url: URL_TEMA3 });
  }

  it('@MATE-1.9 una página web sin texto se rechaza y se dice que la página no tiene texto', async () => {
    const mesa = entorno({ web: { tipo: 'text/html; charset=utf-8', bytes: bytesDe(HTML_SOLO_IMAGENES) } });

    const resultado = await anadirUrl(mesa);

    comprobarRechazoSinTexto(resultado, mesa);
    expect(motivoDe(resultado)).toMatch(/la página no tiene texto/i);
    expect(motivoDe(resultado)).not.toMatch(MOTIVO_DE_IMAGENES);
  });

  it('@MATE-1.9 una página web con texto se añade y no avisa de ninguna página sin texto', async () => {
    const mesa = entorno({ web: { tipo: 'text/html', bytes: bytesDe(HTML_TEMA3) } });

    expect(await anadirUrl(mesa)).toEqual({ ok: true, valor: { paginasSinTexto: [] } });
  });

  it('@MATE-1.6 una URL que sirve un PDF sin texto en ninguna página se rechaza con el motivo de los documentos', async () => {
    const mesa = entorno({ web: { tipo: 'application/pdf', bytes: pdfDePrueba([[], []]) } });

    const resultado = await anadirUrl(mesa);

    comprobarRechazoSinTexto(resultado, mesa);
    expect(motivoDe(resultado)).toMatch(MOTIVO_DE_IMAGENES);
  });

  it('@MATE-1.7 una URL que sirve un PDF con la página 2 sin texto se añade y devuelve esa página', async () => {
    const copia = pdfDePrueba([['Uno'], [], ['Tres']]);
    const mesa = entorno({ web: { tipo: 'application/pdf', bytes: copia } });

    const resultado = await anadirUrl(mesa);

    expect(resultado).toEqual({ ok: true, valor: { paginasSinTexto: [2] } });
    expect(documentos(mesa)).toEqual([URL_TEMA3]);
    expect(seGuardo(mesa, copia)).toBe(true);
  });
});
