import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { ParametroAjustable } from '../../../src/aplicacion/plan/parametros-adaptativos.ts';
import { retirarPasos } from '../soporte/acciones.ts';
import { exportar } from '../soporte/csv.ts';
import {
  anotarLasFilasDe,
  comprobarQueConservaSusFilas,
  darPruebasAlosValores,
  moverLaRetencionEnElBucle,
  moverUnValorYOptimizarLosPesos,
} from '../soporte/instrumentacion-parametros.ts';
import type { PruebasDeUnValorDelEscenario } from '../soporte/instrumentacion-parametros.ts';
import { ejecutarYTerminarElBucle } from '../soporte/bucle-de-parametros.ts';
import { presente } from '../soporte/comprobar.ts';
import { mundo } from '../soporte/mundo.ts';
import { forzarValor, optimizarPesos } from '../soporte/planificador-parametros.ts';
import { practicarPorPrimeraVez } from '../soporte/pruebas-de-retencion.ts';

// Pasos de INST-5: los tres CSV de los parámetros adaptativos (asignaciones_parametros.csv, cambios_parametros.csv y
// pesos_fsrs.csv). El estado que prepara cada escenario lo escribió PLAN: aquí solo se exporta y se mira el fichero.

const RETENCION = 'retencion_objetivo_fsrs';
const PASOS = 'pasos_retirados_por_ajuste';
const FRACCION_1_SEMANA = 'fraccion_1_semana';
const OBJETIVO_DEL_AJUSTE = 'O1';
const SEPARADOR_DE_PESOS = ';';
const CIFRAS_POR_VALOR = 3;

/** «0,35» → 0.35 */
function numero(texto: string): number {
  return Number(texto.replace(',', '.'));
}

/** Las cifras de la frase de un paso (el valor, cuántas pruebas hay y el acierto, de cada valor) → un valor por terna. */
function valoresDe(frase: string): readonly PruebasDeUnValorDelEscenario[] {
  const cifras = [...frase.matchAll(/\d+(?:,\d+)?/g)].map(([cifra]) => numero(cifra));
  assert.equal(
    cifras.length % CIFRAS_POR_VALOR,
    0,
    `El feature trae ${String(cifras.length)} cifras y cada valor lleva ${String(CIFRAS_POR_VALOR)}: «${frase}»`,
  );
  const valores: PruebasDeUnValorDelEscenario[] = [];
  for (let desde = 0; desde < cifras.length; desde += CIFRAS_POR_VALOR) {
    valores.push({
      valor: cifras[desde] ?? 0,
      pruebas: cifras[desde + 1] ?? 0,
      acierto: cifras[desde + 2] ?? 0,
    });
  }
  return valores;
}

/**
 * Un paso que anota las pruebas de los valores de un parámetro. Su expresión regular tiene un solo grupo, la frase entera con
 * todas las cifras: Cucumber exige un parámetro por grupo, y estos pasos tienen seis o nueve.
 */
function pruebasDeLosValores(texto: RegExp, parametro: ParametroAjustable): void {
  Given(texto, (frase: string) => {
    darPruebasAlosValores(mundo(), { parametro, valores: valoresDe(frase) });
  });
}

// --- INST-5.1: una asignación es una fila ---------------------------------------------------------------

When(
  'la persona practica {objetivo} por primera vez el {instante} y le toca la fracción {decimal}',
  (objetivo: string, instante: Date, valor: number) => {
    const actual = mundo();
    actual.listo();
    actual.reloj.fijar(instante);
    // Sin un problema el objetivo no usa la fracción: es el tipo de ítem que la mide (PLAN-6.2).
    actual.contenido().asegurarProblemas(objetivo, 1);
    forzarValor(actual, { objetivo, parametro: FRACCION_1_SEMANA, valor });
    practicarPorPrimeraVez(actual, { objetivo });
  },
);

// --- INST-5.2 y INST-5.5: un movimiento es una fila -----------------------------------------------------

