import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { GrupoDeItems } from '../../../src/aplicacion/bucl/bucle.ts';
import { ejecutarBucleSemanal } from '../soporte/acciones.ts';
import { responderGrupo } from '../soporte/calibracion.ts';
import { comprobarSoloLaCabecera, exportarTexto, leerCsv, ultimoCsv } from '../soporte/csv.ts';
import { OBJETIVO } from '../soporte/experimento.ts';
import { abrirLaTarjeta, conTarjetaEnElResultado } from '../soporte/instrumentacion.ts';
import { mundo } from '../soporte/mundo.ts';
import { instanteUtc } from '../soporte/reloj.ts';
import { acertar } from '../soporte/tarjetas.ts';
import type { AciertosDeTotal } from '../soporte/tipos-de-tarjetas.ts';

// Pasos de lo que registran las pantallas de calibración y las tarjetas abiertas (INST-1.10 a INST-1.15):
// pantallas_calibracion.csv y tarjetas_abiertas.csv.

/** La confianza con la que responde la persona: estos escenarios cuentan ítems y aciertos, no confianza. */
const CONFIANZA_DE_LOS_ITEMS = 50;

// --- Lo que respondió la persona y cuándo se ejecuta el bucle (INST-1.10, INST-1.11) ----------------

function respondio(grupo: GrupoDeItems, respuestas: { objetivo: string; total: number; aciertos: number }): void {
  const actual = mundo();
  actual.preparar(() => {
    responderGrupo(actual, { ...respuestas, grupo, confianza: CONFIANZA_DE_LOS_ITEMS });
  });
}

Given(
  'que en {objetivo} la persona respondió {int} ítems no reservados y acertó {int}',
  (objetivo: string, total: number, aciertos: number) => {
    respondio('practicados', { objetivo, total, aciertos });
  },
);

Given(
  'que respondió {int} ítems reservados de {objetivo} y acertó {int}',
  (total: number, objetivo: string, aciertos: number) => {
    respondio('reservados', { objetivo, total, aciertos });
  },
);

Given('que en {objetivo} respondió {int} ítems no reservados', (objetivo: string, total: number) => {
  respondio('practicados', { objetivo, total, aciertos: 0 });
});

Given('que la persona acertó {aciertos_de_total}', (cuenta: AciertosDeTotal) => {
  acertar(mundo(), cuenta);
});

// Solo ejecuta el bucle, sin terminarlo (INST-1.10 y 1.11). El de `instrumentacion-parametros.ts` (INST-5.5) lo termina.
When('el {instante} se ejecuta el bucle semanal', (instante: Date) => {
  const actual = mundo();
  actual.listo();
  actual.reloj.fijar(instante);
  ejecutarBucleSemanal(actual);
});

Then('no tiene ninguna fila con la pantalla {texto}', (pantalla: string) => {
  const suyas = ultimoCsv(mundo()).filas.filter((fila) => fila['pantalla'] === pantalla);
  assert.deepEqual(suyas, [], `El fichero tiene filas de la pantalla «${pantalla}»`);
});

// --- Las tarjetas abiertas (INST-1.12 a INST-1.14) ---------------------------------------------------

Given(
  'que el ítem {item} de {objetivo} tiene una tarjeta {texto} en el resultado de un experimento',
  (item: string, objetivo: string, etiqueta: string) => {
    assert.equal(objetivo, OBJETIVO, 'El experimento es del objetivo O2');
    conTarjetaEnElResultado(mundo(), { item, etiqueta });
  },
);

When('el {instante} la persona abre la tarjeta de {item}', (instante: Date, item: string) => {
  abrirLaTarjeta(mundo(), { item, en: instante });
});

// «… el 2026-03-30 a las 10:05:00 y otra vez a las 10:07:00»: la segunda hora es del mismo día.
When(
  /^la persona abre la tarjeta de ([A-Z]\d+) el (\d{4}-\d{2}-\d{2} a las \d{2}:\d{2}:\d{2}) y otra vez a las (\d{2}:\d{2}:\d{2})$/,
  (item: string, primera: string, hora: string) => {
    const [fecha = '', horaDeLaPrimera = ''] = primera.split(' a las ');
    for (const cuando of [horaDeLaPrimera, hora]) {
      abrirLaTarjeta(mundo(), { item, en: instanteUtc(fecha, cuando) });
    }
  },
);

Then(
  'tiene dos filas de {item}, una con la fecha {word} y otra con la {word}',
  (item: string, primera: string, segunda: string) => {
    const fechas = ultimoCsv(mundo())
      .filas.filter((fila) => fila['item'] === item)
      .map((fila) => fila['fecha']);
    assert.deepEqual(fechas, [primera, segunda]);
  },
);

// --- Sin ningún bucle ejecutado (INST-1.15) ---------------------------------------------------------

Given('que la persona no ha ejecutado ningún bucle semanal', () => {
  // Es el estado de partida: todavía no se ha ejecutado ninguno.
});

When('exporta {fichero} y {fichero}', (primero: string, segundo: string) => {
  const actual = mundo();
  actual.instrumentacion.csvs = [exportarTexto(actual, primero), exportarTexto(actual, segundo)];
});

Then('los dos ficheros tienen solo la fila de cabecera', () => {
  const { csvs } = mundo().instrumentacion;
  assert.equal(csvs.length, 2, 'No se exportaron dos ficheros');
  for (const csv of csvs) {
    comprobarSoloLaCabecera(leerCsv(csv));
  }
});
