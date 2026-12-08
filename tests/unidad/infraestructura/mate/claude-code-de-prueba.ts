import { chmodSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect } from 'vitest';
import { falloDeLaPiezaSuelta, type TipoDePieza } from '../../../../src/aplicacion/comun/formato-contenido.ts';
import type { PeticionDeNombres, PeticionDeRedaccion } from '../../../../src/aplicacion/comun/puertos.ts';
import {
  crearClaudeCodeEnPc,
  type ClaudeCodeEnPc,
  type OpcionesClaudeCode,
} from '../../../../src/infraestructura/mate/claude-code-en-pc.ts';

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

/** Las opciones del adaptador que una prueba puede cambiar además del ejecutable: el plazo, el modelo y el esfuerzo. */
export type OpcionesExtra = Pick<OpcionesClaudeCode, 'modelo' | 'esfuerzo'>;

export function crear(ejecutable: string, plazoRedaccionMs?: number, extra: OpcionesExtra = {}): ClaudeCodeEnPc {
  writeFileSync(enCarpeta('peticion.md'), PETICION_DE_PRUEBA);
  const rutaPeticion = enCarpeta('peticion.md');
  const plazo = plazoRedaccionMs === undefined ? {} : { plazoRedaccionMs };
  return crearClaudeCodeEnPc({ rutaPeticion, ejecutable, ...plazo, ...extra });
}

