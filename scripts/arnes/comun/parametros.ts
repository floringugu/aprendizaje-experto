// Los parámetros de la especificación: config/parametros/ tiene un fichero <clave>.json por parámetro, y
// cada parámetro dice de dónde sale y si es extrapolación. Un parámetro nuevo es un fichero nuevo, así que
// dos carriles que añaden uno no chocan. cobertura-ids valida la carpeta, y la aceptación (mundo.ts) la
// reúne para dar sus valores a la aplicación.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const CARPETA_PARAMETROS = 'config/parametros';
const EXTENSION = '.json';

/**
 * Vocabulario del informe (Nota metodológica) más «extrapolación del autor» para los
 * valores que el informe propone sin evidencia detrás (sección 4, «Qué es extrapolación»).
 */
const NIVELES_DE_EVIDENCIA = ['bien establecido', 'prometedor', 'especulativo', 'extrapolación del autor'];

const CAMPOS_PERMITIDOS = ['descripcion', 'valor', 'seccion', 'nivel_evidencia', 'extrapolacion', 'nota'];

/**
 * Reúne config/parametros/ en un objeto { clave: parámetro }: la clave es el nombre del fichero sin
 * «.json», y el parámetro, su contenido. Las claves van en orden alfabético. Sin la carpeta, {}.
 * Lanza un Error que nombra el fichero si alguno no es JSON o si la carpeta tiene algo que no es un .json.
 */
export function leerParametros(raiz: string): Record<string, unknown> {
  const carpeta = path.join(raiz, CARPETA_PARAMETROS);
  if (!existsSync(carpeta)) return {};
  const nombres = readdirSync(carpeta).sort();
  const ajeno = nombres.find((nombre) => !nombre.endsWith(EXTENSION));
  if (ajeno !== undefined) {
    throw new Error(
      `${CARPETA_PARAMETROS}/${ajeno} sobra: la carpeta solo tiene un <clave>${EXTENSION} por parámetro.`,
    );
  }
  return Object.fromEntries(
    nombres.map((nombre) => {
      const clave = nombre.slice(0, -EXTENSION.length);
      return [clave, leerJson(path.join(carpeta, nombre), rutaDe(clave))];
    }),
  );
}

/**
 * Lo que falta o sobra en cada parámetro de `parametros` (lo que devuelve leerParametros), con la
 * ruta de su fichero delante: «config/parametros/umbral_dominio.json: falta «valor».». Sin
 * problemas, []. `secciones` son las del informe (comun/informe.ts).
 */
export function validarParametros(
  parametros: Readonly<Record<string, unknown>>,
  secciones: ReadonlySet<string>,
): string[] {
  return Object.entries(parametros).flatMap(([clave, parametro]) =>
    problemasDeParametro(parametro, secciones).map((problema) => `${rutaDe(clave)}: ${problema}`),
  );
}

/** El fichero del parámetro `clave`, relativo a la raíz del repositorio. */
function rutaDe(clave: string): string {
  return `${CARPETA_PARAMETROS}/${clave}${EXTENSION}`;
}

/** El contenido de `absoluta` como JSON; si no lo es, lanza un Error que nombra `ruta`. */
function leerJson(absoluta: string, ruta: string): unknown {
  try {
    return JSON.parse(readFileSync(absoluta, 'utf8')) as unknown;
  } catch (error) {
    throw new Error(`${ruta} no es JSON válido: ${error instanceof Error ? error.message : String(error)}`, {
      cause: error,
    });
  }
}

function problemasDeParametro(parametro: unknown, secciones: ReadonlySet<string>): string[] {
  if (!esObjeto(parametro))
    return ['debe ser un objeto con descripcion, valor, seccion, nivel_evidencia y extrapolacion.'];
  return [
    ...problemasDeCampos(parametro),
    ...problemasDeSeccion(parametro['seccion'], secciones),
    ...problemasDeNivel(parametro),
  ];
}

function problemasDeCampos(parametro: Readonly<Record<string, unknown>>): string[] {
  const problemas = Object.keys(parametro)
    .filter((campo) => !CAMPOS_PERMITIDOS.includes(campo))
    .map((campo) => `campo desconocido «${campo}». Los permitidos son: ${CAMPOS_PERMITIDOS.join(', ')}.`);
  if (!esTextoNoVacio(parametro['descripcion'])) problemas.push('falta «descripcion» (qué controla el parámetro).');
  if (parametro['valor'] === undefined || parametro['valor'] === null) problemas.push('falta «valor».');
  if (typeof parametro['extrapolacion'] !== 'boolean') problemas.push('«extrapolacion» debe ser true o false.');
  return problemas;
}

function problemasDeSeccion(seccion: unknown, secciones: ReadonlySet<string>): string[] {
  if (!Array.isArray(seccion) || seccion.length === 0 || !seccion.every((s) => typeof s === 'string')) {
    return ['«seccion» debe ser una lista no vacía de secciones del informe, p. ej. ["4", "2.2"].'];
  }
  return seccion.filter((s) => !secciones.has(s)).map((s) => `la sección «${s}» no existe en docs/investigacion.md.`);
}

function problemasDeNivel(parametro: Readonly<Record<string, unknown>>): string[] {
  const nivel = parametro['nivel_evidencia'];
  if (typeof nivel !== 'string' || !NIVELES_DE_EVIDENCIA.includes(nivel)) {
    return [`«nivel_evidencia» debe ser uno de: ${NIVELES_DE_EVIDENCIA.join(', ')}.`];
  }
  const esExtrapolacion = parametro['extrapolacion'] === true;
  if (nivel === 'extrapolación del autor' && !esExtrapolacion) {
    return ['un valor con nivel «extrapolación del autor» debe tener "extrapolacion": true.'];
  }
  if (esExtrapolacion && !esTextoNoVacio(parametro['nota'])) {
    return ['una extrapolación necesita «nota»: qué dice el informe y qué parte del valor no está probada.'];
  }
  return [];
}

function esObjeto(valor: unknown): valor is Readonly<Record<string, unknown>> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function esTextoNoVacio(valor: unknown): boolean {
  return typeof valor === 'string' && valor.trim() !== '';
}
