import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { presente } from '../soporte/comprobar.ts';
import { mundo } from '../soporte/mundo.ts';
import { consultarCorreccionDeTarea, entregarTrabajoDeTarea, fotoDeLaPersona } from '../soporte/tareas.ts';
import type { Mundo } from '../soporte/mundo.ts';

// Pasos de la corrección de las tareas con la IA (TARE-1.2 y TARE-1.7 a TARE-1.10). La IA corrige el trabajo con
// el método de las preguntas abiertas del examen (TARE-4): los pasos de esa corrección, que valen también para una
// tarea (la IA corrige tres veces, la nota de un criterio, lo que ve la persona), están en `examen-correccion.ts`.
// Aquí están los propios de la tarea: entregar el trabajo, el criterio «nota dudosa» sin nivel y que la corrección
// no cuenta para nada más.

const PASADAS_DE_CORRECCION = 3;
const TEXTO_DE_LA_NOTA_DUDOSA = 'Nota dudosa';

/** Los pasos que miran lo que hizo la persona esperan antes a todo lo que dejó preparado. */
async function listoParaMirar(): Promise<Mundo> {
  const actual = mundo();
  await actual.listoAsincrono();
  return actual;
}

function criterioDeLaTarea(criterio: string): NonNullable<Mundo['tareas']['correccionDeTarea']>['criterios'][number] {
  const correccion = presente(mundo().tareas.correccionDeTarea, 'la corrección de la tarea consultada');
  return presente(
    correccion.criterios.find((candidato) => candidato.criterio === criterio),
    `el criterio «${criterio}» en la corrección de la tarea`,
  );
}

// --- Entregar el trabajo (TARE-1.2, TARE-1.7 a TARE-1.10) --------------------------------------------------------

function entregarDespues(tarea: string): void {
  const actual = mundo();
  actual.prepararAsincrono(() => entregarTrabajoDeTarea(actual, tarea));
}

Given('que la persona ha entregado su trabajo de la tarea {tarea}', entregarDespues);

Given('que la persona entregó su trabajo de la tarea {tarea}', entregarDespues);

// --- TARE-1.2: la persona no puntúa su tarea, la corrige la IA ---------------------------------------------------

Then('la aplicación no le pide que puntúe su propio trabajo', async () => {
  const actual = await listoParaMirar();
  const presentada = presente(actual.tareas.tareaPresentada, 'la tarea presentada');
  assert.equal(presentada.pideAutoevaluacion, false);
});

Then('la IA corrige el trabajo de {tarea}', async (tarea: string) => {
  const actual = await listoParaMirar();
  const enunciado = presente(
    actual.contenido().tareas.find((candidata) => candidata.id === tarea),
    tarea,
  ).enunciado;
  const corregidas = actual.externos.iaDeExamenes.peticionesDeCorreccion.filter(
    (peticion) => peticion.pregunta === enunciado,
  );
  assert.equal(corregidas.length, PASADAS_DE_CORRECCION, `La IA corrigió ${tarea} ${String(corregidas.length)} veces`);
});

// --- TARE-1.8: un criterio «nota dudosa» no enseña ningún nivel ---------------------------------------------------

Then('{texto} es «nota dudosa»', async (criterio: string) => {
  const actual = await listoParaMirar();
  const tarea = presente(actual.tareas.preguntaEnCurso, 'la tarea cuya corrección se preparó');
  consultarCorreccionDeTarea(actual, tarea);
  assert.equal(criterioDeLaTarea(criterio).notaDudosa, true);
});

Then('la persona ve {texto} en {texto}, sin ningún nivel', (texto: string, criterio: string) => {
  assert.equal(texto, TEXTO_DE_LA_NOTA_DUDOSA);
  const visto = criterioDeLaTarea(criterio);
  assert.equal(visto.notaDudosa, true);
  assert.equal(visto.nivel, undefined, `«${criterio}» enseña el nivel ${String(visto.nivel)}`);
  assert.equal(visto.descriptorNivel, undefined);
});

// --- TARE-1.9: la respuesta de referencia -------------------------------------------------------------------------

Then('ve la respuesta de referencia {texto}', (referencia: string) => {
  const correccion = presente(mundo().tareas.correccionDeTarea, 'la corrección de la tarea consultada');
  assert.equal(correccion.respuestaDeReferencia, referencia);
});

// --- TARE-1.10: la corrección no cuenta para el dominio, la ayuda ni la fase --------------------------------------

When(
  'la IA corrige {tarea} tres veces y da en {texto} el nivel {int}',
  async (tarea: string, criterio: string, nivel: number) => {
    const actual = mundo();
    actual.externos.iaDeExamenes.correccion = () => ({
      criterios: [{ criterio, nivel, justificacion: 'Justificación de la IA' }],
    });
    actual.tareas.preguntaEnCurso = tarea;
    await actual.listoAsincrono();
  },
);

Then('el dominio, la ayuda y la fase de la persona no cambian', async () => {
  const actual = await listoParaMirar();
  const antes = presente(actual.tareas.fotoAntesDeEntregar, 'el progreso antes de entregar el trabajo');
  assert.equal(fotoDeLaPersona(actual), antes);
});
