import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { ParametroAjustable } from '../../../src/aplicacion/comun/puertos.ts';
import { responder } from '../soporte/acciones.ts';
import { ejecutarYTerminarElBucle, esperarAlSiguienteBucle } from '../soporte/bucle-de-parametros.ts';
import { esperarCasiIgual, presente } from '../soporte/comprobar.ts';
import { esperarIntervalo } from '../soporte/intervalos-de-problemas.ts';
import { conAridad } from '../soporte/aridad.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import {
  PARAMETROS_AJUSTABLES,
  fijarParteDelSalto,
  parametroDeHorizonte,
  parametroDeTexto,
} from '../soporte/parametros-ajustables.ts';
import {
  fijarRango,
  fijarSalto,
  fijarValorActual,
  forzarValor,
  moverValorActual,
  parametrosDeLaPersona,
} from '../soporte/planificador-parametros.ts';
import { anotarPruebas } from '../soporte/pruebas-de-retencion.ts';
import { darAciertoALosValoresBajos, pruebasQueSuperanElMinimo } from '../soporte/pruebas-para-mover.ts';
import { actualDe } from '../soporte/valores-de-la-persona.ts';

// Pasos de PLAN-5 (solo se ajustan cuatro parámetros) y los «Dado» de configuración que comparten PLAN-5 a PLAN-9: lo que
// vale la configuración y el valor actual de la persona. Los de configuración no esperan a la cola de preparación, igual
// que los demás «que X configurado es …»; lo que la persona practica o responde sí va a la cola.

const RETENCION = 'retencion_objetivo_fsrs';
const PASOS = 'pasos_retirados_por_ajuste';
/** El problema que la persona responde por primera vez en cada dominio (PLAN-5.4). */
const PROBLEMA_NUEVO = 'Q901';
const OBJETIVO_DEL_PROBLEMA = 'O1';

interface Cambio {
  readonly nombre: string;
  readonly valor: unknown;
}

// --- Configuración y valor actual de la persona -------------------------------------------------

Given('que el mínimo de pruebas por valor configurado es {int}', (minimo: number) => {
  mundo().establecerParametro('minimo_pruebas_por_brazo', minimo);
});

Given('que la diferencia mínima para mover configurada es {decimal}', (diferencia: number) => {
  mundo().establecerParametro('diferencia_minima_para_mover', diferencia);
});

Given(
  'que se cambia el parámetro {cambio}, {cambio} y {cambio}',
  (primero: Cambio, segundo: Cambio, tercero: Cambio) => {
    for (const cambio of [primero, segundo, tercero]) {
      mundo().establecerParametro(cambio.nombre, cambio.valor);
    }
  },
);

Given(
  'que el salto de la retención objetivo de FSRS configurado es {decimal} y su rango, de {decimal} a {decimal}',
  (salto: number, minimo: number, maximo: number) => {
    fijarSalto(mundo(), { parametro: RETENCION, salto });
    fijarRango(mundo(), { parametro: RETENCION, minimo, maximo });
  },
);

Given(
  'que el salto de los pasos por ajuste configurado es {int} y su rango, de {int} a {int}',
  (salto: number, minimo: number, maximo: number) => {
    fijarSalto(mundo(), { parametro: PASOS, salto });
    fijarRango(mundo(), { parametro: PASOS, minimo, maximo });
  },
);

Given(
  'que el salto de la fracción de los problemas configurado es el {fraccion} de la anchura de su rango',
  (parte: number) => {
    fijarParteDelSalto(mundo(), parte);
  },
);

Given('que la persona no ha movido ningún parámetro', () => {
  // Nada que preparar: sin pruebas ni movimientos, el valor actual de cada parámetro es el de partida de la configuración.
});

Given('que la retención objetivo actual de la persona es {decimal}', (valor: number) => {
  fijarValorActual(mundo(), { parametro: RETENCION, valor });
});

Given(
  'que la retención objetivo actual de la persona es {decimal} y el ritmo actual de los pasos por ajuste es {int}',
  (retencion: number, ritmo: number) => {
    fijarValorActual(mundo(), { parametro: RETENCION, valor: retencion });
    fijarValorActual(mundo(), { parametro: PASOS, valor: ritmo });
  },
);

Given(
  'que la retención objetivo actual de la persona es {decimal} y la fracción de {horizonte} actual, {decimal}',
  (retencion: number, horizonte: string, fraccion: number) => {
    fijarValorActual(mundo(), { parametro: RETENCION, valor: retencion });
    fijarValorActual(mundo(), { parametro: parametroDeHorizonte(horizonte), valor: fraccion });
  },
);

Given('que el ritmo actual de los pasos por ajuste es {int}', (valor: number) => {
  fijarValorActual(mundo(), { parametro: PASOS, valor });
});

