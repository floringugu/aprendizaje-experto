import { existsSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cortarPdf } from '../../../../src/aplicacion/mate/paginas-pdf.ts';
import type { TrozoDePaginas } from '../../../../src/aplicacion/mate/trozos-de-paginas.ts';
import { textoDelPdf } from '../../../../src/aplicacion/mate/texto-pdf.ts';
import { pdfDePrueba } from '../../../aceptacion/soporte/pdf.ts';

// Los casos usan los pdfseparate y pdfunite de Poppler de verdad; solo los de «falta Poppler» cambian el PATH.

const CINCO_PAGINAS = pdfDePrueba(Array.from({ length: 5 }, (_, n) => [`Texto de la página ${String(n + 1)}`]));

/** Las páginas del PDF; si no se puede leer, el test falla con el motivo. */
async function paginasDe(pdf: Uint8Array): Promise<readonly string[]> {
  const resultado = await textoDelPdf(pdf);
  if (!resultado.ok) {
    throw new Error(`Se esperaban las páginas y se rechazó: ${resultado.motivo}`);
  }
  return resultado.valor;
}

/** El PDF cortado; si se rechaza, el test falla con el motivo. */
async function cortado(pdf: Uint8Array, total: number, trozo: TrozoDePaginas): Promise<Uint8Array> {
  const resultado = await cortarPdf(pdf, total, trozo);
  if (!resultado.ok) {
    throw new Error(`Se esperaba el PDF cortado y se rechazó: ${resultado.motivo}`);
  }
  return resultado.valor;
}

/** La ruta de un programa del PATH de verdad, para enlazarlo en una carpeta que solo lleve algunos. */
function rutaDelPrograma(nombre: string): string {
  const carpetas = (process.env['PATH'] ?? '').split(delimiter);
  const ruta = carpetas.map((carpeta) => join(carpeta, nombre)).find((candidata) => existsSync(candidata));
  if (ruta === undefined) {
    throw new Error(`No está instalado ${nombre}`);
  }
  return ruta;
}

