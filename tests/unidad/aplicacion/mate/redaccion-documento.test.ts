import { describe, expect, it } from 'vitest';
import { guardarDocumento, lecturaDelDocumento } from '../../../../src/aplicacion/mate/material-guardado.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import {
  BYTES_DEL_PDF,
  conPdfEnElMaterial,
  DOCUMENTO,
  DOMINIO,
  ficherosQueApuntan,
  URL_TEMA3,
} from './redaccion-fabricas.ts';

// `lecturaDelDocumento`: lo que leerá la IA de un documento (su PDF o, de una página web, su texto) del material (MATE-2).

const BYTES_DEL_CONVERTIDO = new Uint8Array([9, 8, 7]);
const BYTES_DE_LA_COPIA = new Uint8Array([5, 6]);

/** Un material en memoria, con ficheros que apuntan lo que se escribe: un rechazo no debe escribir nada. */
function entorno() {
  const memoria = ficherosEnMemoria();
  const material = ficherosQueApuntan(memoria.ficheros);
  // `base` guarda sin apuntar (el material se prepara con él); `ficheros` es el que se le pasa al caso.
  return { base: memoria.ficheros, contenidos: memoria.contenidos, ...material };
}

describe('lecturaDelDocumento: lo que acepta', () => {
  it('@MATE-1.1 un PDF añadido da los bytes del original', () => {
    const { base, ficheros, escrituras } = entorno();
    conPdfEnElMaterial(base);

    expect(lecturaDelDocumento(ficheros, DOMINIO, DOCUMENTO)).toStrictEqual({
      ok: true,
      valor: { pdf: BYTES_DEL_PDF },
    });
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-1.2 un PPTX da los bytes del PDF que sacó LibreOffice, no los del original', () => {
    const { base, ficheros } = entorno();
    const bytes = new Uint8Array([0, 0, 0]);
    guardarDocumento(base, DOMINIO, {
      nombre: 'clase2.pptx',
      bytes,
      pdfConvertido: BYTES_DEL_CONVERTIDO,
      paginas: ['d1'],
    });

    expect(lecturaDelDocumento(ficheros, DOMINIO, 'clase2.pptx')).toStrictEqual({
      ok: true,
      valor: { pdf: BYTES_DEL_CONVERTIDO },
    });
  });

  it('@MATE-1.5 una URL que sirve un PDF se busca por la URL y da la copia descargada', () => {
    const { base, ficheros } = entorno();
    guardarDocumento(base, DOMINIO, { url: URL_TEMA3, copia: BYTES_DE_LA_COPIA, formato: 'pdf', paginas: ['t'] });

    expect(lecturaDelDocumento(ficheros, DOMINIO, URL_TEMA3)).toStrictEqual({
      ok: true,
      valor: { pdf: BYTES_DE_LA_COPIA },
    });
  });

  it('@MATE-2.15 una página web da su texto, las páginas unidas con salto de línea, y ningún PDF', () => {
    const { base, ficheros, escrituras } = entorno();
    guardarDocumento(base, DOMINIO, {
      url: URL_TEMA3,
      copia: BYTES_DE_LA_COPIA,
      formato: 'html',
      paginas: ['El paso P1 va antes que el paso P2.', 'Otra línea.'],
    });

    const resultado = lecturaDelDocumento(ficheros, DOMINIO, URL_TEMA3);

    expect(resultado).toStrictEqual({ ok: true, valor: { texto: 'El paso P1 va antes que el paso P2.\nOtra línea.' } });
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-2.15 un PDF da el PDF y no su texto, aunque el texto esté guardado', () => {
    const { base, ficheros } = entorno();
    conPdfEnElMaterial(base);

    const resultado = lecturaDelDocumento(ficheros, DOMINIO, DOCUMENTO);

    expect(resultado).toStrictEqual({ ok: true, valor: { pdf: BYTES_DEL_PDF } });
  });

  it('@MATE-1.1 con varios documentos, da el PDF del que se pide', () => {
    const { base, ficheros } = entorno();
    conPdfEnElMaterial(base, 'otro.pdf', BYTES_DE_LA_COPIA);
    conPdfEnElMaterial(base);

    expect(lecturaDelDocumento(ficheros, DOMINIO, DOCUMENTO)).toStrictEqual({
      ok: true,
      valor: { pdf: BYTES_DEL_PDF },
    });
    expect(lecturaDelDocumento(ficheros, DOMINIO, 'otro.pdf')).toStrictEqual({
      ok: true,
      valor: { pdf: BYTES_DE_LA_COPIA },
    });
  });
});

