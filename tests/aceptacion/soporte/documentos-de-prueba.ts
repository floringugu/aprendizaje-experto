import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Aplicacion } from '../../../src/aplicacion/comun/aplicacion.ts';
import { aBytes } from './externos.ts';
import type { Externos } from './externos.ts';
import { paginasConHuecos, pdfDePrueba } from './pdf.ts';

// Los documentos de MATE-2.19 a 2.36: un PDF de tantas páginas como diga el escenario (o un PPTX, un DOCX o un PDF
// de una URL con ellas), y lo que se ve de un PDF que le llega a la IA, contado y leído con Poppler.

type Paginas = readonly (readonly string[])[];

/** Lo que usan estas utilidades del escenario; `Escenario` de escenario-material.ts lo cumple. */
export interface EscenarioConDocumentos {
  readonly dominio: string;
  readonly externos: Externos;
  readonly material: { readonly paginasDe: Map<string, Paginas> };
  aplicacion(): Aplicacion;
  prepararAsincrono(accion: () => Promise<void>): void;
}

const URL = /^https?:\/\//;

/** Las páginas de un documento de `total` páginas: «Página n.» y «Texto de la página n.», con `citada` en la que diga. */
export function paginasNumeradas(total: number, citada?: { readonly pagina: number; readonly frase: string }): Paginas {
  return paginasConHuecos(total, []).map((lineas, posicion) =>
    citada?.pagina === posicion + 1 ? [`Página ${String(citada.pagina)}.`, citada.frase] : lineas,
  );
}

/** Pone en el material el documento con las páginas que le dio el escenario, tal como las añadiría la persona. */
export async function anadirDocumento(actual: EscenarioConDocumentos, documento: string): Promise<void> {
  const paginas = actual.material.paginasDe.get(documento) ?? [[`Contenido de ${documento}`]];
  const { dominio, externos } = actual;
  const app = actual.aplicacion();
  let resultado;
  if (URL.test(documento)) {
    if (documento.endsWith('.pdf')) {
      externos.web.publicarPdf(documento, pdfDePrueba(paginas));
    }
    resultado = await app.anadirMaterial({ dominio, url: documento });
  } else if (documento.endsWith('.pdf')) {
    resultado = await app.anadirMaterial({ dominio, nombre: documento, bytes: pdfDePrueba(paginas) });
  } else {
    // Un PPTX o un DOCX llega como bytes cualquiera; las páginas que lleva son las que devuelve LibreOffice.
    externos.libreOffice.paginas = paginas;
    resultado = await app.anadirMaterial({ dominio, nombre: documento, bytes: aBytes(`Contenido de ${documento}`) });
  }
  assert.ok(resultado.ok, `La aplicación no añadió ${documento} al material de «${dominio}»`);
}

/** Deja el documento, con esas páginas, para añadirlo al material antes de que la persona haga nada. */
export function prepararDocumento(actual: EscenarioConDocumentos, documento: string, paginas: Paginas): void {
  actual.material.paginasDe.set(documento, paginas);
  actual.prepararAsincrono(() => anadirDocumento(actual, documento));
}

// --- Poppler ---------------------------------------------------------------------------------------

/** Ejecuta una herramienta de Poppler sobre un PDF que está solo en memoria y devuelve lo que escribe. */
function conPoppler(herramienta: 'pdfinfo' | 'pdftotext', pdf: Uint8Array): string {
  const carpeta = mkdtempSync(join(tmpdir(), 'pdf-de-prueba-'));
  try {
    const ruta = join(carpeta, 'documento.pdf');
    writeFileSync(ruta, pdf);
    const argumentos = herramienta === 'pdftotext' ? [ruta, '-'] : [ruta];
    return execFileSync(herramienta, argumentos, { encoding: 'utf8' });
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

/** Cuántas páginas tiene el PDF, según `pdfinfo`. */
export function paginasDelPdf(pdf: Uint8Array): number {
  const cuenta = /^Pages:\s+(\d+)/m.exec(conPoppler('pdfinfo', pdf));
  assert.ok(cuenta?.[1] !== undefined, 'pdfinfo no dice cuántas páginas tiene el PDF');
  return Number(cuenta[1]);
}

/** El texto de cada página del PDF, en orden, según `pdftotext`. */
export function textosDelPdf(pdf: Uint8Array): readonly string[] {
  return conPoppler('pdftotext', pdf).split('\f').slice(0, -1);
}

/**
 * Comprueba que el PDF que le llega a la IA tiene justo las páginas `desde` a `hasta` del documento: ni más ni
 * menos, y en orden (cada una dice «Página n.»).
 */
export function comprobarPaginasDelPdf(pdf: Uint8Array | undefined, desde: number, hasta: number): void {
  assert.ok(pdf !== undefined, 'La petición a la IA no lleva ningún PDF');
  assert.equal(paginasDelPdf(pdf), hasta - desde + 1, 'El PDF de la petición no tiene las páginas pedidas');
  const numeros = Array.from({ length: hasta - desde + 1 }, (_, posicion) => desde + posicion);
  assert.deepEqual(
    textosDelPdf(pdf).map((texto) => /Página (\d+)\./.exec(texto)?.[1]),
    numeros.map(String),
    `El PDF de la petición no es el de las páginas ${String(desde)} a ${String(hasta)}`,
  );
}
