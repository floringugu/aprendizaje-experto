import assert from 'node:assert/strict';
import { Given, Then, When, defineParameterType } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import type { PreguntaAbiertaDeLaIa } from '../../../src/aplicacion/tare/examen-final.ts';
import { filasDelDominio } from '../soporte/csv.ts';
import { dominarTodos, preguntaAbierta, responderYEntregar } from '../soporte/examen-final.ts';
import { mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';

// Pasos de INST-1.4: un examen final ocupa una fila por pregunta cerrada y otra por criterio de cada
// pregunta abierta en examenes_finales.csv. Usan el soporte del examen de TARE sin cambiarlo. Como
// `examen-correccion.ts`, las preguntas de los antecedentes van a `preguntasDePartida` y la persona
// responde y entrega cuando el «Cuando» ya dijo cuándo; la IA de prueba corrige cuando el siguiente «Cuando»
// dice qué da en cada criterio.

const ITEMS_POR_OBJETIVO = 5;
const PASADAS_DE_CORRECCION = 3;
const JUSTIFICACION_DE_LA_IA = 'Justificación de la IA';

/** Los niveles que da la IA en cada pasada de un criterio, en orden. */
type NivelesPorCriterio = ReadonlyMap<string, readonly number[]>;

/** Lo que la IA de prueba da en cada criterio; lo guarda el «Cuando» de la corrección. */
let correccionDeLaIa: NivelesPorCriterio = new Map();

// --- Tipos de parámetro de INST-1.4 ------------------------------------------------------------------

interface CerradaDelEscenario {
  readonly id: string;
  readonly objetivo: string;
  readonly enunciado: string;
  readonly correcta: string;
}

interface AbiertaDelEscenario {
  readonly id: string;
  readonly objetivo: string;
  readonly enunciado: string;
  readonly criterios: readonly { readonly criterio: string; readonly nivelQueBasta: number }[];
}

const NIVELES = String.raw`\d+(?:, \d+)*(?: y \d+)?`;

const separarNiveles = (frase: string): readonly number[] => frase.split(/, | y /).map(Number);

// «la pregunta cerrada P1, de O1, «¿Qué es A?», cuya correcta es «b»»
defineParameterType({
  name: 'cerrada_del_escenario',
  regexp: /la pregunta cerrada ([A-Z]\d+), de (O\d+), «([^»]*)», cuya correcta es «([^»]*)»/,
  transformer: (...[id = '', objetivo = '', enunciado = '', correcta = '']: string[]): CerradaDelEscenario => ({
    id,
    objetivo,
    enunciado,
    correcta,
  }),
});

// «P2, de O2, «Argumenta B.», cuya rúbrica tiene los criterios «Argumento», en el que basta el nivel 2,
// y «Ejemplo», en el que basta el nivel 1»
defineParameterType({
  name: 'abierta_del_escenario',
  regexp:
    /([A-Z]\d+), de (O\d+), «([^»]*)», cuya rúbrica tiene los criterios «([^»]*)», en el que basta el nivel (\d+), y «([^»]*)», en el que basta el nivel (\d+)/,
  transformer: (
    ...[
      id = '',
      objetivo = '',
      enunciado = '',
      primero = '',
      nivelDelPrimero = '',
      segundo = '',
      nivelDelSegundo = '',
    ]: string[]
  ): AbiertaDelEscenario => ({
    id,
    objetivo,
    enunciado,
    criterios: [
      { criterio: primero, nivelQueBasta: Number(nivelDelPrimero) },
      { criterio: segundo, nivelQueBasta: Number(nivelDelSegundo) },
    ],
  }),
});

// ««b» en P1 y «Porque C.» en P2» → { P1: 'b', P2: 'Porque C.' }
defineParameterType({
  name: 'respuestas_del_examen',
  regexp: /«([^»]*)» en ([A-Z]\d+) y «([^»]*)» en ([A-Z]\d+)/,
  transformer: (...[primera = '', idPrimera = '', segunda = '', idSegunda = '']: string[]) => ({
    [idPrimera]: primera,
    [idSegunda]: segunda,
  }),
});

// «en «Argumento» los niveles 1, 1 y 2, y en «Ejemplo» los niveles 1, 1 y 0»
defineParameterType({
  name: 'niveles_por_criterio',
  regexp: new RegExp(`en «([^»]*)» los niveles (${NIVELES}), y en «([^»]*)» los niveles (${NIVELES})`),
  transformer: (...[primero = '', nivelesDelPrimero = '', segundo = '', nivelesDelSegundo = '']: string[]) =>
    new Map<string, readonly number[]>([
      [primero, separarNiveles(nivelesDelPrimero)],
      [segundo, separarNiveles(nivelesDelSegundo)],
    ]),
});

// --- Antecedentes (INST-1.4) -----------------------------------------------------------------------

Given(
  'que el primer examen final de {texto} tiene {cerrada_del_escenario}',
  (dominio: string, cerrada: CerradaDelEscenario) => {
    const actual = mundo();
    assert.equal(actual.dominio, dominio);
    actual.tareas.preguntasDePartida = [
      ...actual.tareas.preguntasDePartida,
      { tipo: 'cerrada', ...cerrada, opciones: ['a', 'b', 'c'] },
    ];
  },
);

Given('la pregunta abierta {abierta_del_escenario}', (pregunta: AbiertaDelEscenario) => {
  const actual = mundo();
  const base = preguntaAbierta(pregunta.id, pregunta.objetivo);
  const niveles = base.rubrica[0]?.niveles ?? [];
  const abierta: PreguntaAbiertaDeLaIa = {
    ...base,
    enunciado: pregunta.enunciado,
    rubrica: pregunta.criterios.map(({ criterio, nivelQueBasta }) => ({
      criterio,
      niveles,
      nivel_que_basta: nivelQueBasta,
    })),
  };
  actual.tareas.preguntasDePartida = [...actual.tareas.preguntasDePartida, abierta];
  quedarseConLosObjetivosDelExamen(actual);
});

/**
 * El examen tiene que cubrir todos los objetivos del dominio (TARE-2), y el de INST-1.4 solo tiene dos
 * preguntas: el dominio se queda con los objetivos que cubre, y no salen filas de relleno. Va ya, antes de que
 * la cola de preparación abra el dominio.
 */
function quedarseConLosObjetivosDelExamen(actual: Mundo): void {
  const cubiertos = [...new Set(actual.tareas.preguntasDePartida.map((pregunta) => pregunta.objetivo))];
  actual.contenido().fijarObjetivos(cubiertos);
  actual.contenido().asegurarItemsPorObjetivo(ITEMS_POR_OBJETIVO);
}

// --- Entregar y corregir -----------------------------------------------------------------------------

/**
 * La persona domina los objetivos y, en el instante dado, empieza el examen, responde y lo entrega. Domina
 * antes de fijar el reloj, porque practicar lo adelanta, y el examen debe quedar fechado en `instante`.
 */
async function entregarEn(actual: Mundo, instante: Date, respuestas: Readonly<Record<string, string>>): Promise<void> {
  dominarTodos(actual);
  actual.reloj.fijar(instante);
  actual.externos.iaDeExamenes.correccion = (_peticion, vez) => ({
    criterios: [...correccionDeLaIa].map(([criterio, niveles]) => ({
      criterio,
      nivel: niveles[vez - 1] ?? -1,
      justificacion: JUSTIFICACION_DE_LA_IA,
    })),
  });
  await responderYEntregar(actual, respuestas);
}

When(
  'el {instante} la persona entrega el examen con {respuestas_del_examen}',
  (instante: Date, respuestas: Readonly<Record<string, string>>) => {
    const actual = mundo();
    actual.prepararAsincrono(() => entregarEn(actual, instante, respuestas));
  },
);

When(
  'la IA corrige {item} tres veces y da {niveles_por_criterio}',
  async (_pregunta: string, niveles: NivelesPorCriterio) => {
    niveles.forEach((dados) => {
      assert.equal(dados.length, PASADAS_DE_CORRECCION);
    });
    correccionDeLaIa = niveles;
    await mundo().listoAsincrono();
  },
);

// --- Lo que exporta (INST-1.4) -----------------------------------------------------------------------

Then('examenes_finales.csv tiene estas filas:', (tabla: DataTable) => {
  assert.deepEqual(filasDelDominio(mundo(), 'examenes_finales.csv'), tabla.hashes());
});
