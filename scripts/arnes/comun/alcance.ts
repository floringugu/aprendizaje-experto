// Qué escenarios se comprueban: los de las áreas cerradas (un fichero vacío por área en
// config/cerradas/) y los del área en curso del checkout (faseYAreaDelCheckout en checkout.ts). El
// resto de las áreas está fuera de alcance. Cada worktree tiene su propia área en curso. Un área
// cerrada se cambia sin reabrirla: los escenarios que specs le añade o le cambia son sus pendientes
// (un fichero vacío por escenario en config/en-rojo/), y solo se comprueban donde es el área en
// curso, hasta que impl borra sus ficheros (docs/plan.md §6). Un fichero por área y por escenario
// hace que dos carriles no escriban la misma línea: cerrar un área crea uno, sacar un escenario del
// rojo borra otro.
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { esArea, faseYAreaDelCheckout } from './checkout.ts';
import { AREA_DEL_ARNES } from '../rutas-fase.ts';
import type { Fase } from './fases.ts';
import { idDe, leerFeatures } from './gherkin.ts';
import { git } from './git.ts';

/** Un fichero vacío por área cerrada, con su prefijo por nombre: config/cerradas/MAST. */
const CARPETA_CERRADAS = 'config/cerradas';
/** Un fichero vacío por escenario en rojo, con su ID por nombre: config/en-rojo/INTE-1.1. */
const CARPETA_EN_ROJO = 'config/en-rojo';

export interface AreasCerradas {
  /** Áreas implementadas y aceptadas, por orden alfabético: sus escenarios siguen en verde, salvo los pendientes. */
  readonly cerradas: readonly string[];
  /** Los escenarios en rojo de las áreas cerradas: los que specs ha añadido o cambiado y aún no pasan. */
  readonly pendientes: readonly string[];
}

export interface Alcance extends AreasCerradas {
  /** Área que se implementa en el checkout, si el dueño la fijó. */
  readonly enCurso: string | undefined;
}

/** Los nombres de los ficheros de las dos carpetas, sin comprobar. */
interface Ficheros {
  readonly cerradas: readonly string[];
  readonly enRojo: readonly string[];
}

/** Las áreas cerradas del checkout `raiz` (ninguna sin config/cerradas/), sus pendientes y su área en curso. */
export function leerAlcance(raiz: string): Alcance {
  return { ...leerAreasCerradas(raiz), enCurso: faseYAreaDelCheckout(raiz).area };
}

function leerFicheros(raiz: string): Ficheros {
  const nombres = (carpeta: string): string[] => {
    try {
      return readdirSync(path.join(raiz, carpeta));
    } catch {
      return [];
    }
  };
  return { cerradas: nombres(CARPETA_CERRADAS), enRojo: nombres(CARPETA_EN_ROJO) };
}

function leerAreasCerradas(raiz: string): AreasCerradas {
  return areasCerradasDe(leerFicheros(raiz));
}

/**
 * Las áreas cerradas y sus pendientes en el commit `ref` (origin/main, la rama de un PR) del
 * repositorio de `raiz`; ninguna si `ref` no existe. Lanza si un fichero no vale.
 */
export function areasCerradasEn(raiz: string, ref: string): AreasCerradas {
  const { codigo, salida } = git(raiz, ['ls-tree', '-r', '--name-only', ref, '--', CARPETA_CERRADAS, CARPETA_EN_ROJO]);
  const rutas = codigo === 0 ? salida.split('\n').filter((ruta) => ruta !== '') : [];
  const de = (carpeta: string): string[] =>
    rutas.filter((ruta) => path.posix.dirname(ruta) === carpeta).map((ruta) => path.posix.basename(ruta));
  return areasCerradasDe({ cerradas: de(CARPETA_CERRADAS), enRojo: de(CARPETA_EN_ROJO) });
}

/** Las áreas cerradas, en orden, y los escenarios en rojo que son suyos. Lanza si un nombre no vale. */
function areasCerradasDe(ficheros: Ficheros): AreasCerradas {
  const { cerradas, enRojo } = comprobados(ficheros);
  return { cerradas, pendientes: enRojo.filter((id) => cerradas.includes(areaDe(id))) };
}