describe('lecturaDelDocumento: lo que rechaza, sin escribir nada', () => {
  it('@MATE-1.1 sin material, rechaza con «documento_no_encontrado» y el nombre del documento en el motivo', () => {
    const { ficheros, escrituras } = entorno();

    expect(lecturaDelDocumento(ficheros, DOMINIO, 'tema9.pdf')).toStrictEqual({
      ok: false,
      causa: 'documento_no_encontrado',
      motivo: 'No hay ningún documento «tema9.pdf» en el material.',
    });
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-1.1 un documento que no está en el índice, aunque haya otros, rechaza con «documento_no_encontrado»', () => {
    const { base, ficheros, escrituras } = entorno();
    conPdfEnElMaterial(base);

    const resultado = lecturaDelDocumento(ficheros, DOMINIO, 'tema9.pdf');

    expect(resultado).toMatchObject({ ok: false, causa: 'documento_no_encontrado' });
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-1.1 el documento se busca con su nombre exacto: otra mayúscula es otro documento', () => {
    const { base, ficheros } = entorno();
    conPdfEnElMaterial(base);

    expect(lecturaDelDocumento(ficheros, DOMINIO, 'APUNTES.PDF')).toMatchObject({
      ok: false,
      causa: 'documento_no_encontrado',
    });
  });

  it('@MATE-1.1 el material de otro dominio no cuenta', () => {
    const { base, ficheros } = entorno();
    conPdfEnElMaterial(base);

    expect(lecturaDelDocumento(ficheros, 'otro', DOCUMENTO)).toMatchObject({
      ok: false,
      causa: 'documento_no_encontrado',
    });
  });

  it('@MATE-1.1 un documento del índice cuyo PDF ya no está rechaza con «documento_no_encontrado»', () => {
    const { base, contenidos, ficheros, escrituras } = entorno();
    conPdfEnElMaterial(base);
    contenidos.delete(`material/${DOMINIO}/originales/${DOCUMENTO}`);

    const resultado = lecturaDelDocumento(ficheros, DOMINIO, DOCUMENTO);

    expect(resultado).toMatchObject({ ok: false, causa: 'documento_no_encontrado' });
    expect(resultado).toMatchObject({
      motivo: `El PDF de «${DOCUMENTO}» ya no está en el material: vuelve a añadirlo.`,
    });
    expect(resultado.ok ? '' : resultado.motivo).toContain('«apuntes.pdf»');
    expect(escrituras).toStrictEqual([]);
  });

  it('@MATE-2.15 una URL guardada como página web rechaza con «documento_no_encontrado» si su texto ya no está', () => {
    const { base, contenidos, ficheros, escrituras } = entorno();
    guardarDocumento(base, DOMINIO, { url: URL_TEMA3, copia: BYTES_DE_LA_COPIA, formato: 'html', paginas: ['t'] });
    contenidos.delete(`material/${DOMINIO}/web-1.texto.json`);

    const resultado = lecturaDelDocumento(ficheros, DOMINIO, URL_TEMA3);

    expect(resultado).toMatchObject({
      motivo: `El texto de «${URL_TEMA3}» ya no está en el material: vuelve a añadirlo.`,
    });
    expect(resultado.ok ? '' : resultado.motivo).toContain(`«${URL_TEMA3}»`);
    expect(escrituras).toStrictEqual([]);
  });
});
