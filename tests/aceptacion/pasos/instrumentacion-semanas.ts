import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import { esperarCasiIgual, presente } from '../soporte/comprobar.ts';
import { exportar } from '../soporte/csv.ts';
import {
  agregarSemanasAntes,
  agregarSemanasDespues,
  compararElDominio,
  diferenciaDeLaSemanaDel,
  escenarioSemanas,
  planDe,
  programarBucles,
  programarPrimeraPantalla,
  separarLasSemanas,
} from '../soporte/instrumentacion-bucles.ts';
import type { PlanDeSemanas, RespuestasDeLaSemana } from '../soporte/instrumentacion-bucles.ts';
import { comparar } from '../soporte/instrumentacion-semanas.ts';
import type { Comparacion, SemanasSeparadas } from '../soporte/instrumentacion-semanas.ts';
import { mundo } from '../soporte/mundo.ts';
import { soloFecha } from '../soporte/reloj.ts';

// Pasos de la comparación de la confianza y el acierto por semanas, antes y después de la primera pantalla
// (INST-3). La aplicación no la calcula: los «Dado» dejan a la persona con sus bucles y respuestas por los caminos
// de verdad y los «Entonces» comprueban, con la calculadora de la persona, lo que sale de la exportación.

/** Una semana con respuestas cuya diferencia no importa al escenario. */
const DIFERENCIA_CUALQUIERA = 10;
/** La semana de INST-3.5 que sí tiene respuestas, y la «después» con la que se compara. */
const DIFERENCIA_ANTES_DE_INST_3_5 = 20;
/** INST-3.7: dos semanas «antes» y dos «después», todas con una diferencia distinta. */
const ANTES_DE_INST_3_7 = [30, 20];
const DESPUES_DE_INST_3_7 = [10, -20];
/** En INST-3.3 la primera pantalla sale en el segundo bucle del dominio que la tiene. */
const BUCLE_DE_LA_PRIMERA_PANTALLA = 1;

function dominioDelEscenario(): PlanDeSemanas {
  const actual = mundo();
  return planDe(actual, actual.dominio);
}

function fechasDe(frase: string): string[] {
  return [...frase.matchAll(/\d{4}-\d{2}-\d{2}/g)].map((coincidencia) => coincidencia[0]);
}

function dominiosDe(frase: string): string[] {
  return [...frase.matchAll(/«([^»]*)»/g)].map((coincidencia) => coincidencia[1] ?? '');
}

function signo(puntos: string): number {
  return Number(puntos);
}

// --- INST-3.1: la diferencia de una semana ---------------------------------------------------------

// La tabla de INST usa `true` y `false`; las respuestas del escenario de CALI usan `sí` y `no`.
Given(
  'que respuestas.csv tiene estas filas entre el bucle del {fecha} y el del {fecha}:',
  (primero: string, segundo: string, tabla: DataTable) => {
    const plan = dominioDelEscenario();
    programarBucles(plan, [primero, segundo]);
    plan.semanas[1] = tabla.hashes().map((fila, posicion) => ({
      ítem: `I${String(posicion + 1)}`,
      contexto: fila['contexto'] ?? 'practica',
      confianza: fila['confianza'] ?? '',
      correcta: fila['correcta'] === 'true' ? 'sí' : 'no',
    }));
  },
);

When('se calcula la diferencia de la semana del bucle del {fecha}', (fecha: string) => {
  const actual = mundo();
  escenarioSemanas(actual).semana = diferenciaDeLaSemanaDel(actual, fecha);
});

Then(
  'es de {word} puntos, con una confianza media del {fraccion} y un acierto del {fraccion}',
  (puntos: string, confianza: number, acierto: number) => {
    const semana = presente(escenarioSemanas(mundo()).semana, 'la diferencia de la semana');
    esperarCasiIgual(semana.diferencia, signo(puntos), 'diferencia de la semana');
    esperarCasiIgual(semana.confianzaMedia, confianza * 100, 'confianza media de la semana');
    esperarCasiIgual(semana.acierto, acierto * 100, 'acierto de la semana');
  },
);

