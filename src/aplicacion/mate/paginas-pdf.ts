import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { aceptar, rechazarPorCausa, type Resultado } from '../comun/resultado.ts';
import type { TrozoDePaginas } from './trozos-de-paginas.ts';

// Un trozo de las páginas de un PDF, con `pdfseparate` y `pdfunite` de Poppler (MATE-2.20). Son programas del PC, como
// `pdftotext` de `texto-pdf.ts`, y se llaman con `node:child_process`, sin puerto: los escenarios usan los de verdad.

const ejecutar = promisify(execFile);

/** Lo que dice `pdfseparate` con `%d`: el número de página va en el nombre de cada fichero que escribe. */
const PLANTILLA_DE_PAGINA = 'pagina-%d.pdf';

/**
 * Un PDF con solo las páginas `trozo.desde` a `trozo.hasta` de `pdf`, en orden y con sus figuras (las páginas no se
 * redibujan: se copian). `totalDePaginas` es lo que tiene `pdf`; el trozo ya viene comprobado contra él.
 * - Si el trozo es el documento entero (1 a `totalDePaginas`), devuelve `pdf` tal cual, sin llamar a Poppler.
 * - Si no, escribe `pdf` en una carpeta temporal, `pdfseparate -f desde -l hasta` saca cada página en su fichero y
 *   `pdfunite` las junta; con una sola página no hay nada que juntar y vale la que saca `pdfseparate`. La carpeta se
 *   borra pase lo que pase.
 *
 * Rechaza con `causa`, sin lanzar: `falta_poppler` si `pdfseparate` o `pdfunite` no están instalados (`ENOENT`) y
 * `pdf_ilegible` si Poppler termina con error.
 */
export async function cortarPdf(
  pdf: Uint8Array,
  totalDePaginas: number,
  trozo: TrozoDePaginas,
): Promise<Resultado<Uint8Array>> {
  if (trozo.desde === 1 && trozo.hasta === totalDePaginas) {
    return aceptar(pdf);
  }
  const carpeta = await mkdtemp(path.join(tmpdir(), 'paginas-pdf-'));
  try {
    return aceptar(await cortarEnCarpeta(carpeta, pdf, trozo));
  } catch (error) {
    return rechazoDePoppler(error);
  } finally {
    await rm(carpeta, { recursive: true, force: true });
  }
}

async function cortarEnCarpeta(
  carpeta: string,
  pdf: Uint8Array,
  { desde, hasta }: TrozoDePaginas,
): Promise<Uint8Array> {
  const entrada = path.join(carpeta, 'entrada.pdf');
  await writeFile(entrada, pdf);
  await ejecutar('pdfseparate', [
    '-f',
    String(desde),
    '-l',
    String(hasta),
    entrada,
    path.join(carpeta, PLANTILLA_DE_PAGINA),
  ]);
  const paginas = Array.from({ length: hasta - desde + 1 }, (_, posicion) =>
    path.join(carpeta, PLANTILLA_DE_PAGINA.replace('%d', String(desde + posicion))),
  );
  const [primera] = paginas;
  if (paginas.length === 1 && primera !== undefined) {
    return new Uint8Array(await readFile(primera));
  }
  const salida = path.join(carpeta, 'trozo.pdf');
  await ejecutar('pdfunite', [...paginas, salida]);
  return new Uint8Array(await readFile(salida));
}

/** `ENOENT` es que el programa no está; cualquier otro fallo, que Poppler no pudo con el PDF. */
function rechazoDePoppler(error: unknown): Resultado<never> {
  if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
    return rechazarPorCausa('falta_poppler', 'Falta instalar Poppler (pdfseparate y pdfunite) para cortar el PDF.');
  }
  return rechazarPorCausa('pdf_ilegible', 'No se ha podido leer el PDF: está roto o no es un PDF.');
}
