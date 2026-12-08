import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Dependencias } from '../../../../src/aplicacion/comun/dependencias.ts';
import { apuntarRedactado, guardarDocumento } from '../../../../src/aplicacion/mate/material-guardado.ts';
import {
  documentosDeMaterial,
  lecturaParaRedactar,
  type DocumentoYTrozo,
} from '../../../../src/aplicacion/mate/paginas-a-redactar.ts';
import { textoDelPdf } from '../../../../src/aplicacion/mate/texto-pdf.ts';
import { pdfDePrueba } from '../../../aceptacion/soporte/pdf.ts';
import { ficherosEnMemoria } from '../comun/ficheros-en-memoria.ts';
import { DOMINIO, PARAMETROS_DE_NOMBRE, URL_TEMA3 } from './redaccion-fabricas.ts';

type Externos = Pick<Dependencias, 'ficheros' | 'leerParametros'>;

// Los tests de la lectura usan el Poppler de verdad para cortar; el de «sin Poppler» deja el PATH vacío para comprobar que
// un rechazo no llega a cortar nada.

/** El texto de cada página de un PDF de prueba: distinto en cada una. */
const textosDe = (cuantas: number): string[] =>
  Array.from({ length: cuantas }, (_, n) => `Texto de la página ${String(n + 1)}`);

/** Los externos con un material vacío; `ficheros` es el de memoria, para preparar el material. */
function entorno() {
  const memoria = ficherosEnMemoria();
  const externos: Externos = { ficheros: memoria.ficheros, leerParametros: () => PARAMETROS_DE_NOMBRE };
  return { ficheros: memoria.ficheros, externos };
}

/** Da de alta `nombre` como un PDF de verdad de `cuantas` páginas, cada una con su texto; da sus bytes. */
function conPdf(entornoDePrueba: ReturnType<typeof entorno>, nombre: string, cuantas: number): Uint8Array {
  const textos = textosDe(cuantas);
  const bytes = pdfDePrueba(textos.map((texto) => [texto]));
  guardarDocumento(entornoDePrueba.ficheros, DOMINIO, { nombre, bytes, paginas: textos });
  return bytes;
}

function peticion(documento: string, trozo: { desde?: number; hasta?: number } = {}): DocumentoYTrozo {
  return { dominio: DOMINIO, documento, ...trozo };
}