Given(
  'que el ritmo actual de los pasos por ajuste es {int} y su rango, de {int} a {int}',
  (valor: number, minimo: number, maximo: number) => {
    fijarValorActual(mundo(), { parametro: PASOS, valor });
    fijarRango(mundo(), { parametro: PASOS, minimo, maximo });
  },
);

Given(
  'que la fracción de {horizonte} actual es {decimal} y su rango, de {decimal} a {decimal}',
  conAridad(4, (...[horizonte, valor, minimo, maximo]: [string, number, number, number]) => {
    const parametro = parametroDeHorizonte(horizonte);
    fijarValorActual(mundo(), { parametro, valor });
    fijarRango(mundo(), { parametro, minimo, maximo });
  }),
);

// --- PLAN-5.1: una persona sin datos --------------------------------------------------------------

/** El valor actual del parámetro, tal como lo ve la persona. */
function actualEnLaAplicacion(parametro: ParametroAjustable): number {
  return parametrosDeLaPersona(mundo()).parametros[parametro].actual;
}

Then('el valor actual de la retención objetivo de FSRS es {decimal}', (esperado: number) => {
  esperarCasiIgual(actualEnLaAplicacion(RETENCION), esperado, 'valor actual de la retención objetivo de FSRS');
});

Then('el de los pasos que retira cada ajuste de la ayuda es {int}', (esperado: number) => {
  esperarCasiIgual(actualEnLaAplicacion(PASOS), esperado, 'valor actual de los pasos por ajuste');
});

Then(
  'la fracción de {horizonte} es {decimal} y la de {horizonte} es {decimal}',
  conAridad(4, (...[primero, valorPrimero, segundo, valorSegundo]: [string, number, string, number]) => {
    const fracciones = [
      { horizonte: primero, esperado: valorPrimero },
      { horizonte: segundo, esperado: valorSegundo },
    ];
    for (const { horizonte, esperado } of fracciones) {
      esperarCasiIgual(
        actualEnLaAplicacion(parametroDeHorizonte(horizonte)),
        esperado,
        `valor actual de la fracción de ${horizonte}`,
      );
    }
  }),
);

// --- PLAN-5.2: los parámetros de medida no se mueven ------------------------------------------------

/** Las pruebas por valor que dijo el paso anterior del escenario. */
function pruebasDelEscenario(actual: Mundo): number {
  const pruebas = actual.planificador.pruebasPorValor;
  assert.ok(pruebas !== undefined, 'Antes hay que decir cuántas pruebas tiene cada valor');
  return pruebas;
}

Given('que cada valor de cada parámetro ajustable tiene más pruebas de retención que las mínimas', () => {
  mundo().planificador.pruebasPorValor = pruebasQueSuperanElMinimo(mundo());
});

Given('que con los valores más bajos de todos los parámetros la persona acierta más', () => {
  const actual = mundo();
  const pruebas = pruebasDelEscenario(actual);
  actual.preparar(() => {
    for (const parametro of PARAMETROS_AJUSTABLES) {
      darAciertoALosValoresBajos(actual, { parametro, pruebas });
    }
  });
});

When('se ejecutan {int} bucles semanales', (cantidad: number) => {
  const actual = mundo();
  actual.listo();
  for (let bucle = 0; bucle < cantidad; bucle += 1) {
    ejecutarYTerminarElBucle(actual);
    esperarAlSiguienteBucle(actual);
  }
});

/** El parámetro de medida vale lo que la configuración dice y la aplicación no lo ofrece como ajustable. */
function comprobarQueSigueValiendo(nombre: string, esperado: unknown): void {
  const actual = mundo();
  assert.deepEqual(
    presente(actual.parametros[nombre], `el parámetro ${nombre}`).valor,
    esperado,
    `${nombre} ha cambiado`,
  );
  const ajustables: readonly string[] = Object.keys(parametrosDeLaPersona(actual).parametros);
  assert.ok(
    !ajustables.includes(nombre),
    `${nombre} es un parámetro de medida y la aplicación lo ofrece como ajustable`,
  );
}

Then('el parámetro {texto} sigue valiendo {decimal}', (nombre: string, esperado: number) => {
  comprobarQueSigueValiendo(nombre, esperado);
});

Then('el parámetro {texto} sigue valiendo {numeros}', (nombre: string, esperados: number[]) => {
  comprobarQueSigueValiendo(nombre, esperados.length === 1 ? esperados[0] : esperados);
});

// --- PLAN-5.3: el ajuste no cambia la configuración -------------------------------------------------

Given('que la persona ha movido la retención objetivo de FSRS a {decimal}', (hasta: number) => {
  const actual = mundo();
  actual.preparar(() => {
    moverValorActual(actual, { parametro: RETENCION, hasta });
  });
});