export const SECRETO = 'SECRETO-DE-LA-SALIDA-9137';
export const DOCUMENTO_SECRETO = 'TEXTO-DEL-DOCUMENTO-4482';
export const ENTREGA = { objetivos: [{ id: 'o1' }], items: [] };
export const RESPUESTA_BUENA = JSON.stringify({ is_error: false, structured_output: ENTREGA });
export const aprobado = { objetivos: [{ id: 'obj-1', instruccion: 'Resolver sumas' }], categorias: [], tareas: [] };
export const BYTES_PDF = Uint8Array.from([37, 80, 68, 70, 0, 255, 10, 13]);
/** Un catálogo pequeño: dos ámbitos, el último («Tema general») el de respaldo. */
export const CATALOGO_DE_PRUEBA = [
  { ambito: 'Aritmética', iconos: [{ id: 'suma', tema: 'sumar y restar' }] },
  { ambito: 'Tema general', iconos: [{ id: 'tema-general', tema: 'cualquier otro tema' }] },
];
export const peticionPdf: PeticionDeRedaccion = {
  pdf: BYTES_PDF,
  texto: '--- Página 11 ---\nTexto de las páginas.',
  paginas: { desde: 11, hasta: 12 },
  documento: 'apuntes.pdf',
  aprobado,
  catalogoDeIconos: CATALOGO_DE_PRUEBA,
};
export const peticionTexto: PeticionDeRedaccion = {
  texto: `Una página web. ${DOCUMENTO_SECRETO}`,
  documento: 'https://ejemplo.org/pagina',
  aprobado,
  catalogoDeIconos: CATALOGO_DE_PRUEBA,
};
/** La petición de nombres: las instrucciones de los objetivos sin nombre y el catálogo; sin documento. */
export const peticionDeNombres: PeticionDeNombres = {
  nombresDe: [{ objetivo: 'obj-1', instruccion: 'Resolver sumas' }],
  catalogoDeIconos: CATALOGO_DE_PRUEBA,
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

/** El valor que sigue a una opción en los argumentos con que se lanzó la pega, p. ej. `--model` → `sonnet`. */
export function despuesDe(opcion: string): string | undefined {
  const argumentos = argumentosRegistrados();
  return argumentos[argumentos.indexOf(opcion) + 1];
}

/** Un trozo del esquema, como JSON ya leído: lo justo para recorrerlo en las pruebas. */
export interface Esquema {
  readonly required?: readonly string[];
  readonly enum?: readonly string[];
  readonly anyOf?: readonly Esquema[];
  readonly items?: Esquema;
  readonly properties?: Readonly<Record<string, Esquema>>;
}

/** Redacta una vez y devuelve el esquema que el adaptador pasó en `--json-schema`. */
export async function esquemaRegistrado(opciones: OpcionesExtra = {}): Promise<Esquema> {
  await crear(pegaDeRedaccion(RESPUESTA_BUENA), undefined, opciones).redactor.redactar(peticionPdf);
  return JSON.parse(despuesDe('--json-schema') ?? '') as Esquema;
}

/** Las cinco listas del esquema, por nombre. */
export const piezasDelEsquema = (esquema: Esquema): Readonly<Record<string, Esquema>> => esquema.properties ?? {};

/** Lo que el esquema pide en una pieza (`required`), o nada si no hay pieza. */
export const requeridas = (esquema: Esquema | undefined): readonly string[] => esquema?.required ?? [];

/** Una pieza mínima por tipo, con la lista del esquema donde va: solo lleva lo que el formato exige. */
export const PIEZAS_MINIMAS = {
  objetivo: ['objetivos', { id: 'O1', instruccion: 'Sumar', ejemplos_resueltos: [] }],
  ejemplo: ['ejemplos_resueltos', { id: 'E1', pasos: ['2 + 2 = 4'] }],
  item: [
    'items',
    {
      id: 'I1',
      objetivo: 'O1',
      tipo: 'problema',
      diagnostico: false,
      enunciado: '¿2 + 2?',
      respuesta: { opciones: ['3', '4'], correcta: '4' },
      feedback: 'Suma 2 y 2.',
    },
  ],
  categoria: ['categorias', { id: 'C1', descripcion: 'Sumas' }],
  tarea: [
    'tareas',
    {
      id: 'T1',
      enunciado: 'Explica',
      rubrica: [{ criterio: 'Claridad', niveles: [{ nivel: 1, descriptor: 'Clara' }] }],
    },
  ],
} as const;

/** Por cada propiedad de `pieza`, la que `falloDeLaPiezaSuelta` dice que falta al quitársela (o `undefined`). */
export function fallosAlQuitarCadaPropiedad(tipo: TipoDePieza, pieza: Record<string, unknown>): (string | undefined)[] {
  return Object.keys(pieza).map((quitada) => {
    const resto = Object.fromEntries(Object.entries(pieza).filter(([propiedad]) => propiedad !== quitada));
    return falloDeLaPiezaSuelta(tipo, resto)?.falta;
  });
}

/** Lo que el formato exige y el esquema aún no pide, por tipo de pieza: hoy `diagnostico` del ítem (booleano obligatorio). */
export const LAGUNAS: Readonly<Record<string, readonly string[]>> = { item: ['diagnostico'] };
/**
 * Lo que el esquema pide de más a propósito: `objetivo` en un ejemplo aparte, que dentro del objetivo no se exige, y
 * `nombre`, `icono` e `iconos_sugeridos` en el objetivo, que la IA siempre entrega (MATE-10.3, O2) pero que el formato
 * deja opcionales: la aplicación aparta al objetivo que no los trae bien (MATE-10.1).
 */
export const EXTRAS: Readonly<Record<string, readonly string[]>> = {
  ejemplo: ['objetivo'],
  objetivo: ['nombre', 'icono', 'iconos_sugeridos'],
};

/**
 * Lo que de la forma del esquema importa en las pruebas: las propiedades obligatorias de la pieza de cada lista (en
 * el orden de las listas), los valores de `tipo` del ítem y las propiedades obligatorias de cada rama de `respuesta`.
 */
export function resumenDelEsquema(esquema: Esquema) {
  const listas = Object.entries(piezasDelEsquema(esquema));
  const item = piezasDelEsquema(esquema)['items']?.items?.properties;
  return {
    requeridas: Object.fromEntries(listas.map(([nombre, lista]) => [nombre, requeridas(lista.items)])),
    tipoDelItem: item?.['tipo']?.enum,
    ramasDeLaRespuesta: (item?.['respuesta']?.anyOf ?? []).map(requeridas),
  };
}

/** El bloque JSON que sigue al texto de la petición, una línea en blanco después, en lo que recibió la pega. */
export function bloqueDeLaEntrada(): Record<string, unknown> {
  const entrada = leer('stdin.txt');
  expect(entrada.startsWith(`${PETICION_DE_PRUEBA}\n{`)).toBe(true);
  return JSON.parse(entrada.slice(PETICION_DE_PRUEBA.length + 1)) as Record<string, unknown>;
}
