import assert from 'node:assert/strict';
import { Given, Then, When, defineParameterType } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import { presente } from '../soporte/comprobar.ts';
import { mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import {
  correccionDeAbierta,
  corregirConNiveles,
  declararAbierta,
  enviarRespuesta,
  esAbiertaDePractica,
  filasDeRespuestas,
  fijarReferencia,
  cuentaComoIntento,
  responderYDeclarar,
  resultadoDeCorregirDe,
  sinRespuestaDeLaIa,
  vecesCorregida,
  PASADAS_POR_DEFECTO,
} from '../soporte/preguntas-abiertas.ts';
import { itemsPendientes, responderOtros, vuelve } from '../soporte/reintentos.ts';
import { esTareaDelContenido, fijarReferenciaDeTarea } from '../soporte/tareas.ts';

// Pasos de las preguntas abiertas de la práctica (RECU-7). Los pasos que comparten texto con TARE-4 y con RECU-6
// (la nota de un criterio, «nota dudosa», el reintento…) están en sus ficheros, con una rama para la abierta de
// práctica que se apoya en `soporte/preguntas-abiertas.ts`.

const ACCION_DE_RESPONDER = 'responder';
const OTROS_ANTES_DEL_REINTENTO = 3;
const AVISOS_PERMITIDOS = ['la_nota_de_la_ia_puede_tener_errores'];
const CAMPOS_SOBRE_LA_PERSONA = /elogio|reproche|mensaje|persona|felicit/i;

function ultimaAbierta(actual: Mundo): string {
  return presente(actual.recuperacion.ultimaAbierta, 'la pregunta abierta que respondió la persona');
}

// --- Antecedentes ------------------------------------------------------------------------------------------

interface AbiertaDeLaPractica {
  readonly objetivo: string;
  readonly id: string;
  readonly criterio: string;
}

// «O1 tiene la pregunta abierta I8, cuya rúbrica tiene el criterio “Argumento”» (antecedentes de RECU-7).
defineParameterType({
  name: 'abierta_de_practica',
  regexp: /(O\d+) tiene la pregunta abierta ([A-Z]\d+), cuya rúbrica tiene el criterio «([^»]*)»/,
  transformer: (objetivo: string, id: string, criterio: string): AbiertaDeLaPractica => ({ objetivo, id, criterio }),
});

Given('que {abierta_de_practica} con estos niveles:', (abierta: AbiertaDeLaPractica, tabla: DataTable) => {
  const niveles = tabla
    .hashes()
    .map((fila) => ({ nivel: Number(fila['nivel']), descriptor: fila['descriptor'] ?? '' }));
  declararAbierta(mundo(), { ...abierta, niveles });
});

Given('que la respuesta de referencia de {item} es {texto}', (item: string, referencia: string) => {
  const actual = mundo();
  // La referencia de una tarea (TARE-1.9) va en el contenido de la tarea, no en una abierta de la práctica.
  if (esTareaDelContenido(actual, item)) {
    fijarReferenciaDeTarea(actual, item, referencia);
    return;
  }
  fijarReferencia(actual, item, referencia);
});

// --- RECU-7.1: se presenta sin la rúbrica ni la referencia ----------------------------------------------------

Then('ve el enunciado y un campo para escribir su respuesta', () => {
  const actual = mundo();
  const visto = presente(actual.presentado, 'el ítem presentado');
  assert.equal(visto.enunciado, actual.contenido().item(visto.id).enunciado);
  assert.equal(visto.opciones, undefined, 'Una pregunta abierta no se responde eligiendo entre opciones');
  assert.ok(visto.acciones.includes(ACCION_DE_RESPONDER), `Falta la acción «${ACCION_DE_RESPONDER}»`);
});

Then(
  'no ve {falta}, ni {falta} de referencia, ni la corrección hasta haber respondido',
  (rubrica: string, respuesta: string) => {
    const actual = mundo();
    const visto = presente(actual.presentado, 'el ítem presentado');
    const abierta = presente(actual.recuperacion.abiertas.get(visto.id), `la pregunta abierta ${visto.id}`);
    const texto = JSON.stringify(visto);
    assert.ok(
      !('rubrica' in visto) && !('referencia' in visto) && !('correccion' in visto),
      'El ítem trae datos de más',
    );
    assert.ok(!texto.includes(abierta.referencia), `Se ve la ${respuesta} de referencia`);
    assert.ok(!abierta.niveles.some(({ descriptor }) => texto.includes(descriptor)), `Se ve la ${rubrica}`);
    assert.equal(actual.recuperacion.ultimaCorreccion, undefined, 'La persona no ha respondido y ya ve una corrección');
  },
);

// --- RECU-7.2: una respuesta en blanco no se envía ni se corrige -------------------------------------------------

When('la persona envía un texto vacío como respuesta a {item}', async (item: string) => {
  await enviarRespuesta(mundo(), { item, contexto: 'practica', respuesta: '' });
});

When('la persona envía un texto hecho solo de espacios como respuesta a {item}', async (item: string) => {
  await enviarRespuesta(mundo(), { item, contexto: 'practica', respuesta: '   \n  ' });
});

Then('la aplicación no acepta {falta}', (respuesta: string) => {
  const recogida = presente(mundo().recuperacion.recogida, 'lo que contestó la aplicación a la respuesta');
  assert.equal(recogida.ok, false, `La aplicación aceptó una ${respuesta} en blanco`);
});

Then('{item} sigue sin responder', (item: string) => {
  const actual = mundo();
  assert.equal(actual.recuperacion.corregidas.has(item), false, `${item} se corrigió`);
  assert.equal(vecesCorregida(actual, item), 0, `La IA corrigió ${item}`);
  assert.equal(
    actual.aplicacion().consultarCorreccionDePreguntaAbierta({ dominio: actual.dominio, item }).ok,
    false,
    `${item} ya tiene una corrección`,
  );
  assert.deepEqual(filasDeRespuestas(actual, item), [], `${item} dejó una fila en respuestas.csv`);
});

// --- RECU-7.3: la persona nunca corrige su pregunta ---------------------------------------------------------------

Then('no le pide que ponga su propia nota', () => {
  const actual = mundo();
  const recogida = presente(actual.recuperacion.recogida, 'lo que contestó la aplicación a la respuesta');
  assert.ok(recogida.ok, 'La aplicación no aceptó la respuesta');
  assert.deepEqual(Object.keys(recogida.valor), ['esperandoConfianza'], 'La aplicación pide algo más que la confianza');
  assert.deepEqual(
    presente(actual.presentado, 'el ítem presentado').acciones.filter((accion) => /nota|puntu|calific/i.test(accion)),
    [],
  );
});

// --- RECU-7.4: la confianza se declara antes de ver la corrección ----------------------------------------------

When('la persona envía su respuesta a {item}', async (item: string) => {
  await enviarRespuesta(mundo(), { item, contexto: 'practica', respuesta: 'Respuesta de la persona' });
});

Then('la aplicación le pide que declare su confianza', () => {
  const recogida = presente(mundo().recuperacion.recogida, 'lo que contestó la aplicación a la respuesta');
  assert.ok(recogida.ok, 'La aplicación no aceptó la respuesta');
  assert.equal(recogida.valor.esperandoConfianza, true);
});

Then('no le enseña la corrección de {item} hasta que la haya declarado', (item: string) => {
  const actual = mundo();
  assert.equal(
    actual.aplicacion().consultarCorreccionDePreguntaAbierta({ dominio: actual.dominio, item }).ok,
    false,
    `La aplicación enseña la corrección de ${item} antes de la confianza`,
  );
  assert.equal(vecesCorregida(actual, item), 0, `La IA corrigió ${item} antes de la confianza`);
});

// --- RECU-7.5 a RECU-7.8 y RECU-7.11: la corrección de la IA ----------------------------------------------------

Given('que la persona respondió {item} y declaró su confianza', (item: string) => {
  const actual = mundo();
  actual.prepararAsincrono(async () => {
    await responderYDeclarar(actual, { item });
  });
});

Given('que la persona respondió {item} en una sesión de práctica y declaró su confianza', (item: string) => {
  const actual = mundo();
  actual.prepararAsincrono(async () => {
    await responderYDeclarar(actual, { item, contexto: 'practica' });
  });
});

/** La IA corrige la pregunta con los niveles que dice el paso, y la persona responde y declara si aún no lo hizo. */
async function corregirConLosNiveles(item: string, niveles: readonly number[]): Promise<void> {
  const actual = mundo();
  const abierta = presente(actual.recuperacion.abiertas.get(item), `la pregunta abierta ${item}`);
  corregirConNiveles(actual, abierta.criterio, niveles);
  actual.tareas.preguntaEnCurso = item;
  await actual.listoAsincrono();
}

When(
  'la IA corrige {item} tres veces y da en {texto} {niveles_dados}',
  async (item: string, _criterio: string, niveles: readonly number[]) => {
    assert.equal(niveles.length, PASADAS_POR_DEFECTO);
    await corregirConLosNiveles(item, niveles);
  },
);

When(
  'la IA corrige {item} cinco veces y da en {texto} los niveles {niveles_dados}',
  async (item: string, _criterio: string, niveles: readonly number[]) => {
    assert.equal(niveles.length, 5);
    await corregirConLosNiveles(item, niveles);
  },
);

function comprobarFila(fichero: string, item: string, correcta: boolean): void {
  assert.equal(fichero, 'respuestas.csv');
  const filas = filasDeRespuestas(mundo(), item);
  assert.equal(filas.length, 1, `Las filas de ${item} en ${fichero}`);
  assert.equal(filas[0]?.['correcta'], String(correcta));
}

Then('{fichero} tiene una fila de {item} con correcta true', (fichero: string, item: string) => {
  comprobarFila(fichero, item, true);
});

Then('{fichero} tiene una fila de {item} con correcta false', (fichero: string, item: string) => {
  comprobarFila(fichero, item, false);
});

Then('{fichero} no tiene ninguna fila de {item}', (fichero: string, item: string) => {
  assert.equal(fichero, 'respuestas.csv');
  assert.deepEqual(filasDeRespuestas(mundo(), item), []);
});

When('la IA no responde a la corrección de {item}', async (item: string) => {
  const actual = mundo();
  sinRespuestaDeLaIa(actual);
  actual.tareas.preguntaEnCurso = item;
  await actual.listoAsincrono();
});

Then('la aplicación le indica que no se ha podido corregir {item}', (item: string) => {
  const resultado = resultadoDeCorregirDe(mundo(), item);
  assert.deepEqual(resultado, { corregida: false, aviso: 'no_se_ha_podido_corregir' });
});

Then('la sesión sigue con el ítem siguiente', () => {
  const pendientes = itemsPendientes(mundo()).map((pendiente) => pendiente.id);
  const item = ultimaAbierta(mundo());
  assert.ok(!pendientes.includes(item), `${item} sigue entre lo que queda por presentar: ${pendientes.join(', ')}`);
  assert.ok(!cuentaComoIntento(mundo(), item), `${item} cuenta como intento`);
});

// --- RECU-7.9: lo que enseña la corrección -------------------------------------------------------------------

Then('ve {falta} de referencia {texto}', (_falta: unknown, referencia: string) => {
  const actual = mundo();
  // La corrección de una tarea (TARE-1.9) ya está consultada: la de una abierta se consulta aquí.
  if (actual.tareas.correccionDeTarea !== undefined) {
    assert.equal(actual.tareas.correccionDeTarea.respuestaDeReferencia, referencia);
    return;
  }
  correccionDeAbierta(actual, ultimaAbierta(actual));
  assert.equal(
    presente(actual.recuperacion.ultimaCorreccion, 'la corrección consultada').respuestaDeReferencia,
    referencia,
  );
});

Then('no ve elogios, reproches ni mensajes sobre la persona', () => {
  const correccion = presente(mundo().recuperacion.ultimaCorreccion, 'la corrección consultada');
  assert.deepEqual(
    correccion.avisos.filter((aviso) => !AVISOS_PERMITIDOS.includes(aviso)),
    [],
  );
  assert.deepEqual(
    Object.keys(correccion).filter((campo) => CAMPOS_SOBRE_LA_PERSONA.test(campo)),
    [],
  );
});

// --- RECU-7.10: la abierta fallada vuelve y se corrige otra vez ----------------------------------------------

When('responde tres ítems de otros y se le presenta {item} otra vez', async (item: string) => {
  const actual = mundo();
  await actual.listoAsincrono();
  responderOtros(actual, { cantidad: OTROS_ANTES_DEL_REINTENTO, salvo: item });
  const pendientes = itemsPendientes(actual);
  assert.deepEqual(pendientes[0], { id: item, reintento: true }, 'Lo siguiente que se presenta');
  assert.ok(vuelve(pendientes, item));
});

When('responde {item} de nuevo', async (item: string) => {
  const actual = mundo();
  assert.ok(esAbiertaDePractica(actual, item));
  actual.recuperacion.correccionesAntesDelReintento = vecesCorregida(actual, item);
  await responderYDeclarar(actual, { item, contexto: 'reintento' });
});

Then('la IA corrige {item} tres veces más', (item: string) => {
  const actual = mundo();
  const antes = presente(actual.recuperacion.correccionesAntesDelReintento, 'las correcciones previas al reintento');
  assert.equal(vecesCorregida(actual, item) - antes, PASADAS_POR_DEFECTO);
});