describe('lecturaParaRedactar', () => {
  const carpetasVacias: string[] = [];

  /** Un PATH sin ningún programa: cortar un PDF daría `falta_poppler`, así que un resultado distinto es que no se cortó. */
  function sinPoppler(): void {
    const carpeta = mkdtempSync(join(tmpdir(), 'sin-poppler-'));
    carpetasVacias.push(carpeta);
    vi.stubEnv('PATH', carpeta);
  }

  beforeEach(() => {
    sinPoppler();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    for (const carpeta of carpetasVacias.splice(0)) {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });

  /** Con Poppler de verdad, para los casos que cortan. */
  function conPoppler(): void {
    vi.unstubAllEnvs();
  }

  it('@MATE-2.19 un documento que no está se rechaza con documento_no_encontrado, sin cortar nada', async () => {
    const { externos } = entorno();

    const resultado = await lecturaParaRedactar(externos, peticion('no-esta.pdf', { desde: 1, hasta: 5 }));

    expect(resultado).toMatchObject({ ok: false, causa: 'documento_no_encontrado' });
  });

  it('@MATE-2.15 una página web da su texto, sin trozo ni PDF, y `desde` y `hasta` no cuentan', async () => {
    const { externos, ficheros } = entorno();
    guardarDocumento(ficheros, DOMINIO, {
      url: URL_TEMA3,
      copia: new Uint8Array([1]),
      formato: 'html',
      paginas: ['La primera línea.\nLa segunda línea.'],
    });

    const resultado = await lecturaParaRedactar(externos, peticion(URL_TEMA3, { desde: 7, hasta: 99 }));

    expect(resultado).toStrictEqual({
      ok: true,
      valor: { lectura: { texto: 'La primera línea.\nLa segunda línea.' } },
    });
  });

  it('@MATE-2.15 las páginas de una página web se unen con un salto de línea', async () => {
    const { externos, ficheros } = entorno();
    guardarDocumento(ficheros, DOMINIO, {
      url: URL_TEMA3,
      copia: new Uint8Array([1]),
      formato: 'html',
      paginas: ['uno', 'dos'],
    });

    const resultado = await lecturaParaRedactar(externos, peticion(URL_TEMA3));

    expect(resultado).toStrictEqual({ ok: true, valor: { lectura: { texto: 'uno\ndos' } } });
  });

  it('@MATE-2.19 un PDF de 20 páginas o menos, sin desde ni hasta, se lee entero, con los mismos bytes', async () => {
    const entornoDePrueba = entorno();
    const bytes = conPdf(entornoDePrueba, 'corto.pdf', 3);

    const resultado = await lecturaParaRedactar(entornoDePrueba.externos, peticion('corto.pdf'));

    expect(resultado).toStrictEqual({
      ok: true,
      valor: {
        lectura: {
          pdf: bytes,
          texto:
            '--- Página 1 ---\nTexto de la página 1\n\n--- Página 2 ---\nTexto de la página 2\n\n--- Página 3 ---\nTexto de la página 3',
          paginas: { desde: 1, hasta: 3 },
        },
        trozo: { desde: 1, hasta: 3 },
      },
    });
    // Los mismos bytes, no una copia: no se ha cortado nada.
    expect(resultado.ok && resultado.valor.lectura.pdf).toBe(bytes);
  });

  it('@MATE-2.21 un PDF largo sin elegir páginas se rechaza con el campo desde', async () => {
    const entornoDePrueba = entorno();
    conPdf(entornoDePrueba, 'largo.pdf', 45);

    const resultado = await lecturaParaRedactar(entornoDePrueba.externos, peticion('largo.pdf'));

    expect(resultado).toMatchObject({ ok: false, campo: 'desde' });
  });

  it('@MATE-2.20 un trozo de un PDF largo da el PDF solo con esas páginas y su texto numerado en el documento entero', async () => {
    conPoppler();
    const entornoDePrueba = entorno();
    conPdf(entornoDePrueba, 'largo.pdf', 45);

    const resultado = await lecturaParaRedactar(
      entornoDePrueba.externos,
      peticion('largo.pdf', { desde: 21, hasta: 30 }),
    );

    if (!resultado.ok || resultado.valor.lectura.pdf === undefined) {
      throw new Error('Se esperaba una lectura con PDF');
    }
    const { lectura, trozo } = resultado.valor;
    const paginas = await textoDelPdf(lectura.pdf);
    expect(paginas).toEqual({ ok: true, valor: textosDe(30).slice(20) });
    expect(lectura.texto.startsWith('--- Página 21 ---\nTexto de la página 21')).toBe(true);
    expect(lectura.texto.endsWith('--- Página 30 ---\nTexto de la página 30')).toBe(true);
    expect(lectura.paginas).toEqual({ desde: 21, hasta: 30 });
    expect(trozo).toEqual({ desde: 21, hasta: 30 });
  });

  it.each([
    { nombre: 'fuera del documento', trozo: { desde: 40, hasta: 50 }, campo: 'hasta' },
    { nombre: 'al revés', trozo: { desde: 30, hasta: 21 }, campo: 'desde' },
    { nombre: 'de más de 20 páginas', trozo: { desde: 1, hasta: 21 }, campo: 'hasta' },
    { nombre: 'con solo «desde»', trozo: { desde: 5 }, campo: 'hasta' },
  ])('@MATE-2.21 un trozo $nombre se rechaza con el campo $campo y no corta el PDF', async ({ trozo, campo }) => {
    const entornoDePrueba = entorno();
    conPdf(entornoDePrueba, 'largo.pdf', 45);
    const peticionDelTrozo = peticion('largo.pdf', trozo);

    const resultado = await lecturaParaRedactar(entornoDePrueba.externos, peticionDelTrozo);

    // Sin Poppler, cortar daría `falta_poppler` (sin `campo`): el rechazo es el del trozo, antes de cortar.
    expect(resultado).toMatchObject({ ok: false, campo });
    expect(resultado.ok ? undefined : resultado.causa).toBeUndefined();
  });

  it('un fallo al cortar el PDF se propaga', async () => {
    conPoppler();
    const { externos, ficheros } = entorno();
    guardarDocumento(ficheros, DOMINIO, {
      nombre: 'roto.pdf',
      bytes: new Uint8Array(Buffer.from('esto no es un PDF')),
      paginas: textosDe(45),
    });

    const resultado = await lecturaParaRedactar(externos, peticion('roto.pdf', { desde: 21, hasta: 30 }));

    expect(resultado).toMatchObject({ ok: false, causa: 'pdf_ilegible' });
  });

  it('un fallo de Poppler al cortar se propaga como falta_poppler', async () => {
    const entornoDePrueba = entorno();
    conPdf(entornoDePrueba, 'largo.pdf', 45);

    const resultado = await lecturaParaRedactar(
      entornoDePrueba.externos,
      peticion('largo.pdf', { desde: 21, hasta: 30 }),
    );

    expect(resultado).toMatchObject({ ok: false, causa: 'falta_poppler' });
  });
});

describe('documentosDeMaterial', () => {
  /** Da de alta un PDF de `cuantas` páginas; los bytes no se leen en estos tests. */
  function conPdfSinLeer(ficheros: Externos['ficheros'], nombre: string, cuantas: number): void {
    guardarDocumento(ficheros, DOMINIO, { nombre, bytes: new Uint8Array([1]), paginas: textosDe(cuantas) });
  }

  it('@MATE-2.25 un dominio no válido se rechaza con el campo dominio', () => {
    const { externos } = entorno();

    const resultado = documentosDeMaterial(externos, { dominio: '../fuera' });

    expect(resultado).toMatchObject({ ok: false, campo: 'dominio' });
  });

  it('@MATE-2.25 sin material da una lista vacía', () => {
    const { externos } = entorno();

    expect(documentosDeMaterial(externos, { dominio: DOMINIO })).toStrictEqual({ ok: true, valor: [] });
  });

  it('@MATE-2.25 un PDF de 20 páginas o menos y una página web van solo con su nombre', () => {
    const { externos, ficheros } = entorno();
    conPdfSinLeer(ficheros, 'corto.pdf', 20);
    guardarDocumento(ficheros, DOMINIO, {
      url: URL_TEMA3,
      copia: new Uint8Array([1]),
      formato: 'html',
      paginas: ['x'],
    });

    const resultado = documentosDeMaterial(externos, { dominio: DOMINIO });

    expect(resultado).toStrictEqual({ ok: true, valor: [{ documento: 'corto.pdf' }, { documento: URL_TEMA3 }] });
  });

  it('@MATE-2.25 un PDF de más de 20 páginas sin redactar da sus páginas y propone de la 1 a la 20', () => {
    const { externos, ficheros } = entorno();
    conPdfSinLeer(ficheros, 'largo.pdf', 45);

    const resultado = documentosDeMaterial(externos, { dominio: DOMINIO });

    expect(resultado).toStrictEqual({
      ok: true,
      valor: [{ documento: 'largo.pdf', paginas: 45, propuesto: { desde: 1, hasta: 20 } }],
    });
  });

  it('@MATE-2.26 con 1–20 y 31–50 redactadas, lo dice y propone la 21 a la 30', () => {
    const { externos, ficheros } = entorno();
    conPdfSinLeer(ficheros, 'largo.pdf', 60);
    apuntarRedactado(ficheros, { dominio: DOMINIO, documento: 'largo.pdf' }, { desde: 1, hasta: 20 });
    apuntarRedactado(ficheros, { dominio: DOMINIO, documento: 'largo.pdf' }, { desde: 31, hasta: 50 });

    const resultado = documentosDeMaterial(externos, { dominio: DOMINIO });

    expect(resultado).toStrictEqual({
      ok: true,
      valor: [{ documento: 'largo.pdf', paginas: 60, redactado: '1–20, 31–50', propuesto: { desde: 21, hasta: 30 } }],
    });
  });

  it('@MATE-2.25 los documentos van en el orden en que se añadieron', () => {
    const { externos, ficheros } = entorno();
    conPdfSinLeer(ficheros, 'b.pdf', 45);
    conPdfSinLeer(ficheros, 'a.pdf', 3);
    conPdfSinLeer(ficheros, 'c.pdf', 30);

    const resultado = documentosDeMaterial(externos, { dominio: DOMINIO });

    expect(resultado.ok && resultado.valor.map(({ documento }) => documento)).toEqual(['b.pdf', 'a.pdf', 'c.pdf']);
  });
});
