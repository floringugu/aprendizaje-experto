import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import type { ParametroAjustable } from '../../../src/aplicacion/comun/puertos.ts';
import { esCasiIgual } from './comprobar.ts';
import type { Mundo } from './mundo.ts';

// Los cuatro parámetros que se ajustan a cada persona (PLAN-5) y dónde los guarda config/parametros/: el valor de partida,
// el rango y el salto. Solo lo usan los pasos y el soporte de PLAN-5 a PLAN-9; no sabe nada de cómo se anotan las pruebas.

/** Cuántos decimales distinguen dos valores: 0,0125 es el más fino que sortea el planificador. */
const DECIMALES = 4;
const POTENCIA = 10 ** DECIMALES;
/** Decimales con los que se guarda la parte de la anchura del rango que vale un salto de la fracción. */
const DECIMALES_DEL_SALTO = 6;

export const PARAMETROS_AJUSTABLES: readonly ParametroAjustable[] = [
  'fraccion_1_semana',
  'fraccion_1_ano',
  'retencion_objetivo_fsrs',
  'pasos_retirados_por_ajuste',
];

const HORIZONTES: Readonly<Partial<Record<ParametroAjustable, string>>> = {
  fraccion_1_semana: '1 semana',
  fraccion_1_ano: '1 año',
};

/** Los nombres de config/parametros/ de los parámetros que no son la fracción de un horizonte. */
const FICHEROS: Readonly<Partial<Record<ParametroAjustable, { valor: string; rango: string; salto: string }>>> = {
  retencion_objetivo_fsrs: {
    valor: 'retencion_objetivo_fsrs',
    rango: 'rango_retencion_objetivo_fsrs',
    salto: 'salto_retencion_objetivo_fsrs',
  },
  pasos_retirados_por_ajuste: {
    valor: 'pasos_retirados_por_ajuste',
    rango: 'rango_pasos_retirados_por_ajuste',
    salto: 'salto_pasos_retirados_por_ajuste',
  },
};

const POR_HORIZONTE = 'intervalo_repaso_por_horizonte';
const SALTO_DE_LA_FRACCION = 'salto_fraccion_intervalo_problemas';

interface EntradaDeHorizonte {
  readonly horizonte: string;
  readonly fraccion_minima: number;
  readonly fraccion_maxima: number;
  readonly fraccion_usada: number;
}

/** Redondea a los decimales que distinguen un valor de otro, para que 0,9 + 0,02 sea 0,92 y no 0,9200000000000001. */
export function redondear(valor: number): number {
  return Math.round(valor * POTENCIA) / POTENCIA;
}

/** El horizonte de la fracción («fraccion_1_semana» → «1 semana»); `undefined` si el parámetro no es una fracción. */
export function horizonteDe(parametro: ParametroAjustable): string | undefined {
  return HORIZONTES[parametro];
}

/** «1 semana» → `fraccion_1_semana`; falla el paso si el escenario nombra un horizonte que no existe. */
export function parametroDeHorizonte(horizonte: string): ParametroAjustable {
  const encontrado = PARAMETROS_AJUSTABLES.find((parametro) => HORIZONTES[parametro] === horizonte);
  if (encontrado === undefined) {
    throw new Error(`«${horizonte}» no es un horizonte con fracción ajustable`);
  }
  return encontrado;
}

/** «retencion_objetivo_fsrs» o «fraccion_usada» tal como lo escribe el feature → el parámetro ajustable. */
export function parametroDeTexto(texto: string): ParametroAjustable {
  const encontrado = PARAMETROS_AJUSTABLES.find((parametro) => parametro === texto);
  if (encontrado !== undefined) {
    return encontrado;
  }
  if (texto === 'fraccion_usada') {
    return 'fraccion_1_semana';
  }
  throw new Error(`«${texto}» no es un parámetro ajustable`);
}

function entradas(mundo: Mundo): readonly EntradaDeHorizonte[] {
  const valor = mundo.parametros[POR_HORIZONTE]?.valor;
  if (!Array.isArray(valor)) {
    throw new Error(`${POR_HORIZONTE} tiene que ser una lista`);
  }
  return valor as readonly EntradaDeHorizonte[];
}

function entradaDe(mundo: Mundo, parametro: ParametroAjustable): EntradaDeHorizonte {
  const horizonte = horizonteDe(parametro);
  const encontrada = entradas(mundo).find((entrada) => entrada.horizonte === horizonte);
  if (encontrada === undefined) {
    throw new Error(`${POR_HORIZONTE} no tiene el horizonte «${String(horizonte)}»`);
  }
  return encontrada;
}

/** El primer horizonte de la configuración: el que tiene un dominio mientras la persona no elige otro. */
export function horizontePorDefecto(mundo: Mundo): string {
  const primero = entradas(mundo)[0];
  if (primero === undefined) {
    throw new Error(`${POR_HORIZONTE} no tiene ningún horizonte`);
  }
  return primero.horizonte;
}