pruebasDeLosValores(
  /^que con la retención (\d+,\d+ hay \d+ pruebas con un acierto de \d+,\d+, con \d+,\d+ hay \d+ con \d+,\d+ y con \d+,\d+ hay \d+ con \d+,\d+)$/,
  RETENCION,
);

pruebasDeLosValores(
  /^que con el ritmo (\d+ hay \d+ pruebas con un acierto de \d+,\d+ y con el ritmo \d+ hay \d+ con \d+,\d+)$/,
  PASOS,
);

When(
  'se ejecuta el bucle semanal el {instante} y la retención objetivo pasa de {decimal} a {decimal}',
  (instante: Date, desde: number, hasta: number) => {
    moverLaRetencionEnElBucle(mundo(), { desde, hasta, instante });
  },
);

// Este «Cuando» ejecuta el bucle y lo termina (INST-5.5): `ejecutarYTerminarElBucle` valida que el reloj solo avance. El de
// `instrumentacion-registros.ts` («el {instante} se ejecuta…», INST-1.10 y 1.11) solo lo ejecuta y no lo necesita. Las dos frases
// solo se distinguen por el orden de las palabras porque así están en el feature.
When('se ejecuta el bucle semanal el {instante}', (instante: Date) => {
  const actual = mundo();
  actual.listo();
  ejecutarYTerminarElBucle(actual, instante);
});

// --- INST-5.3: una optimización de los pesos es una fila --------------------------------------------------

When('el {instante} se optimizan los pesos de FSRS con {int} repasos', (instante: Date, repasos: number) => {
  const actual = mundo();
  actual.listo();
  optimizarPesos(actual, { repasos, fecha: instante });
});

Then('pesos_fsrs.csv tiene una fila con la fecha {texto} y {int} repasos', (fecha: string, repasos: number) => {
  const actual = mundo();
  const fila = exportar(actual, 'pesos_fsrs.csv').filas.find(
    (candidata) => candidata['fecha'] === fecha && candidata['repasos'] === String(repasos),
  );
  actual.instrumentacion.filaDePesos = presente(
    fila,
    `una fila de pesos_fsrs.csv con la fecha ${fecha} y ${String(repasos)} repasos`,
  );
});

Then('sus columnas pesos_antes y pesos_despues tienen cada una {int} números separados por «;»', (cantidad: number) => {
  const fila = mundo().instrumentacion.filaDePesos;
  if (fila === undefined) {
    throw new Error('El escenario no buscó antes la fila de pesos_fsrs.csv: falta el «Entonces» que la encuentra');
  }
  const pesosDe = (columna: string): string[] => (fila[columna] ?? '').split(SEPARADOR_DE_PESOS);
  for (const columna of ['pesos_antes', 'pesos_despues']) {
    const pesos = pesosDe(columna);
    assert.equal(
      pesos.length,
      cantidad,
      `${columna} tiene ${String(pesos.length)} pesos y debería tener ${String(cantidad)}`,
    );
    assert.ok(
      pesos.every((peso) => peso !== '' && Number.isFinite(Number(peso))),
      `${columna} no son ${String(cantidad)} números: «${fila[columna] ?? ''}»`,
    );
  }
});

// --- INST-5.4: el ajuste no toca las demás exportaciones -------------------------------------------------

Given('que la persona tiene filas en respuestas.csv y en cambios_ayuda.csv', () => {
  const actual = mundo();
  // Un paso retirado por el camino de verdad: la persona responde problemas y el bucle semanal le retira ayuda.
  actual.preparar(() => {
    retirarPasos(actual, OBJETIVO_DEL_AJUSTE, 1);
  });
});

When('se mueve un valor y se optimizan los pesos de FSRS', () => {
  const actual = mundo();
  actual.listo();
  anotarLasFilasDe(actual, ['respuestas.csv', 'cambios_ayuda.csv']);
  moverUnValorYOptimizarLosPesos(actual);
});

Then('respuestas.csv y cambios_ayuda.csv conservan las mismas filas', () => {
  const actual = mundo();
  comprobarQueConservaSusFilas(actual, 'respuestas.csv');
  comprobarQueConservaSusFilas(actual, 'cambios_ayuda.csv');
});