// --- INST-3.2 y INST-3.3: el corte --------------------------------------------------------------------

// «el 2026-03-09, el 2026-03-16 y el 2026-03-23» y, si hay, «en los dominios «ficticio» y «ficticio_b»».
Given(
  /^que los bucles semanales se ejecutaron el (.+?)(?: en los dominios (.+))?$/,
  (fechas: string, dominios: string | null) => {
    const actual = mundo();
    for (const dominio of dominios === null ? [actual.dominio] : dominiosDe(dominios)) {
      programarBucles(planDe(actual, dominio), fechasDe(fechas));
    }
  },
);

Given(
  'que la primera fila de pantallas_calibracion.csv del dominio {texto} es del bucle del {fecha}',
  (dominio: string, fecha: string) => {
    programarPrimeraPantalla(planDe(mundo(), dominio), fecha);
  },
);

Given('que pantallas_calibracion.csv solo tiene filas del dominio {texto}', (dominio: string) => {
  const plan = planDe(mundo(), dominio);
  const fecha = presente(
    plan.fechas[BUCLE_DE_LA_PRIMERA_PANTALLA],
    `el bucle ${String(BUCLE_DE_LA_PRIMERA_PANTALLA + 1)}`,
  );
  programarPrimeraPantalla(plan, fecha);
});

When('se separan las semanas del dominio {texto}', (dominio: string) => {
  separarLasSemanas(mundo(), dominio);
});

When('se separan las semanas de cada dominio', () => {
  const actual = mundo();
  for (const dominio of escenarioSemanas(actual).planes.keys()) {
    separarLasSemanas(actual, dominio);
  }
});

function separadasDelEscenario(dominio = mundo().dominio): SemanasSeparadas {
  return presente(escenarioSemanas(mundo()).separadas.get(dominio), `las semanas separadas de ${dominio}`);
}

Then(
  'las semanas «antes» son las que cerraron los bucles del {fecha} y del {fecha}',
  (primero: string, segundo: string) => {
    assert.deepEqual(
      separadasDelEscenario().antes.map((semana) => soloFecha(semana.cierre)),
      [primero, segundo],
    );
  },
);

Then('la semana «después» es la que cerró el bucle del {fecha}', (fecha: string) => {
  assert.deepEqual(
    separadasDelEscenario().despues.map((semana) => soloFecha(semana.cierre)),
    [fecha],
  );
});

Then('el dominio {texto} tiene todas sus semanas «antes» y ninguna «después»', (dominio: string) => {
  const separadas = separadasDelEscenario(dominio);
  assert.equal(separadas.antes.length, planDe(mundo(), dominio).fechas.length);
  assert.ok(separadas.antes.length > 0, `${dominio} no tiene ninguna semana`);
  assert.deepEqual(separadas.despues, []);
});

Then('no hay comparación para {texto}', (dominio: string) => {
  assert.equal(compararElDominio(mundo(), dominio), undefined);
});

// --- INST-3.4 a INST-3.6: la comparación --------------------------------------------------------------

function repetir(veces: number): RespuestasDeLaSemana[] {
  return Array.from({ length: veces }, () => DIFERENCIA_CUALQUIERA);
}

Given(
  'que el dominio {texto} tiene {int} semanas «antes» con respuestas y {int} «después» con respuestas',
  (dominio: string, antes: number, despues: number) => {
    const plan = planDe(mundo(), dominio);
    agregarSemanasAntes(plan, repetir(antes));
    agregarSemanasDespues(plan, repetir(despues));
  },
);

Given('que las semanas «antes» del dominio {texto} son dos y solo una tiene respuestas', (dominio: string) => {
  agregarSemanasAntes(planDe(mundo(), dominio), [undefined, DIFERENCIA_ANTES_DE_INST_3_5]);
});

Given('que hay una semana «después» con respuestas', () => {
  agregarSemanasDespues(dominioDelEscenario(), [DIFERENCIA_CUALQUIERA]);
});

