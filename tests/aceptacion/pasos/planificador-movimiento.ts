import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { ParametroAjustable, PruebasDeUnValor } from '../../../src/aplicacion/plan/parametros-adaptativos.ts';
import { parametroNumerico } from '../../../src/aplicacion/comun/parametros.ts';
import { siguienteRepaso } from '../soporte/acciones.ts';
import { ejecutarYTerminarElBucle, esperarAlSiguienteBucle, terminarElBucle } from '../soporte/bucle-de-parametros.ts';
import { esperarCasiIgual, presente } from '../soporte/comprobar.ts';
import { mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import {
  parametroDeHorizonte,
  parametroDeTexto,
  redondear,
  saltoDeConfiguracion,
} from '../soporte/parametros-ajustables.ts';
import {
  anotarPruebas,
  fijarValorActual,
  forzarValor,
  moverValorActual,
  estadoDeUnParametro,
} from '../soporte/planificador-parametros.ts';
import { crearObjetivo, practicarPorPrimeraVez } from '../soporte/pruebas-de-retencion.ts';
import { darAciertoQueSube, darDatosParaSubir, darPruebasDeTodosLosTipos } from '../soporte/pruebas-para-mover.ts';
import { actualDe } from '../soporte/valores-de-la-persona.ts';

// Pasos de PLAN-7: un valor solo se mueve en el bucle semanal, con datos suficientes y un salto cada vez. Las pruebas de
// cada valor son «Dado» que van a la cola de preparación; lo que mira el «Entonces» es lo que la aplicación dice del valor
// actual de la persona, y el valor que el escenario creía que era antes (`actualDe`) sirve para contar un salto.

const RETENCION = 'retencion_objetivo_fsrs';
const PASOS = 'pasos_retirados_por_ajuste';
const MINIMO_DE_PRUEBAS = 'minimo_pruebas_por_brazo';
const TOLERANCIA = 1e-9;
const CONTEXTO_DE_TRANSFERENCIA = 'transferencia';

// --- Las pruebas de cada valor ------------------------------------------------------------------------------

Given(
  'que con la retención {decimal} hay {int} pruebas con un acierto del {fraccion}',
  (valor: number, pruebas: number, acierto: number) => {
    const actual = mundo();
    actual.preparar(() => {
      anotarPruebas(actual, { parametro: RETENCION, valor, pruebas, acierto });
    });
  },
);

Given(
  'que con el ritmo {int} hay {int} pruebas con un acierto de transferencia del {fraccion}',
  (valor: number, pruebas: number, acierto: number) => {
    const actual = mundo();
    actual.preparar(() => {
      anotarPruebas(actual, { parametro: PASOS, valor, pruebas, acierto });
    });
  },
);

Given(
  'que con cada uno de los valores de la retención hay {int} pruebas, y el acierto sube {int} puntos de un valor al siguiente',
  (pruebas: number, puntos: number) => {
    const actual = mundo();
    actual.preparar(() => {
      darAciertoQueSube(actual, { parametro: RETENCION, pruebas, puntos });
    });
  },
);

/** El parámetro tiene (o le falta una prueba a un valor para tener) datos para subir. */
function darDatos(parametro: ParametroAjustable, suficientes: boolean): void {
  const actual = mundo();
  actual.preparar(() => {
    darDatosParaSubir(actual, { parametro, suficientes });
  });
}

Given('que la retención objetivo de FSRS tiene datos suficientes para subir', () => {
  darDatos(RETENCION, true);
});

Given('que la fracción de {horizonte} tiene datos suficientes para subir', (horizonte: string) => {
  darDatos(parametroDeHorizonte(horizonte), true);
});

Given('que la fracción de {horizonte} no tiene datos suficientes', (horizonte: string) => {
  darDatos(parametroDeHorizonte(horizonte), false);
});

Given('que la fracción de {horizonte} no tiene datos', (horizonte: string) => {
  // Nada que preparar: sin pruebas de retención, ningún valor de esa fracción tiene datos. Solo se comprueba que el horizonte existe.
  parametroDeHorizonte(horizonte);
});

Given('que ambas tienen datos suficientes para subir', () => {
  darDatos(parametroDeHorizonte('1 semana'), true);
  darDatos(parametroDeHorizonte('1 año'), true);
});

Given(
  'que las pruebas de retención de los objetivos con cada valor de {texto} tienen ítems de todos los tipos',
  (nombre: string) => {
    const actual = mundo();
    const parametro = parametroDeTexto(nombre);
    actual.planificador.parametroConPruebas = parametro;
    actual.preparar(() => {
      darPruebasDeTodosLosTipos(actual, parametro);
    });
  },
);

// --- Dónde está el valor antes de mover -------------------------------------------------------------------

Given(
  'que la retención objetivo actual de la persona se movió de {decimal} a {decimal}',
  (desde: number, hasta: number) => {
    const actual = mundo();
    fijarValorActual(actual, { parametro: RETENCION, valor: desde });
    actual.preparar(() => {
      moverValorActual(actual, { parametro: RETENCION, hasta });
    });
  },
);

Given(
  'que {item} tiene programado su siguiente repaso con una retención de {decimal}',
  (item: string, retencion: number) => {
    const actual = mundo();
    actual.preparar(() => {
      const objetivo = actual.contenido().item(item).objetivo;
      forzarValor(actual, { objetivo, parametro: RETENCION, valor: retencion });
      practicarPorPrimeraVez(actual, { objetivo });
      const programada = presente(
        actual.planificadorFsrs.programaciones.at(-1),
        'la llamada a FSRS que programó el repaso',
      );
      esperarCasiIgual(programada.retencionObjetivo, retencion, `retención con la que FSRS programó ${item}`);
      actual.planificador.repasoProgramado = siguienteRepaso(actual, item);
    });
  },
);

// --- El bucle semanal que mueve -------------------------------------------------------------------------------

When('la retención objetivo actual de la persona sube a {decimal}', (hasta: number) => {
  const actual = mundo();
  actual.listo();
  moverValorActual(actual, { parametro: RETENCION, hasta });
});

/** La aplicación dice que el valor actual de la retención objetivo es ese. */
function esperarRetencion(esperada: number): void {
  const actual = mundo();
  esperarCasiIgual(
    estadoDeUnParametro(actual, RETENCION).actual,
    esperada,
    'valor actual de la retención objetivo de FSRS',
  );
}

Then('la retención objetivo actual de la persona es {decimal}', esperarRetencion);
Then('la retención objetivo actual de la persona sigue siendo {decimal}', esperarRetencion);
Then('la retención objetivo actual de la persona vuelve a ser {decimal}', esperarRetencion);

Then('al ejecutarse el siguiente bucle semanal es {decimal}', (esperada: number) => {
  const actual = mundo();
  actual.listo();
  terminarElBucle(actual);
  esperarAlSiguienteBucle(actual);
  ejecutarYTerminarElBucle(actual);
  esperarRetencion(esperada);
});

Then('el ritmo actual de los pasos por ajuste es {int}', (esperado: number) => {
  esperarCasiIgual(estadoDeUnParametro(mundo(), PASOS).actual, esperado, 'ritmo actual de los pasos por ajuste');
});

Then('la retención {decimal} no se asigna a ningún objetivo', (valor: number) => {
  const actual = mundo();
  actual.listo();
  const nuevo = crearObjetivo(actual, { problemas: 0, hechos: 1, reservados: 0, ejemplo: false });
  practicarPorPrimeraVez(actual, { objetivo: nuevo });
  const ofrecidos = actual.sorteo.sorteos
    .filter((sorteo) => sorteo.parametro === RETENCION)
    .flatMap((sorteo) => [...sorteo.valores, sorteo.elegido]);
  assert.ok(
    !ofrecidos.some((ofrecido) => Math.abs(ofrecido - valor) < TOLERANCIA),
    `La retención ${String(valor)} se ofreció o se asignó, y está fuera del rango`,
  );
});

Then('el siguiente repaso de {item} sigue en la misma fecha', (item: string) => {
  const actual = mundo();
  actual.listo();
  const programado = presente(actual.planificador.repasoProgramado, `el repaso programado de ${item}`);
  assert.equal(siguienteRepaso(actual, item).getTime(), programado.getTime(), `El repaso de ${item} se ha recalculado`);
});

// --- Cada parámetro se mueve por separado ------------------------------------------------------------------

/** El valor actual es el que el escenario creía (si no cambia) o un salto más (si sube). */
function esperarSalto(parametro: ParametroAjustable, sube: boolean): void {
  const actual = mundo();
  const antes = actualDe(actual, parametro);
  const esperado = sube ? redondear(antes + saltoDeConfiguracion(actual, parametro)) : antes;
  esperarCasiIgual(estadoDeUnParametro(actual, parametro).actual, esperado, `valor actual de ${parametro}`);
}

Then('la retención objetivo sube un salto', () => {
  esperarSalto(RETENCION, true);
});

Then('la fracción de {horizonte} sube un salto', (horizonte: string) => {
  esperarSalto(parametroDeHorizonte(horizonte), true);
});

Then('la fracción de {horizonte} no cambia', (horizonte: string) => {
  esperarSalto(parametroDeHorizonte(horizonte), false);
});

Then('la fracción de {horizonte} es {decimal}', (horizonte: string, esperado: number) => {
  const parametro = parametroDeHorizonte(horizonte);
  esperarCasiIgual(estadoDeUnParametro(mundo(), parametro).actual, esperado, `fracción de ${horizonte}`);
});

Then('la de {horizonte} es {decimal}', (horizonte: string, esperado: number) => {
  const parametro = parametroDeHorizonte(horizonte);
  esperarCasiIgual(estadoDeUnParametro(mundo(), parametro).actual, esperado, `fracción de ${horizonte}`);
});

// --- PLAN-7.9: cada parámetro mide un tipo de ítem -----------------------------------------------------------

When('se mide el acierto de cada valor', () => {
  mundo().listo();
});

/** El valor que se compara tiene las pruebas mínimas y un acierto de 1: los ítems de los otros tipos no cuentan. */
function esperarAciertoSoloDe(
  comparado: PruebasDeUnValor,
  medida: { parametro: string; minimo: number; quien: string },
): void {
  const { parametro, minimo, quien } = medida;
  assert.ok(
    comparado.pruebas >= minimo,
    `${parametro} con ${String(comparado.valor)} cuenta ${String(comparado.pruebas)} pruebas y tiene ${String(minimo)}`,
  );
  esperarCasiIgual(comparado.acierto, 1, `acierto de ${parametro} con ${String(comparado.valor)} (${quien})`);
}

/** Cada valor que se compara tiene las pruebas mínimas y un acierto de 1: los ítems de los otros tipos no cuentan. */
function esperarAciertoSoloDeLosTiposQueLoMiden(actual: Mundo, quien: string): void {
  const parametro = presente(actual.planificador.parametroConPruebas, 'el parámetro cuyas pruebas se cuentan');
  const minimo = parametroNumerico(actual.parametros, MINIMO_DE_PRUEBAS);
  const { comparados } = estadoDeUnParametro(actual, parametro);
  assert.ok(comparados.length > 0, `${parametro} no compara ningún valor`);
  for (const comparado of comparados) {
    esperarAciertoSoloDe(comparado, { parametro, minimo, quien });
  }
}

Then('el acierto se calcula solo con los problemas de esas pruebas', () => {
  esperarAciertoSoloDeLosTiposQueLoMiden(mundo(), 'solo los problemas');
});

Then('el acierto se calcula solo con los hechos de esas pruebas', () => {
  esperarAciertoSoloDeLosTiposQueLoMiden(mundo(), 'solo los hechos');
});

Then('el acierto se calcula solo con los reservados de esas pruebas, con el contexto {texto}', (contexto: string) => {
  assert.equal(contexto, CONTEXTO_DE_TRANSFERENCIA, 'Los reservados se miden con el contexto de transferencia');
  esperarAciertoSoloDeLosTiposQueLoMiden(mundo(), `solo los reservados, con el contexto ${contexto}`);
});