When('se lee el parámetro {texto} de la configuración', (nombre: string) => {
  const actual = mundo();
  actual.listo();
  actual.planificador.parametroLeido = nombre;
});

function parametroLeido(actual: Mundo): string {
  const nombre = actual.planificador.parametroLeido;
  assert.ok(nombre !== undefined, 'Antes hay que leer un parámetro de la configuración');
  return nombre;
}

Then('vale {decimal}', (esperado: number) => {
  const actual = mundo();
  const nombre = parametroLeido(actual);
  esperarCasiIgual(
    Number(presente(actual.parametros[nombre], `el parámetro ${nombre}`).valor),
    esperado,
    `${nombre} en la configuración`,
  );
});

Then('el valor actual de la persona sigue siendo {decimal}', (esperado: number) => {
  const nombre = parametroLeido(mundo());
  esperarCasiIgual(actualEnLaAplicacion(parametroDeTexto(nombre)), esperado, `valor actual de ${nombre}`);
});

// --- PLAN-5.4: el valor ajustado vale para todos los dominios -----------------------------------------

Given('que la persona ha movido la fracción de {horizonte} a {decimal}', (horizonte: string, hasta: number) => {
  const actual = mundo();
  actual.preparar(() => {
    moverValorActual(actual, { parametro: parametroDeHorizonte(horizonte), hasta });
  });
});

Given(
  'que tiene los dominios {textos}, los dos con el horizonte de {horizonte}',
  (dominios: string[], horizonte: string) => {
    const actual = mundo();
    actual.preparar(() => {
      for (const dominio of dominios) {
        actual.terminarDiagnosticoSinItems(0, dominio);
        aceptado(actual.aplicacion().elegirHorizonte({ dominio, horizonte }));
      }
      actual.planificador.dominiosExtra = dominios.filter((dominio) => dominio !== actual.dominio);
      actual.planificador.horizonteDelDominio = horizonte;
    });
  },
);

/** Todos los dominios del escenario: el principal y los que añadió. */
function dominiosDelEscenario(actual: Mundo): readonly string[] {
  return [actual.dominio, ...actual.planificador.dominiosExtra];
}

/** La persona responde en el dominio un problema nuevo, sin variación: a su objetivo le toca el valor actual de cada parámetro. */
function responderUnProblemaNuevo(actual: Mundo, dominio: string): void {
  actual.contenido(dominio).agregarItem({ id: PROBLEMA_NUEVO, objetivo: OBJETIVO_DEL_PROBLEMA, tipo: 'problema' });
  for (const parametro of PARAMETROS_AJUSTABLES) {
    forzarValor(actual, { objetivo: OBJETIVO_DEL_PROBLEMA, parametro, valor: actualDe(actual, parametro), dominio });
  }
  actual.planificador.respuestasPorDominio.set(dominio, actual.reloj.ahora());
  responder(actual, { item: PROBLEMA_NUEVO, correcta: true, dominio });
}

When('responde un problema nuevo en cada uno', () => {
  const actual = mundo();
  actual.listo();
  for (const dominio of dominiosDelEscenario(actual)) {
    responderUnProblemaNuevo(actual, dominio);
  }
});

Then('el intervalo de los dos, sin variación, es el {fraccion} de {int} días', (fraccion: number, dias: number) => {
  const actual = mundo();
  for (const dominio of dominiosDelEscenario(actual)) {
    const desde = presente(actual.planificador.respuestasPorDominio.get(dominio), `la respuesta en ${dominio}`);
    esperarIntervalo(actual, { dominio, item: PROBLEMA_NUEVO, desde, fraccion, dias });
  }
});

// --- PLAN-5.5: manda la retención diferida, no el acierto de la práctica -------------------------------

Given(
  'que la fracción de {horizonte} tiene {int} pruebas con cada uno de sus tres valores',
  (horizonte: string, pruebas: number) => {
    const { planificador } = mundo();
    planificador.parametroConPruebas = parametroDeHorizonte(horizonte);
    planificador.pruebasPorValor = pruebas;
  },
);

Given(
  'que con {decimal} el acierto de práctica es del {fraccion} y el de retención, del {fraccion}',
  (valor: number, practica: number, retencion: number) => {
    const actual = mundo();
    const parametro = actual.planificador.parametroConPruebas;
    assert.ok(parametro !== undefined, 'Antes hay que decir de qué parámetro son las pruebas');
    const pruebas = pruebasDelEscenario(actual);
    actual.preparar(() => {
      anotarPruebas(actual, { parametro, valor, pruebas, acierto: retencion, aciertoDePractica: practica });
    });
  },
);

Then('la fracción de {horizonte} actual es {decimal}', (horizonte: string, esperado: number) => {
  esperarCasiIgual(
    actualEnLaAplicacion(parametroDeHorizonte(horizonte)),
    esperado,
    `valor actual de la fracción de ${horizonte}`,
  );
});