function cambiarEntrada(mundo: Mundo, parametro: ParametroAjustable, cambios: Partial<EntradaDeHorizonte>): void {
  const horizonte = horizonteDe(parametro);
  mundo.establecerParametro(
    POR_HORIZONTE,
    entradas(mundo).map((entrada) => (entrada.horizonte === horizonte ? { ...entrada, ...cambios } : entrada)),
  );
}

function ficheroDe(parametro: ParametroAjustable): { valor: string; rango: string; salto: string } {
  const ficheros = FICHEROS[parametro];
  if (ficheros === undefined) {
    throw new Error(`${parametro} no tiene ficheros propios de configuración`);
  }
  return ficheros;
}

/** El valor de partida del parámetro: el de config/parametros/ del escenario. */
export function valorDeConfiguracion(mundo: Mundo, parametro: ParametroAjustable): number {
  return horizonteDe(parametro) === undefined
    ? parametroNumerico(mundo.parametros, ficheroDe(parametro).valor)
    : entradaDe(mundo, parametro).fraccion_usada;
}

/** El rango dentro del que se mueve el parámetro. */
export function rangoDeConfiguracion(mundo: Mundo, parametro: ParametroAjustable): readonly [number, number] {
  if (horizonteDe(parametro) !== undefined) {
    const entrada = entradaDe(mundo, parametro);
    return [entrada.fraccion_minima, entrada.fraccion_maxima];
  }
  const rango = mundo.parametros[ficheroDe(parametro).rango]?.valor;
  if (!Array.isArray(rango) || rango.length !== 2) {
    throw new Error(`El rango de ${parametro} tiene que ser una lista de dos números`);
  }
  return [Number(rango[0]), Number(rango[1])];
}

/** Lo que se mueve el parámetro cada vez; el de la fracción es una parte de la anchura de su rango. */
export function saltoDeConfiguracion(mundo: Mundo, parametro: ParametroAjustable): number {
  if (horizonteDe(parametro) === undefined) {
    return parametroNumerico(mundo.parametros, ficheroDe(parametro).salto);
  }
  const [minimo, maximo] = rangoDeConfiguracion(mundo, parametro);
  return redondear(parametroNumerico(mundo.parametros, SALTO_DE_LA_FRACCION) * (maximo - minimo));
}

/** Cambia en la configuración del escenario el valor de partida del parámetro. */
export function fijarValorDeConfiguracion(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; valor: number },
): void {
  const { parametro, valor } = peticion;
  if (horizonteDe(parametro) === undefined) {
    mundo.establecerParametro(ficheroDe(parametro).valor, valor);
  } else {
    cambiarEntrada(mundo, parametro, { fraccion_usada: valor });
  }
}

/** Cambia en la configuración del escenario el rango del parámetro. */
export function fijarRangoDeConfiguracion(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; minimo: number; maximo: number },
): void {
  const { parametro, minimo, maximo } = peticion;
  if (horizonteDe(parametro) === undefined) {
    mundo.establecerParametro(ficheroDe(parametro).rango, [minimo, maximo]);
  } else {
    cambiarEntrada(mundo, parametro, { fraccion_minima: minimo, fraccion_maxima: maximo });
  }
}

/**
 * Cambia en la configuración del escenario el salto del parámetro. El de la fracción es una parte de la anchura del
 * rango de su horizonte (`salto_fraccion_intervalo_problemas`): un solo número para los dos horizontes.
 */
export function fijarSaltoDeConfiguracion(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; salto: number },
): void {
  const { parametro, salto } = peticion;
  if (horizonteDe(parametro) === undefined) {
    mundo.establecerParametro(ficheroDe(parametro).salto, salto);
    return;
  }
  const [minimo, maximo] = rangoDeConfiguracion(mundo, parametro);
  mundo.establecerParametro(SALTO_DE_LA_FRACCION, Number((salto / (maximo - minimo)).toFixed(DECIMALES_DEL_SALTO)));
}

/** La parte de la anchura del rango que vale un salto de la fracción. */
export function fijarParteDelSalto(mundo: Mundo, parte: number): void {
  mundo.establecerParametro(SALTO_DE_LA_FRACCION, parte);
}

/**
 * Los valores que se comparan cuando el valor actual es ese: el actual y los dos de su alrededor, o solo los que caben en
 * el rango. En orden creciente y redondeados.
 */
export function valoresComparados(
  mundo: Mundo,
  peticion: { parametro: ParametroAjustable; actual: number },
): readonly number[] {
  const { parametro, actual } = peticion;
  const salto = saltoDeConfiguracion(mundo, parametro);
  const [minimo, maximo] = rangoDeConfiguracion(mundo, parametro);
  return [actual - salto, actual, actual + salto]
    .map(redondear)
    .filter(
      (valor) => (valor >= minimo || esCasiIgual(valor, minimo)) && (valor <= maximo || esCasiIgual(valor, maximo)),
    );
}
