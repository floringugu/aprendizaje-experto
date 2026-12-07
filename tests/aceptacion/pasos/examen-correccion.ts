import assert from 'node:assert/strict';
import { Given, Then, When, defineParameterType } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import type {
  CorreccionDePregunta,
  PreguntaAbiertaDeLaIa,
  ResultadoDePregunta,
  ResultadoDelExamen,
} from '../../../src/aplicacion/tare/examen-final.ts';
import { presente } from '../soporte/comprobar.ts';
import { describirAcierto, preguntasSembradas, responderYEntregar, sembrarExamen } from '../soporte/examen-final.ts';
import type { CorreccionVista, PreguntaDePartida } from '../soporte/escenario-tareas.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import {
  correccionDeAbierta,
  cuentaComoIntento,
  enunciadoDeAbierta,
  esAbiertaDePractica,
  fijarNivelQueBasta,
  responderYDeclarar,
  resultadoDeAbierta,
} from '../soporte/preguntas-abiertas.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { consultarCorreccionDeTarea, entregarTrabajoDeTarea, esTareaDelContenido } from '../soporte/tareas.ts';

// Pasos de la corrección del «Examen final» (TARE-4): las cerradas se corrigen solas; las abiertas, la IA
// tres veces, y la nota es la mediana. Las preguntas que nombran los antecedentes se añaden al examen
// válido de la IA de prueba; la persona responde y entrega cuando el «Cuando» ya dijo cómo corrige la IA.

const RESPUESTA_DE_LA_PERSONA = 'Respuesta de la persona';
const JUSTIFICACION_POR_DEFECTO = 'Justificación de la IA';
const TEXTO_NOTA_DUDOSA = 'Nota dudosa: no cuenta para el aprobado';
const TEXTO_NOTA_DUDOSA_EN_LA_PRACTICA = 'Nota dudosa: no cuenta para el dominio';
const PASADAS_DE_CORRECCION = 3;

interface AbiertaDeExamen {
  readonly dominio: string;
  readonly id: string;
  readonly objetivo: string;
}

// «“ficticio” con la pregunta abierta P4, de O2» (antecedentes de TARE-4).
defineParameterType({
  name: 'abierta_de_examen',
  regexp: /«([^»]+)» con la pregunta abierta ([A-Z]\d+), de (O\d+)/,
  transformer: (dominio: string, id: string, objetivo: string): AbiertaDeExamen => ({ dominio, id, objetivo }),
});

// «P1, de O1»: la pregunta y su objetivo.
defineParameterType({
  name: 'pregunta_de',
  regexp: /([A-Z]\d+), de (O\d+)/,
  transformer: (id: string, objetivo: string) => ({ id, objetivo }),
});

// «2, 2, 1» o «0, 2 y 1»: lo que da la IA en cada una de sus pasadas.
defineParameterType({
  name: 'niveles_dados',
  regexp: /\d+(?:, \d+)*(?: y \d+)?/,
  transformer: (frase: string): readonly number[] => frase.split(/, | y /).map(Number),
});

defineParameterType({
  name: 'resultado_de_pregunta',
  regexp: /acertada|fallada/,
  transformer: (frase: string): ResultadoDePregunta => (frase === 'acertada' ? 'acertada' : 'fallada'),
});

interface Cuentas {
  readonly total: number;
  readonly dudosas: number;
  readonly acertadas: number;
}

// «20 preguntas, con 2 notas dudosas y 16 preguntas acertadas» (TARE-4.4).
defineParameterType({
  name: 'cuentas_del_examen',
  regexp: /(\d+) preguntas, con (\d+) notas dudosas y (\d+) preguntas acertadas/,
  transformer: (total: string, dudosas: string, acertadas: string): Cuentas => ({
    total: Number(total),
    dudosas: Number(dudosas),
    acertadas: Number(acertadas),
  }),
});

interface MedianaDeCriterio {
  readonly criterio: string;
  readonly pregunta: string;
  readonly nivel: number;
}

