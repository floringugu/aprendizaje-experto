import assert from 'node:assert/strict';
import { Given, Then } from '@cucumber/cucumber';
import type { RepasoParaOptimizar } from '../../../src/aplicacion/comun/puertos.ts';
import type { PesoComparado } from '../../../src/aplicacion/plan/parametros-adaptativos.ts';
import { esperarAlSiguienteBucle, ejecutarYTerminarElBucle, terminarElBucle } from '../soporte/bucle-de-parametros.ts';
import { esperarCasiIgual, presente } from '../soporte/comprobar.ts';
import { mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import {
  lineaDePesos,
  optimizarPesos,
  pesosRegistrados,
  registrarRepasos,
  ultimaOptimizacion,
} from '../soporte/planificador-parametros.ts';
import { PESOS_DE_FSRS } from '../soporte/planificador.ts';
import { pesosQueUsaFsrs } from '../soporte/pesos-de-fsrs.ts';

// Pasos de PLAN-8: los pesos de FSRS se optimizan con los repasos de la persona. Registrar repasos y optimizar son «Dado» de
// la cola de preparación; lo que mira el «Entonces» es cuántas veces se ejecutó el optimizador desde que el escenario lo
// anotó (`ejecucionesAntes`), con qué repasos, y qué pesos recibe FSRS y enseña «Ajustes».

// --- La configuración y los repasos de la persona ------------------------------------------------------------

Given('que el mínimo de repasos del optimizador configurado es {int}', (minimo: number) => {
  mundo().establecerParametro('optimizador_fsrs_repasos_minimos', minimo);
});

Given('que los días entre optimizaciones configurados son {int}', (dias: number) => {
  mundo().establecerParametro('optimizador_fsrs_dias_entre_ejecuciones', dias);
});

/** La persona responde `repasos` hechos nuevos y, de ellos, falla y reintenta `reintentos` en la misma sesión. */
function registrar(peticion: { repasos: number; reintentos?: number }): void {
  const actual = mundo();
  actual.preparar(() => {
    registrarRepasos(actual, peticion);
  });
}

Given('que la persona tiene {int} repasos de hechos registrados', (repasos: number) => {
  registrar({ repasos });
});

Given(
  'que la persona tiene {int} repasos de hechos registrados y nunca se han optimizado los pesos',
  (repasos: number) => {
    registrar({ repasos });
  },
);

Given(
  'que la persona tiene {int} primeros intentos de hechos y {int} reintentos de la misma sesión',
  (repasos: number, reintentos: number) => {
    registrar({ repasos, reintentos });
  },
);

Given('que desde entonces la persona ha registrado {int} repasos más', (repasos: number) => {
  registrar({ repasos });
});

/** Los pesos se optimizaron ese día con esos repasos: el bucle de ese día ejecutó el optimizador. */
function optimizar(peticion: { repasos: number; fecha: string }): void {
  const actual = mundo();
  actual.preparar(() => {
    optimizarPesos(actual, peticion);
  });
}

Given('que los pesos se optimizaron con {int} repasos el {fecha}', (repasos: number, fecha: string) => {
  optimizar({ repasos, fecha });
});

Given('que los pesos se han optimizado el {fecha} con {int} repasos', (fecha: string, repasos: number) => {
  optimizar({ repasos, fecha });
});

Given('que el optimizador no devuelve {int} pesos válidos', (pesos: number) => {
  const actual = mundo();
  actual.preparar(() => {
    // Un peso de menos: no son los 21 que espera FSRS.
    actual.optimizadorFsrs.respuesta = Array.from({ length: pesos - 1 }, (_, posicion) => (posicion + 1) / 10);
  });
});

// --- Lo que hace el optimizador -------------------------------------------------------------------------------

/**
 * Cuántas veces se ha ejecutado el optimizador desde lo que el escenario cuenta. La aplicación tiene que haberlas registrado
 * todas, las aplicadas y las que no (PLAN-8.6).
 */
function ejecutadoDesdeEntonces(actual: Mundo): number {
  actual.listo();
  const { ejecucionesAntes } = actual.planificador;
  const delOptimizador = actual.optimizadorFsrs.ejecuciones.length - ejecucionesAntes;
  const registradas = pesosRegistrados(actual).optimizaciones.length - ejecucionesAntes;
  assert.equal(registradas, delOptimizador, 'Las optimizaciones que registra la aplicación y las del optimizador');
  return delOptimizador;
}

/** Los repasos que recibió la última ejecución del optimizador. */
function ultimosRepasos(actual: Mundo): readonly RepasoParaOptimizar[] {
  return presente(actual.optimizadorFsrs.ejecuciones.at(-1), 'ninguna ejecución del optimizador');
}

Then('el optimizador no se ejecuta', () => {
  assert.equal(ejecutadoDesdeEntonces(mundo()), 0, 'El optimizador se ha ejecutado');
});

Then('el optimizador se ejecuta', () => {
  assert.equal(ejecutadoDesdeEntonces(mundo()), 1, 'El optimizador no se ha ejecutado una vez');
});

/** El optimizador se ejecutó una vez y recibió esos repasos. */
function esperarUnaEjecucionConRepasos(repasos: number): void {
  const actual = mundo();
  assert.equal(ejecutadoDesdeEntonces(actual), 1, 'El optimizador no se ha ejecutado una vez');
  assert.equal(ultimosRepasos(actual).length, repasos, 'Los repasos que recibe el optimizador');
}

Then('el optimizador se ejecuta con esos {int} repasos', esperarUnaEjecucionConRepasos);

Then('el optimizador recibe {int} repasos', esperarUnaEjecucionConRepasos);

Then('ninguno es un reintento', () => {
  const actual = mundo();
  const recibidos = ultimosRepasos(actual);
  const { reintentos } = actual.planificador;
  assert.ok(reintentos.length > 0, 'El escenario no registró ningún reintento');
  for (const reintento of reintentos) {
    const llegado = recibidos.some(
      (repaso) => repaso.item === reintento.item && repaso.fecha.getTime() === reintento.instante.getTime(),
    );
    assert.ok(!llegado, `El optimizador recibe el reintento de ${reintento.item}`);
  }
});

// --- Los pesos con los que programa FSRS ------------------------------------------------------------------------

/** FSRS programa con esos pesos (`undefined`: los de la librería) y la aplicación los da como vigentes. */
function esperarPesos(esperados: readonly number[] | undefined): void {
  const actual = mundo();
  actual.listo();
  assert.deepEqual(pesosQueUsaFsrs(actual), esperados, 'Los pesos con los que programa FSRS');
  assert.deepEqual(pesosRegistrados(actual).vigentes, esperados, 'Los pesos vigentes que da la aplicación');
}

Then('FSRS usa los pesos por defecto', () => {
  esperarPesos(undefined);
});

Then('FSRS usa los pesos que devuelve', () => {
  esperarPesos(mundo().optimizadorFsrs.respuesta);
});

Then('FSRS sigue usando los pesos anteriores', () => {
  esperarPesos(mundo().planificador.pesosAnteriores);
});

Then('«Ajustes» indica que la última optimización no se pudo aplicar', () => {
  const actual = mundo();
  assert.equal(ultimaOptimizacion(actual).aplicada, false, 'La aplicación da por aplicada la última optimización');
  const { aviso } = lineaDePesos(actual);
  assert.ok(aviso !== undefined && aviso.length > 0, '«Ajustes» no avisa de que la optimización falló');
});

Then('el siguiente bucle semanal lo vuelve a intentar', () => {
  const actual = mundo();
  actual.listo();
  const antes = actual.optimizadorFsrs.ejecuciones.length;
  terminarElBucle(actual);
  esperarAlSiguienteBucle(actual);
  ejecutarYTerminarElBucle(actual);
  assert.equal(
    actual.optimizadorFsrs.ejecuciones.length,
    antes + 1,
    'El siguiente bucle no vuelve a ejecutar el optimizador',
  );
});

// --- PLAN-8.5: lo que ve la persona ---------------------------------------------------------------------------------

Then('ve la fecha {fecha} y los {int} repasos', (fecha: string, repasos: number) => {
  const optimizacion = presente(lineaDePesos(mundo()).optimizacion, 'la última optimización de los pesos');
  assert.equal(optimizacion.fecha, fecha, 'Fecha de la última optimización');
  assert.equal(optimizacion.repasos, repasos, 'Repasos de la última optimización');
});

/** Un peso de «Ajustes» tiene valor antiguo y el nuevo es el que devolvió el optimizador. */
function esperarPesoAntiguoYNuevo(peso: PesoComparado, esperado: { posicion: number; nuevoEsperado: number }): void {
  assert.ok(Number.isFinite(peso.antiguo), `El peso ${String(esperado.posicion)} no tiene valor antiguo`);
  esperarCasiIgual(peso.nuevo, esperado.nuevoEsperado, `peso nuevo ${String(esperado.posicion)}`);
}

Then('ve los {int} pesos, cada uno con su valor antiguo y su valor nuevo', (cantidad: number) => {
  const actual = mundo();
  const optimizacion = presente(lineaDePesos(actual).optimizacion, 'la última optimización de los pesos');
  assert.equal(optimizacion.pesos.length, cantidad, 'Pesos que enseña «Ajustes»');
  assert.equal(cantidad, PESOS_DE_FSRS, 'Los pesos de FSRS son 21');
  optimizacion.pesos.forEach((peso, posicion) => {
    esperarPesoAntiguoYNuevo(peso, {
      posicion: posicion + 1,
      nuevoEsperado: presente(actual.optimizadorFsrs.respuesta[posicion], `el peso ${String(posicion + 1)}`),
    });
  });
});