describe('cortarPdf', () => {
  const carpetasDePrueba: string[] = [];

  /** Una carpeta propia de prueba, que se borra al acabar el test. */
  function carpetaNueva(prefijo: string): string {
    const carpeta = mkdtempSync(join(tmpdir(), prefijo));
    carpetasDePrueba.push(carpeta);
    return carpeta;
  }

  /** Un PATH que solo tiene esos programas de Poppler (los de verdad, enlazados). */
  function soloConProgramas(...nombres: readonly string[]): void {
    const carpeta = carpetaNueva('poppler-parcial-');
    for (const nombre of nombres) {
      symlinkSync(rutaDelPrograma(nombre), join(carpeta, nombre));
    }
    vi.stubEnv('PATH', carpeta);
  }

  /** Las carpetas temporales que deja `cortarPdf` en la de este test. */
  function carpetasDeCorte(temporal: string): string[] {
    return readdirSync(temporal).filter((nombre) => nombre.startsWith('paginas-pdf-'));
  }

  let temporal = '';

  beforeEach(() => {
    // `tmpdir()` lee TMPDIR en cada llamada: así el recuento no se mezcla con otros tests ni con otros programas.
    temporal = carpetaNueva('temporal-de-prueba-');
    vi.stubEnv('TMPDIR', temporal);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    for (const carpeta of carpetasDePrueba.splice(0)) {
      rmSync(carpeta, { recursive: true, force: true });
    }
  });

  it('@MATE-2.19 el trozo que es el documento entero devuelve los mismos bytes, sin llamar a Poppler', async () => {
    vi.stubEnv('PATH', carpetaNueva('sin-poppler-'));

    const resultado = await cortarPdf(CINCO_PAGINAS, 5, { desde: 1, hasta: 5 });

    expect(resultado.ok && resultado.valor).toBe(CINCO_PAGINAS);
    expect(carpetasDeCorte(temporal)).toEqual([]);
  });

  it('@MATE-2.20 un trozo en medio deja solo esas páginas, en orden', async () => {
    const trozo = await cortado(CINCO_PAGINAS, 5, { desde: 2, hasta: 3 });

    expect(await paginasDe(trozo)).toEqual(['Texto de la página 2', 'Texto de la página 3']);
  });

  it('@MATE-2.20 un trozo de una sola página funciona sin pdfunite', async () => {
    soloConProgramas('pdfseparate', 'pdftotext');

    const trozo = await cortado(CINCO_PAGINAS, 5, { desde: 4, hasta: 4 });

    expect(await paginasDe(trozo)).toEqual(['Texto de la página 4']);
  });

  it('@MATE-2.20 un trozo que empieza en la primera página y no llega a la última', async () => {
    const trozo = await cortado(CINCO_PAGINAS, 5, { desde: 1, hasta: 2 });

    expect(await paginasDe(trozo)).toEqual(['Texto de la página 1', 'Texto de la página 2']);
  });

  it('@MATE-2.20 un trozo que acaba en la última página y no empieza en la primera', async () => {
    const trozo = await cortado(CINCO_PAGINAS, 5, { desde: 4, hasta: 5 });

    expect(await paginasDe(trozo)).toEqual(['Texto de la página 4', 'Texto de la página 5']);
  });

  it('@MATE-2.20 la primera página sola y la última sola', async () => {
    expect(await paginasDe(await cortado(CINCO_PAGINAS, 5, { desde: 1, hasta: 1 }))).toEqual(['Texto de la página 1']);
    expect(await paginasDe(await cortado(CINCO_PAGINAS, 5, { desde: 5, hasta: 5 }))).toEqual(['Texto de la página 5']);
  });

  it('el PDF cortado se puede cortar otra vez: sus páginas se cuentan desde 1', async () => {
    const primero = await cortado(CINCO_PAGINAS, 5, { desde: 2, hasta: 4 });

    expect(await paginasDe(await cortado(primero, 3, { desde: 2, hasta: 3 }))).toEqual([
      'Texto de la página 3',
      'Texto de la página 4',
    ]);
  });

  it('unos bytes que no son un PDF se rechazan con pdf_ilegible y su motivo', async () => {
    const resultado = await cortarPdf(new Uint8Array(Buffer.from('esto no es un PDF')), 5, { desde: 2, hasta: 3 });

    expect(resultado).toMatchObject({ ok: false, causa: 'pdf_ilegible' });
    expect(resultado.ok ? '' : resultado.motivo).toMatch(/^No se ha podido leer el PDF/);
  });

  it('sin pdfseparate instalado se rechaza con falta_poppler y su motivo', async () => {
    vi.stubEnv('PATH', carpetaNueva('sin-poppler-'));

    const resultado = await cortarPdf(CINCO_PAGINAS, 5, { desde: 2, hasta: 3 });

    expect(resultado).toMatchObject({ ok: false, causa: 'falta_poppler' });
    expect(resultado.ok ? '' : resultado.motivo).toMatch(/^Falta instalar Poppler/);
  });

  it('con pdfseparate pero sin pdfunite, un trozo de varias páginas se rechaza con falta_poppler', async () => {
    soloConProgramas('pdfseparate');

    const resultado = await cortarPdf(CINCO_PAGINAS, 5, { desde: 2, hasta: 3 });

    expect(resultado).toMatchObject({ ok: false, causa: 'falta_poppler' });
    expect(resultado.ok ? '' : resultado.motivo).toMatch(/^Falta instalar Poppler/);
  });

  it('la carpeta temporal se borra cuando el corte sale bien', async () => {
    await cortado(CINCO_PAGINAS, 5, { desde: 2, hasta: 3 });

    expect(carpetasDeCorte(temporal)).toEqual([]);
  });

  it('la carpeta temporal se borra cuando el corte falla', async () => {
    await cortarPdf(new Uint8Array(Buffer.from('esto no es un PDF')), 5, { desde: 2, hasta: 3 });

    expect(carpetasDeCorte(temporal)).toEqual([]);
  });
});