// «“Argumento” en P4 es 1» (TARE-4.5).
defineParameterType({
  name: 'mediana_de_criterio',
  regexp: /«([^»]+)» en ([A-Z]\d+) es (\d+)/,
  transformer: (criterio: string, pregunta: string, nivel: string): MedianaDeCriterio => ({
    criterio,
    pregunta,
    nivel: Number(nivel),
  }),
});

defineParameterType({
  name: 'acierto',
  regexp: /sin preguntas que cuenten|\d+ de \d+ \(\d+ %\)/,
  transformer: (frase: string) => frase,
});

// --- Lo que se comparte entre los pasos ----------------------------------------------------------------------

function preguntaDePartida(actual: Mundo, id: string): PreguntaDePartida {
  return presente(
    actual.tareas.preguntasDePartida.find((pregunta) => pregunta.id === id),
    `la pregunta ${id} del examen`,
  );
}

function cambiarAbierta(
  actual: Mundo,
  id: string,
  cambio: (abierta: PreguntaAbiertaDeLaIa) => PreguntaAbiertaDeLaIa,
): void {
  actual.tareas.preguntasDePartida = actual.tareas.preguntasDePartida.map((pregunta) =>
    pregunta.id === id && pregunta.tipo === 'abierta' ? cambio(pregunta) : pregunta,
  );
}

/**
 * Deja en cola que la persona responda `id` y entregue: corre cuando el paso siguiente lo pida. Una tarea se entrega
 * (TARE-1); una abierta de la práctica se responde y se declara la confianza (RECU-7), sin examen que entregar.
 */
function responderYEntregarDespues(actual: Mundo, id: string, respuesta: string): void {
  actual.prepararAsincrono(
    esTareaDelContenido(actual, id)
      ? () => entregarTrabajoDeTarea(actual, id)
      : esAbiertaDePractica(actual, id)
        ? () => responderYDeclarar(actual, { item: id, respuesta }).then(() => undefined)
        : () => responderYEntregar(actual, { [id]: respuesta }),
  );
}

/** La IA de prueba da, en cada pasada, el nivel y la justificación de esa pasada. */
function corregirCon(
  actual: Mundo,
  criterio: string,
  pasada: (vez: number) => { nivel: number; justificacion: string },
): void {
  actual.externos.iaDeExamenes.correccion = (_peticion, vez) => ({ criterios: [{ criterio, ...pasada(vez) }] });
}

function resultadoDelExamen(actual: Mundo): ResultadoDelExamen {
  return aceptado(actual.listo().consultarResultadoExamenFinal({ dominio: actual.dominio }));
}

function resultadoDe(actual: Mundo, id: string): ResultadoDePregunta {
  if (esAbiertaDePractica(actual, id)) {
    return resultadoDeAbierta(actual, id);
  }
  const pregunta = resultadoDelExamen(actual).preguntas.find((candidata) => candidata.id === id);
  return presente(pregunta, `el resultado de ${id}`).resultado;
}

function correccionDe(actual: Mundo, pregunta: string): CorreccionDePregunta {
  if (esAbiertaDePractica(actual, pregunta)) {
    return correccionDeAbierta(actual, pregunta);
  }
  const correccion = aceptado(actual.listo().consultarCorreccionDePregunta({ dominio: actual.dominio, pregunta }));
  actual.tareas.correccion = correccion;
  return correccion;
}

/** Consulta la corrección de la pregunta o de la tarea, y la deja donde leen los pasos que enseñan lo que ve la persona. */
function consultarLaCorreccion(actual: Mundo, id: string): CorreccionVista {
  return esTareaDelContenido(actual, id) ? consultarCorreccionDeTarea(actual, id) : correccionDe(actual, id);
}

function criterioDeLaCorreccion(criterio: string): CorreccionVista['criterios'][number] {
  const correccion = presente(mundo().tareas.correccion, 'la corrección consultada');
  return presente(
    correccion.criterios.find((candidato) => candidato.criterio === criterio),
    `el criterio «${criterio}» en la corrección`,
  );
}

// --- Antecedentes ------------------------------------------------------------------------------------------

