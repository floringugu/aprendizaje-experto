import assert from 'node:assert/strict';
import { Given, Then, When, defineParameterType } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import type { CodigoDeFalta } from '../../../src/aplicacion/tare/examen-final.ts';
import { presente } from '../soporte/comprobar.ts';
import {
  dominarTodos,
  empezarSiPendiente,
  examenValido,
  faltasDelExamen,
  sembrarPorAcierto,
} from '../soporte/examen-final.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { instanteUtc, soloFecha } from '../soporte/reloj.ts';

// Pasos de los exámenes finales ya entregados: el que se entrega solo al acabarse el tiempo (TARE-2.10) y
// los que dan el nivel experto (TARE-3). Los exámenes de TARE-3 se siembran ya corregidos, con el acierto
// que dice el escenario; el que repite una pregunta ya vista lo devuelve la IA de prueba.

const RESPUESTA_CUALQUIERA = 'b';
const PORCENTAJE = 100;
const ITEM_DEL_CONTENIDO = 'I1';
const ITEMS_POR_OBJETIVO = 5;
const ENUNCIADO_DEL_ITEM = 'con el mismo enunciado que el ítem I1 de O1 del contenido';
const ENUNCIADO_DE_EXAMEN = 'con el mismo enunciado que una pregunta del examen del 2026-01-15';
const PREGUNTA_DEL_EXAMEN_ANTERIOR = 'Pregunta 1 del examen del 2026-01-15';

interface PreguntaVista {
  readonly enunciado: (actual: Mundo) => string;
  readonly falta: CodigoDeFalta;
}

const VISTAS: Readonly<Record<string, PreguntaVista>> = {
  [ENUNCIADO_DEL_ITEM]: {
    enunciado: (actual) => actual.contenido().asegurarItem(ITEM_DEL_CONTENIDO, 'O1').enunciado,
    falta: 'repite_enunciado_del_contenido',
  },
  [ENUNCIADO_DE_EXAMEN]: {
    enunciado: () => PREGUNTA_DEL_EXAMEN_ANTERIOR,
    falta: 'repite_enunciado_de_examen_anterior',
  },
};

defineParameterType({
  name: 'pregunta_vista',
  regexp: new RegExp(`${ENUNCIADO_DEL_ITEM}|${ENUNCIADO_DE_EXAMEN}`),
  transformer: (frase: string): PreguntaVista => presente(VISTAS[frase], frase),
});

/** El instante de hoy (la fecha del reloj de prueba) a esa hora. */
function hoyALas(actual: Mundo, hora: string): Date {
  return instanteUtc(soloFecha(actual.reloj.ahora()), hora);
}

// --- TARE-2.10: el tiempo se acaba con la aplicación cerrada ------------------------------------------------

Given(
  'que la persona empezó a las {hora} un examen final de {int} preguntas y {int} minutos',
  (hora: string, preguntas: number, minutos: number) => {
    const actual = mundo();
    actual.pantallas.persistente = true;
    const valido = examenValido(actual);
    assert.equal(valido.preguntas.length, preguntas);
    const examen = {
      ...valido,
      modelos: valido.modelos.map((modelo) => ({ ...modelo, minutos })),
      duracion: { minutos, propuesta_por_la_ia: false },
    };
    actual.tareas.examenDeLaIa = examen;
    actual.prepararAsincrono(async () => {
      dominarTodos(actual);
      actual.reloj.fijar(hoyALas(actual, hora));
      actual.externos.iaDeExamenes.respuestaExamen = examen;
      actual.tareas.resultadoEmpezar = aceptado(
        await actual.aplicacion().empezarExamenFinal({ dominio: actual.dominio }),
      );
    });
  },
);

Given('que respondió {int} preguntas y cerró la aplicación a las {hora}', (respondidas: number, hora: string) => {
  const actual = mundo();
  const examen = presente(actual.tareas.examenDeLaIa, 'el examen que empezó la persona');
  actual.tareas.respondidas = examen.preguntas.slice(0, respondidas).map((pregunta) => pregunta.id);
  actual.prepararAsincrono(() => {
    actual.tareas.respondidas.forEach((pregunta) => {
      const peticion = { dominio: actual.dominio, pregunta, respuesta: RESPUESTA_CUALQUIERA };
      aceptado(actual.aplicacion().responderPreguntaDelExamen(peticion));
    });
    actual.reloj.fijar(hoyALas(actual, hora));
    return Promise.resolve();
  });
});

