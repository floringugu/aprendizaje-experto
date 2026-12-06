import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { CodigoAviso, NivelExperto } from '../../../src/aplicacion/tare/tareas.ts';
import { responder } from '../soporte/acciones.ts';
import { presente } from '../soporte/comprobar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import { MS_POR_DIA } from '../soporte/reloj.ts';

// Pasos del nivel experto (TARE-3): lo dan los exámenes finales aprobados, nunca el tiempo practicando
// en la aplicación ni dominar los objetivos.

const ITEM_INICIAL = 'I1';
const DIAS_POR_ANIO = 365;
const ITEMS_DE_USO = Array.from({ length: 50 }, (_, posicion) => `I${String(posicion + 1)}`);
const TEXTO_NIVEL_EXPERTO = 'Nivel experto según los exámenes finales de la app';
const TEXTO_NO_DA_TITULOS =
  'Esta aplicación te ayuda a estudiar con técnicas que respalda la investigación. No da títulos ni acredita ' +
  'conocimientos reglados: para eso tienes que examinarte en tu universidad o ante quien corresponda.';
const AVISO_CONVENCION: CodigoAviso = 'definicion_es_convencion_no_estandar';
const AVISO_NO_DA_TITULOS: CodigoAviso = 'no_da_titulos';

function nivelActual(): NivelExperto {
  return presente(mundo().tareas.nivel, 'el nivel de la persona');
}

function evaluarNivel(): void {
  const actual = mundo();
  actual.tareas.nivel = aceptado(actual.listo().evaluarNivelExperto({ dominio: actual.dominio }));
}

// --- Estado de partida -------------------------------------------------------------------------------

/**
 * La persona ha usado la aplicación durante `anios` años. Responde un ítem al día, todos acertados, y
 * no los `items` de la frase: cada respuesta tarda más que la anterior (aprox. 7 s a las 800), y 20000
 * seguidas pasan de los 10 minutos. Lo que prueba TARE-3.4 es que el tiempo de uso y el volumen de
 * práctica no dan el nivel, y eso ya lo muestran los dos años de días con respuestas.
 */
Given('que la persona ha respondido {int} ítems durante {int} años', (items: number, anios: number) => {
  const actual = mundo();
  ITEMS_DE_USO.forEach((item) => actual.contenido().asegurarItem(item));
  actual.preparar(() => {
    const dias = Math.min(anios * DIAS_POR_ANIO, items);
    const hoy = actual.reloj.ahora().getTime();
    for (let dia = 0; dia < dias; dia += 1) {
      actual.reloj.fijar(new Date(hoy - (dias - dia) * MS_POR_DIA));
      responder(actual, { item: ITEMS_DE_USO[dia % ITEMS_DE_USO.length] ?? ITEM_INICIAL, correcta: true });
    }
    actual.reloj.fijar(new Date(hoy));
  });
});

// --- Consultar el nivel ------------------------------------------------------------------------------

When('la aplicación evalúa el nivel experto', evaluarNivel);

When('consulta su nivel', evaluarNivel);

Then('la aplicación dice {texto}', (texto: string) => {
  assert.equal(texto, TEXTO_NIVEL_EXPERTO);
  assert.equal(nivelActual().cumpleDefinicionOperativa, true);
});

Then('al lado enseña el aviso {texto}', (texto: string) => {
  assert.equal(texto, TEXTO_NO_DA_TITULOS);
  assert.ok(nivelActual().avisos.includes(AVISO_NO_DA_TITULOS));
});

Then('aclara que esa definición de nivel experto es una convención propuesta, no un estándar validado', () => {
  assert.ok(nivelActual().avisos.includes(AVISO_CONVENCION));
});

Then('la persona no alcanza el nivel experto', () => {
  assert.equal(nivelActual().cumpleDefinicionOperativa, false);
});

// DOMI: dominar todos los objetivos no da el nivel experto.
Then('no figura como experta', () => {
  assert.equal(nivelActual().cumpleDefinicionOperativa, false);
});

Then('la aplicación indica que un examen final aprobado a partir del {fecha} da el nivel experto', (fecha: string) => {
  assert.equal(nivelActual().otroAprobadoDesde, fecha);
});