Given(
  'un examen final de {abierta_de_examen}, cuya rúbrica tiene el criterio {texto} con estos niveles:',
  (abierta: AbiertaDeExamen, criterio: string, tabla: DataTable) => {
    const actual = mundo();
    assert.equal(actual.dominio, abierta.dominio);
    const niveles = tabla
      .hashes()
      .map((fila) => ({ nivel: Number(fila['nivel']), descriptor: fila['descriptor'] ?? '' }));
    const nivelMaximo = Math.max(...niveles.map(({ nivel }) => nivel));
    const pregunta: PreguntaAbiertaDeLaIa = {
      tipo: 'abierta',
      id: abierta.id,
      objetivo: abierta.objetivo,
      enunciado: `Enunciado de ${abierta.id}`,
      rubrica: [{ criterio, niveles, nivel_que_basta: nivelMaximo }],
      respuesta_de_referencia: `Respuesta de referencia de ${abierta.id}`,
      ejemplos_por_nivel: niveles.map(({ nivel }) => ({ nivel, ejemplo: `Ejemplo de nivel ${String(nivel)}` })),
    };
    actual.tareas.preguntasDePartida = [...actual.tareas.preguntasDePartida, pregunta];
  },
);

Given('que en {texto} basta el nivel {int} para acertar {item}', (criterio: string, nivel: number, id: string) => {
  if (esAbiertaDePractica(mundo(), id)) {
    fijarNivelQueBasta(mundo(), { id, criterio, nivel });
    return;
  }
  cambiarAbierta(mundo(), id, (abierta) => ({
    ...abierta,
    rubrica: abierta.rubrica.map((fila) => (fila.criterio === criterio ? { ...fila, nivel_que_basta: nivel } : fila)),
  }));
});

// --- TARE-4.1: las cerradas se corrigen solas ----------------------------------------------------------------

Given(
  'que el examen tiene la pregunta cerrada {pregunta_de}, con las opciones {textos}, y la correcta es {texto}',
  (pregunta: { id: string; objetivo: string }, opciones: string[], correcta: string) => {
    const actual = mundo();
    actual.tareas.preguntasDePartida = [
      ...actual.tareas.preguntasDePartida,
      { tipo: 'cerrada', ...pregunta, enunciado: `Enunciado de ${pregunta.id}`, opciones, correcta },
    ];
  },
);

When('la persona responde {texto} a {item} y entrega el examen', async (respuesta: string, id: string) => {
  const actual = mundo();
  responderYEntregarDespues(actual, id, respuesta);
  await actual.listoAsincrono();
});

Then('{item} queda {resultado_de_pregunta}', (id: string, resultado: ResultadoDePregunta) => {
  assert.equal(resultadoDe(mundo(), id), resultado);
});

Then('la IA no corrige {item}', (id: string) => {
  const actual = mundo();
  const enunciado = esAbiertaDePractica(actual, id)
    ? enunciadoDeAbierta(actual, id)
    : preguntaDePartida(actual, id).enunciado;
  const corregidas = actual.externos.iaDeExamenes.peticionesDeCorreccion.map((peticion) => peticion.pregunta);
  assert.ok(!corregidas.includes(enunciado), `La IA corrigió ${id}`);
});

// --- TARE-4.2 y TARE-4.3: la nota es la mediana de tres correcciones -----------------------------------------

Given('que la persona respondió {item} y entregó el examen', (id: string) => {
  responderYEntregarDespues(mundo(), id, RESPUESTA_DE_LA_PERSONA);
});

When(
  'la IA corrige {item} tres veces y da en {texto} los niveles {niveles_dados}',
  async (id: string, criterio: string, niveles: readonly number[]) => {
    const actual = mundo();
    assert.equal(niveles.length, PASADAS_DE_CORRECCION);
    corregirCon(actual, criterio, (vez) => ({
      nivel: niveles[vez - 1] ?? -1,
      justificacion: JUSTIFICACION_POR_DEFECTO,
    }));
    actual.tareas.preguntaEnCurso = id;
    await actual.listoAsincrono();
  },
);

Then('la nota de {texto} es {int}', (criterio: string, nota: number) => {
  const actual = mundo();
  consultarLaCorreccion(actual, actual.tareas.preguntaEnCurso);
  assert.equal(criterioDeLaCorreccion(criterio).nivel, nota);
});