When('abre la aplicación a las {hora}', async (hora: string) => {
  const actual = mundo();
  await actual.listoAsincrono();
  actual.reloj.fijar(hoyALas(actual, hora));
  actual.reiniciarServidor();
});

Then('el examen está entregado con sus {int} respuestas', (respuestas: number) => {
  const actual = mundo();
  const estado = aceptado(actual.listo().consultarExamenFinal({ dominio: actual.dominio }));
  assert.equal(estado.entregado, true, 'El examen sigue en curso');
  assert.equal(estado.respuestas, respuestas);
});

Then('las {int} preguntas sin responder cuentan como falladas', (sinResponder: number) => {
  const actual = mundo();
  const estado = aceptado(actual.listo().consultarExamenFinal({ dominio: actual.dominio }));
  assert.equal(estado.entregado, true, 'El examen sigue en curso');
  assert.equal(estado.sinResponder, sinResponder);
  const resultado = aceptado(actual.listo().consultarResultadoExamenFinal({ dominio: actual.dominio }));
  const noRespondidas = resultado.preguntas.filter((pregunta) => !actual.tareas.respondidas.includes(pregunta.id));
  assert.equal(noRespondidas.length, sinResponder);
  noRespondidas.forEach((pregunta) => {
    assert.equal(pregunta.resultado, 'fallada', `${pregunta.id} sin responder no cuenta como fallada`);
  });
});

// --- TARE-3: los exámenes que dan el nivel experto ----------------------------------------------------------

/** «85 %» → 0,85. */
function aFraccion(acierto: string): number {
  return Number(acierto.replace('%', '').trim()) / PORCENTAJE;
}

function sembrarExamenDe(dominio: string, fecha: string, acierto: number): void {
  const actual = mundo();
  assert.equal(actual.dominio, dominio);
  actual.preparar(() => {
    sembrarPorAcierto(actual, fecha, acierto);
  });
}

Given('estos exámenes finales de {texto}:', (dominio: string, tabla: DataTable) => {
  tabla.hashes().forEach((fila) => {
    sembrarExamenDe(dominio, fila['fecha'] ?? '', aFraccion(fila['acierto'] ?? ''));
  });
});

Given('un examen final de {texto} del {fecha} con un acierto del {fraccion}', sembrarExamenDe);

Given('otro examen final de {texto} del {fecha} con un acierto del {fraccion}', sembrarExamenDe);

Given('que no ha aprobado ningún examen final', () => {
  const actual = mundo();
  actual.preparar(() => {
    const resultado = actual.aplicacion().consultarResultadoExamenFinal({ dominio: actual.dominio });
    assert.equal(resultado.ok, false, 'La aplicación dice que ya hay un examen final entregado');
  });
});

When('la IA devuelve un examen con una pregunta {pregunta_vista}', async (vista: PreguntaVista) => {
  const actual = mundo();
  const valido = examenValido(actual);
  const enunciado = vista.enunciado(actual);
  // Los antecedentes de TARE-3 no dan ítems a O1, O2 y O3: sin ellos «están dominados» no domina nada. Se
  // aseguran antes de la cola, que es donde ese paso los domina.
  actual.prepararAntes(() => {
    actual.contenido().asegurarItemsPorObjetivo(ITEMS_POR_OBJETIVO);
  });
  actual.tareas.examenDeLaIa = {
    ...valido,
    preguntas: valido.preguntas.map((pregunta, posicion) => (posicion === 0 ? { ...pregunta, enunciado } : pregunta)),
  };
  actual.tareas.faltaEsperada = vista.falta;
  await empezarSiPendiente(actual);
});

Then('le indica que el examen repetía una pregunta ya vista y le ofrece pedirlo otra vez', async () => {
  const actual = mundo();
  await empezarSiPendiente(actual);
  const falta = presente(actual.tareas.faltaEsperada, 'la pregunta ya vista');
  assert.ok(faltasDelExamen(actual).codigos.includes(falta), `La aplicación no dijo que faltaba «${falta}»`);
  assert.equal(faltasDelExamen(actual).ofrece, 'pedirlo_otra_vez');
});