Given('que las semanas «antes» tienen diferencias de {word} y {word} puntos', (primera: string, segunda: string) => {
  agregarSemanasAntes(dominioDelEscenario(), [signo(primera), signo(segunda)]);
});

Given('que las semanas «después» tienen diferencias de {word} y {word} puntos', (primera: string, segunda: string) => {
  agregarSemanasDespues(dominioDelEscenario(), [signo(primera), signo(segunda)]);
});

When('se compara la diferencia entre confianza y acierto', () => {
  const actual = mundo();
  compararElDominio(actual, actual.dominio);
});

function comparacionDelEscenario(): Comparacion {
  const comparado = presente(escenarioSemanas(mundo()).comparado, 'la comparación');
  return presente(comparado.comparacion, 'una comparación');
}

Then('no hay con qué comparar', () => {
  const comparado = presente(escenarioSemanas(mundo()).comparado, 'la comparación');
  assert.equal(comparado.comparacion, undefined);
});

Then('se comparan las dos semanas', () => {
  const { antes, despues } = comparacionDelEscenario();
  assert.deepEqual([antes.semanas, despues.semanas], [1, 1]);
});

Then('la media de las semanas «antes» es la de la semana con respuestas', () => {
  const { antes } = comparacionDelEscenario();
  assert.equal(antes.semanas, 1, 'La semana sin respuestas cuenta');
  esperarCasiIgual(antes.diferenciaMedia, DIFERENCIA_ANTES_DE_INST_3_5, 'diferencia media de las semanas «antes»');
});

Then('la diferencia media pasa de {word} a {word} puntos', (antes: string, despues: string) => {
  const comparacion = comparacionDelEscenario();
  esperarCasiIgual(comparacion.antes.diferenciaMedia, signo(antes), 'diferencia media «antes»');
  esperarCasiIgual(comparacion.despues.diferenciaMedia, signo(despues), 'diferencia media «después»');
});

Then('la distancia media pasa de {int} a {int} puntos', (antes: number, despues: number) => {
  const comparacion = comparacionDelEscenario();
  esperarCasiIgual(comparacion.antes.distanciaMedia, antes, 'distancia media «antes»');
  esperarCasiIgual(comparacion.despues.distanciaMedia, despues, 'distancia media «después»');
});

// --- INST-3.7: la comparación no se enseña ------------------------------------------------------------

Given(
  'que el dominio {texto} tiene dos semanas «antes» y dos «después» con diferencias distintas',
  (dominio: string) => {
    const plan = planDe(mundo(), dominio);
    agregarSemanasAntes(plan, ANTES_DE_INST_3_7);
    agregarSemanasDespues(plan, DESPUES_DE_INST_3_7);
    plan.abierta = true;
  },
);

/** Una clave o un texto del bucle que hablaría de las semanas anteriores y posteriores a la primera pantalla. */
const COMPARACION_DEL_BUCLE =
  /"(?:comparacion|comparación|antes|despues|después)":|primera pantalla|semanas? (?:anteriores|posteriores)|antes y después|(?:antes|después) de (?:la|las) pantallas?/i;

Then('ningún paso del bucle compara las semanas anteriores y posteriores a la primera pantalla', () => {
  const bucle = JSON.stringify(presente(mundo().bucle.resultado, 'el resultado del bucle semanal'));
  assert.doesNotMatch(bucle, COMPARACION_DEL_BUCLE, 'El bucle semanal enseña una comparación antes y después');
});

// Solo se dan a la calculadora esos dos CSV, y la comparación que sale es la de las diferencias del escenario.
Then('la comparación solo se puede sacar de respuestas.csv y pantallas_calibracion.csv', () => {
  const actual = mundo();
  assert.ok(exportar(actual, 'respuestas.csv').filas.length > 0, 'respuestas.csv no tiene filas');
  assert.ok(exportar(actual, 'pantallas_calibracion.csv').filas.length > 0, 'pantallas_calibracion.csv no tiene filas');
  assert.deepEqual(compararElDominio(actual, actual.dominio), comparar(ANTES_DE_INST_3_7, DESPUES_DE_INST_3_7));
});