Then('{item} es «nota dudosa»', (id: string) => {
  const actual = mundo();
  assert.equal(resultadoDe(actual, id), 'dudosa');
  assert.equal(correccionDe(actual, id).notaDudosa, true);
});

Then('{item} no cuenta ni como acertada ni como fallada', (id: string) => {
  if (esAbiertaDePractica(mundo(), id)) {
    assert.ok(!cuentaComoIntento(mundo(), id), `${id} cuenta como acierto o como fallo`);
    return;
  }
  const resultado = resultadoDelExamen(mundo());
  const cuentan = resultado.preguntas.filter((pregunta) => pregunta.resultado !== 'dudosa');
  assert.ok(!cuentan.some((pregunta) => pregunta.id === id), `${id} cuenta para el acierto`);
  assert.equal(resultado.acierto.cuentan, cuentan.length);
});

Then('la persona ve {texto} junto a {item}', (texto: string, id: string) => {
  assert.equal(texto, esAbiertaDePractica(mundo(), id) ? TEXTO_NOTA_DUDOSA_EN_LA_PRACTICA : TEXTO_NOTA_DUDOSA);
  assert.equal(correccionDe(mundo(), id).notaDudosa, true);
});

// --- TARE-4.4: el acierto no cuenta las notas dudosas --------------------------------------------------------

Given('un examen final de {texto} de {cuentas_del_examen}', (dominio: string, cuentas: Cuentas) => {
  const actual = mundo();
  assert.equal(actual.dominio, dominio);
  actual.preparar(() => {
    sembrarExamen(actual, preguntasSembradas(actual, cuentas));
  });
});

When('la persona consulta el resultado del examen', () => {
  const actual = mundo();
  actual.tareas.resultadoDelExamen = resultadoDelExamen(actual);
});

Then('el acierto es {acierto}', (acierto: string) => {
  assert.equal(describirAcierto(presente(mundo().tareas.resultadoDelExamen, 'el resultado del examen')), acierto);
});

Then('el examen está aprobado', () => {
  assert.equal(presente(mundo().tareas.resultadoDelExamen, 'el resultado del examen').aprobado, true);
});

Then('el examen está suspendido', () => {
  assert.equal(presente(mundo().tareas.resultadoDelExamen, 'el resultado del examen').aprobado, false);
});

// --- TARE-4.5: lo que ve la persona de la corrección ---------------------------------------------------------

Given(
  'que la mediana de {mediana_de_criterio}, con la justificación de la IA {texto}',
  (mediana: MedianaDeCriterio, justificacion: string) => {
    const actual = mundo();
    corregirCon(actual, mediana.criterio, () => ({ nivel: mediana.nivel, justificacion }));
    actual.tareas.preguntaEnCurso = mediana.pregunta;
    responderYEntregarDespues(actual, mediana.pregunta, RESPUESTA_DE_LA_PERSONA);
  },
);

When('la persona consulta la corrección de {item}', async (id: string) => {
  const actual = mundo();
  await actual.listoAsincrono();
  consultarLaCorreccion(actual, id);
});

Then(
  've en {texto} el nivel {texto}, con el descriptor {texto}',
  (criterio: string, nivel: string, descriptor: string) => {
    const dado = criterioDeLaCorreccion(criterio);
    assert.equal(String(dado.nivel), nivel);
    assert.equal(dado.descriptorNivel, descriptor);
  },
);

Then('ve el descriptor del nivel más alto, {texto}', (descriptor: string) => {
  const correccion = presente(mundo().tareas.correccion, 'la corrección consultada');
  assert.ok(correccion.criterios.some((criterio) => criterio.descriptorNivelMaximo === descriptor));
});

Then('ve la justificación {texto}', (justificacion: string) => {
  const correccion = presente(mundo().tareas.correccion, 'la corrección consultada');
  assert.ok(correccion.criterios.some((criterio) => criterio.justificacion === justificacion));
});

Then('ve el aviso «La nota de la IA puede tener errores.»', () => {
  const correccion = presente(mundo().tareas.correccion, 'la corrección consultada');
  assert.ok(correccion.avisos.includes('la_nota_de_la_ia_puede_tener_errores'));
});