/** Los ficheros, ordenados, si sus nombres valen: un prefijo de área en cerradas/ y un ID de escenario en en-rojo/. */
function comprobados({ cerradas, enRojo }: Ficheros): Ficheros {
  const malArea = cerradas.find((nombre) => !esArea(nombre));
  if (malArea !== undefined) {
    throw new Error(`${CARPETA_CERRADAS}/${malArea}: el nombre tiene que ser un prefijo de área, p. ej. MAST.`);
  }
  const malId = enRojo.find((nombre) => !/^[A-Z]{2,6}-\d+\.\d+$/.test(nombre));
  if (malId !== undefined) {
    throw new Error(`${CARPETA_EN_ROJO}/${malId}: el nombre tiene que ser el ID de un escenario, p. ej. MAST-1.2.`);
  }
  const enOrden = (nombres: readonly string[]): string[] => nombres.toSorted((a, b) => a.localeCompare(b));
  return { cerradas: enOrden(cerradas), enRojo: enOrden(enRojo) };
}

/**
 * Los escenarios de `area` que deben fallar en la etapa 3 (sus ficheros de config/en-rojo/). Sin
 * ninguno, en un área cerrada, ningún escenario (ya pasaban), y en una sin cerrar, undefined: fallan
 * todos. En un área cerrada son sus pendientes: el resto ya pasaba, y eso no es un Then vacío.
 */
export function escenariosEnRojo(raiz: string, area: string): readonly string[] | undefined {
  const { cerradas, enRojo } = comprobados(leerFicheros(raiz));
  const delArea = enRojo.filter((id) => areaDe(id) === area);
  if (delArea.length > 0 || cerradas.includes(area)) return delArea;
  return undefined;
}

/** ¿Tiene `area` pendientes, escenarios que specs le ha añadido o cambiado después de cerrarla? */
export function tienePendientes(alcance: AreasCerradas, area: string): boolean {
  return alcance.pendientes.some((id) => areaDe(id) === area);
}

/** Una dependencia de área se cumple con el área cerrada y sin pendientes. */
export function areaCumplida(alcance: AreasCerradas, area: string): boolean {
  return alcance.cerradas.includes(area) && !tienePendientes(alcance, area);
}

/** Qué escenarios se comprueban: los de `areas`, salvo los `excluidos`. */
export interface Seleccion {
  readonly areas: readonly string[];
  readonly excluidos: readonly string[];
}

/**
 * Las áreas cerradas más la del área en curso, sin repetir, y fuera los pendientes de las cerradas,
 * salvo los del área en curso: los demás aún no pasan. Con `conEnCurso` false, solo las cerradas y
 * sin ningún pendiente (regresión).
 */
export function seleccionEnAlcance(alcance: Alcance, conEnCurso: boolean): Seleccion {
  const enCurso = conEnCurso ? alcance.enCurso : undefined;
  return {
    areas: [...new Set([...alcance.cerradas, ...(enCurso === undefined ? [] : [enCurso])])],
    excluidos: alcance.pendientes.filter((id) => areaDe(id) !== enCurso),
  };
}

/** ¿Se comprueba el ID `id` (de un Feature, una Rule o un Scenario)? */
export function estaEnAlcance(seleccion: Seleccion, id: string): boolean {
  return seleccion.areas.includes(areaDe(id)) && !seleccion.excluidos.includes(id);
}

/** Prefijo de área de un ID: «MAST» en «MAST-1.2». */
export function areaDe(id: string): string {
  return id.split('-')[0] ?? id;
}

/**
 * Expresión de etiquetas para Cucumber que deja solo la selección: sus áreas, sin los excluidos. Sin
 * áreas, una etiqueta que no existe: una expresión vacía ejecutaría todas.
 */
