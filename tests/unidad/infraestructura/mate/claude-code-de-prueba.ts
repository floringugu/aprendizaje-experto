import { chmodSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect } from 'vitest';
import type { PeticionDeRedaccion } from '../../../../src/aplicacion/comun/puertos.ts';
import { crearClaudeCodeEnPc, type ClaudeCodeEnPc } from '../../../../src/infraestructura/mate/claude-code-en-pc.ts';

// Ayudantes compartidos por las pruebas del adaptador de `ClaudeCode` (`claude-code-en-pc*.test.ts`). No se llama
// `*.test.ts` para que Vitest no lo ejecute como prueba: solo lo importan los ficheros de prueba, y así cada uno
// se queda por debajo del límite de líneas sin duplicar código.

let carpeta: string;

/**
 * Registra una carpeta temporal nueva antes de cada prueba y la borra después. Hay que llamarla una vez, en el
 * nivel superior de cada fichero de prueba, para que los `beforeEach`/`afterEach` se apliquen a ese fichero.
 */
export function usarCarpetaDePrueba(): void {
  let tmpdirDeFuera: string | undefined;

  beforeEach(() => {
    tmpdirDeFuera = process.env['TMPDIR'];
    carpeta = mkdtempSync(path.join(tmpdir(), 'claude-code-prueba-'));
    // El adaptador crea su carpeta temporal en `tmpdir()`: dentro de la de la prueba, y no en `/tmp`, que comparten los
    // ficheros de prueba que corren a la vez (el de «límite» crea las suyas mientras otro las cuenta).
    process.env['TMPDIR'] = carpeta;
  });

  afterEach(() => {
    if (tmpdirDeFuera === undefined) delete process.env['TMPDIR'];
    else process.env['TMPDIR'] = tmpdirDeFuera;
    rmSync(carpeta, { recursive: true, force: true });
  });
}

export const bytesATexto = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
export const esperar = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms));
/** Una ruta dentro de la carpeta de la prueba, donde la pega deja sus registros. */
export const enCarpeta = (nombre: string) => path.join(carpeta, nombre);
export const leer = (nombre: string) => readFileSync(enCarpeta(nombre), 'utf8');
export const argumentosRegistrados = () => leer('args.txt').split('\n').slice(0, -1);
export const noExiste = () => enCarpeta('no-existe');

/**
 * Escribe una pega ejecutable. Antes de nada apunta sus argumentos (uno por línea) en `args.txt` y su directorio
 * de trabajo en `cwd.txt`; después hace lo que diga `cuerpo`.
 */
export function crearPega(cuerpo: readonly string[]): string {
  const registro = [`printf '%s\\n' "$@" > '${enCarpeta('args.txt')}'`, `pwd > '${enCarpeta('cwd.txt')}'`];
  const ruta = enCarpeta('claude-pega.sh');
  writeFileSync(ruta, ['#!/bin/sh', ...registro, ...cuerpo, ''].join('\n'));
  chmodSync(ruta, 0o755);
  return ruta;
}

export const PETICION_DE_PRUEBA = '# Petición de prueba\n\nRedacta piezas del documento.\n';

export function crear(ejecutable: string, plazoRedaccionMs?: number): ClaudeCodeEnPc {
  writeFileSync(enCarpeta('peticion.md'), PETICION_DE_PRUEBA);
  const rutaPeticion = enCarpeta('peticion.md');
  const plazo = plazoRedaccionMs === undefined ? {} : { plazoRedaccionMs };
  return crearClaudeCodeEnPc({ rutaPeticion, ejecutable, ...plazo });
}

export const SECRETO = 'SECRETO-DE-LA-SALIDA-9137';
export const DOCUMENTO_SECRETO = 'TEXTO-DEL-DOCUMENTO-4482';
export const ENTREGA = { objetivos: [{ id: 'o1' }], items: [] };
export const RESPUESTA_BUENA = JSON.stringify({ is_error: false, structured_output: ENTREGA });
export const aprobado = { objetivos: [{ id: 'obj-1', instruccion: 'Resolver sumas' }], categorias: [], tareas: [] };
export const BYTES_PDF = Uint8Array.from([37, 80, 68, 70, 0, 255, 10, 13]);
export const peticionPdf: PeticionDeRedaccion = { pdf: BYTES_PDF, documento: 'apuntes.pdf', aprobado };
export const peticionTexto: PeticionDeRedaccion = {
  texto: `Una página web. ${DOCUMENTO_SECRETO}`,
  documento: 'https://ejemplo.org/pagina',
  aprobado,
};

/** La pega que hace lo que Claude Code: lee la petición, mira la carpeta y entrega `salida`. */
export function pegaDeRedaccion(salida: string): string {
  return crearPega([
    `cat > '${enCarpeta('stdin.txt')}'`,
    `ls > '${enCarpeta('listado.txt')}'`,
    `cp documento.pdf '${enCarpeta('copia-pdf.bin')}' 2>/dev/null`,
    `cp documento.txt '${enCarpeta('copia-txt.bin')}' 2>/dev/null`,
    `printf '%s' '${salida}'`,
  ]);
}

/** Las carpetas temporales que ha creado el adaptador (no las de las pruebas). */
export const temporalesDelAdaptador = () =>
  readdirSync(tmpdir())
    .filter((nombre) => nombre.startsWith('claude-code-') && !nombre.startsWith('claude-code-prueba-'))
    .sort();

/** El error con el que rechaza `redactar` (las pegas escriben un secreto en la salida); falla si no rechaza. */
export async function rechazo(claude: ClaudeCodeEnPc): Promise<Error> {
  const error = await claude.redactor.redactar(peticionTexto).catch((causa: unknown) => causa);
  expect(error).toBeInstanceOf(Error);
  return error as Error;
}