export function expresionEtiquetasCucumber({ areas, excluidos }: Seleccion): string {
  if (areas.length === 0) return '@SIN_AREAS_EN_ALCANCE';
  const deLasAreas = areas.map((area) => `@${area}`).join(' or ');
  if (excluidos.length === 0) return deLasAreas;
  return `(${deLasAreas}) and not (${excluidos.map((id) => `@${id}`).join(' or ')})`;
}

/** Prefijos de los Feature de features/, ordenados. */
function areasDeFeatures(raiz: string): string[] {
  const areas = leerFeatures(raiz).elementos.flatMap((elemento) =>
    elemento.tipo === 'Feature' ? (idDe(elemento) ?? []) : [],
  );
  return [...new Set(areas)].toSorted((a, b) => a.localeCompare(b));
}

/**
 * Por qué la fase y el área en curso no valen para una conversación nueva, o undefined si valen.
 * La fase aceptacion necesita área; el área tiene que valer para la fase (problemaDeAreaEnFase) y,
 * si está cerrada, poder trabajarse en ella (problemaDeAreaCerrada).
 */
export function problemaDeFaseYArea(raiz: string, fase: Fase, area: string | undefined): string | undefined {
  if (area === undefined) {
    return fase === 'aceptacion' ? 'La fase aceptacion necesita el área en curso (A=<ÁREA>).' : undefined;
  }
  return problemaDeAreaEnFase(raiz, fase, area) ?? problemaDeAreaCerrada(leerAreasCerradas(raiz), fase, area);
}

/**
 * Por qué un carril, una rama o un ticket de la fase `fase` no puede llevar `area`, o undefined si
 * puede: un área de features/ (problemaDeArea) o, solo en impl, AREA_DEL_ARNES (rutas-fase.ts),
 * porque specs y aceptacion trabajan sobre los escenarios de su área.
 */
export function problemaDeAreaEnFase(raiz: string, fase: Fase, area: string): string | undefined {
  if (area !== AREA_DEL_ARNES) return problemaDeArea(raiz, area);
  if (fase === 'impl') return undefined;
  return `El área ${AREA_DEL_ARNES} solo vale en la fase impl: ${fase} necesita un área con escenarios en features/.`;
}

/**
 * Por qué no se trabaja en el área cerrada `area` en la fase `fase`, o undefined si se puede o si no
 * está cerrada. specs la cambia cuando quiere; aceptacion e impl, solo si tiene pendientes.
 */
export function problemaDeAreaCerrada(alcance: AreasCerradas, fase: Fase, area: string): string | undefined {
  if (fase === 'specs' || !alcance.cerradas.includes(area) || tienePendientes(alcance, area)) return undefined;
  return `El área ${area} ya está cerrada y no tiene pendientes (ningún ${area}-* en ${CARPETA_EN_ROJO}/): para cambiarla, empieza por specs.`;
}

/**
 * Por qué `area` no es un área de features/, o undefined si lo es. No mira si está cerrada: la rama
 * del PR que cierra un área ya trae su fichero de config/cerradas/. AREA_DEL_ARNES no lo es: una
 * dependencia de área espera a que se cierre, y esa no se cierra.
 */
export function problemaDeArea(raiz: string, area: string): string | undefined {
  if (!esArea(area)) return `«${area}» no es un prefijo de área (por ejemplo, MATE).`;
  const existentes = areasDeFeatures(raiz);
  if (!existentes.includes(area)) return `El área ${area} no existe en features/. Hay: ${existentes.join(', ')}.`;
  return undefined;
}

/**
 * Por qué no se puede cerrar el área `pedida` (make cerrar-area A=<ÁREA>) en el checkout, o undefined
 * si se puede: tiene que ser su área en curso, que es la que comprueban la aceptación y la cobertura.
 */
export function problemaDelAreaACerrar(raiz: string, pedida: string): string | undefined {
  if (pedida === '') return 'Uso: make cerrar-area A=<ÁREA>';
  const { area } = faseYAreaDelCheckout(raiz);
  if (area === pedida) return undefined;
  return area === undefined
    ? `Este checkout no tiene área en curso. Fíjala con make fase F=impl A=${pedida}.`
    : `El área en curso de este checkout es ${area}, no ${pedida}.`;
}
