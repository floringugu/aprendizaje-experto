import assert from 'node:assert/strict';
import { Then } from '@cucumber/cucumber';
import type { Fuente } from '../../../src/aplicacion/comun/contenido.ts';
import type { FuenteCitada, ObjetivoParaLeer } from '../../../src/aplicacion/mate/descarga.ts';
import { presente } from '../soporte/comprobar.ts';
import { respuestaPara } from '../soporte/contenido.ts';
import {
  comprobarQueNoLleva,
  documentoDescargado,
  pedirDescarga,
  preguntasDelDocumento,
  tarjetaDe,
  tarjetasDescargadas,
  textoDescargado,
} from '../soporte/descarga-en-curso.ts';
import type { FormaDeDescarga } from '../soporte/descarga.ts';
import { mundo } from '../soporte/mundo.ts';
import type { DatosDeTarjeta, PiezaQueCita } from '../soporte/tipos-de-descarga.ts';

// Lo que ve la persona al descargar (MATE-9): comprobaciones sobre el documento y las tarjetas que da la
// aplicación. Cómo se pinta (el diagrama como imagen, el tabulador y el salto de línea de una tarjeta) lo
// prueba `mate-descarga` en `render/`, porque los pasos solo hablan con la aplicación.

const CLAVES_DE_LA_RESPUESTA = ['respuesta', 'respuestas', 'correcta', 'feedback'];

function objetivoDelDocumento(id: string): ObjetivoParaLeer {
  return presente(
    documentoDescargado().objetivos.find((objetivo) => objetivo.id === id),
    `el objetivo ${id} del documento`,
  );
}

/** El objetivo `id` del documento tiene su instrucción, sus ejemplos y sus preguntas, en ese orden. */
function comprobarObjetivo(id: string, ejemplos: readonly string[], items: readonly string[]): void {
  const esperado = presente(
    mundo()
      .contenido()
      .objetivos.find((objetivo) => objetivo.id === id),
    `el objetivo ${id} del contenido`,
  );
  const real = objetivoDelDocumento(id);
  assert.equal(real.instruccion, esperado.instruccion, `La instrucción de ${id}`);
  assert.deepEqual(
    real.ejemplos.map((ejemplo) => ejemplo.id),
    ejemplos,
    `Los ejemplos de ${id}`,
  );
  assert.deepEqual(
    real.ejemplos.map((ejemplo) => ejemplo.pasos),
    esperado.ejemplos_resueltos.map((e) => e.pasos),
  );
  assert.deepEqual(
    real.preguntas.map((pregunta) => pregunta.id),
    items,
    `Las preguntas de ${id}`,
  );
  assert.deepEqual(
    real.preguntas.map((pregunta) => pregunta.enunciado),
    items.map((item) => mundo().contenido().item(item).enunciado),
    `Los enunciados de ${id}`,
  );
}

// --- Para leer: el orden del documento ------------------------------------------------------------

Then(
  'el documento tiene, en este orden: la instrucción de O1, el ejemplo resuelto E1 y los enunciados de I1 e I2',
  () => {
    assert.deepEqual(
      documentoDescargado().objetivos.map((objetivo) => objetivo.id),
      ['O1', 'O2'],
      'Los objetivos del documento, en el orden del contenido',
    );
    comprobarObjetivo('O1', ['E1'], ['I1', 'I2']);
  },
);

Then('después la instrucción de O2, el ejemplo resuelto E2 y el enunciado de I3', () => {
  comprobarObjetivo('O2', ['E2'], ['I3']);
});

Then('{item} aparece con sus opciones {textos}, sin señalar cuál es la correcta', (id: string, opciones: string[]) => {
  const pregunta = presente(
    preguntasDelDocumento().find((candidata) => candidata.id === id),
    `la pregunta ${id}`,
  );
  assert.deepEqual(pregunta.opciones, opciones);
  assert.deepEqual(
    Object.keys(pregunta).filter((clave) => CLAVES_DE_LA_RESPUESTA.includes(clave)),
    [],
    'La pregunta señala su respuesta',
  );
});

// --- Para leer: el solucionario ------------------------------------------------------------------

Then('ninguna pregunta lleva su respuesta junto a ella', () => {
  for (const pregunta of preguntasDelDocumento()) {
    const item = mundo().contenido().item(pregunta.id);
    const texto = JSON.stringify(pregunta);
    assert.deepEqual(
      Object.keys(pregunta).filter((clave) => CLAVES_DE_LA_RESPUESTA.includes(clave)),
      [],
    );
    assert.ok(!texto.includes(item.feedback), `${pregunta.id} lleva su feedback`);
    if (pregunta.opciones === undefined) {
      assert.ok(!texto.includes(respuestaPara(item, true)), `${pregunta.id} lleva su respuesta`);
    }
  }
});

Then(
  'el documento termina con las respuestas de {ids} y las rúbricas de {ids}',
  (items: string[], tareas: string[]) => {
    const documento = documentoDescargado();
    assert.equal(Object.keys(documento).at(-1), 'solucionario', 'El documento no termina con el solucionario');
    assert.deepEqual(
      documento.solucionario.respuestas.map((respuesta) => respuesta.pregunta),
      items,
    );
    assert.deepEqual(
      documento.solucionario.rubricas.map((rubrica) => rubrica.tarea),
      tareas,
    );
  },
);

Then('la respuesta de cada pregunta lleva el mismo número que la pregunta', () => {
  const documento = documentoDescargado();
  const preguntas = preguntasDelDocumento(documento);
  assert.deepEqual(
    preguntas.map((pregunta) => pregunta.numero),
    preguntas.map((_, posicion) => posicion + 1),
    'Las preguntas se numeran desde 1, sin saltos',
  );
  for (const pregunta of preguntas) {
    const respuesta = documento.solucionario.respuestas.find((candidata) => candidata.pregunta === pregunta.id);
    assert.equal(presente(respuesta, `la respuesta de ${pregunta.id}`).numero, pregunta.numero);
  }
});

Then(
  'el documento tiene, después del último objetivo, O2, y antes de las respuestas, una sección de tareas con T1 y T2, en el orden del contenido, cada una con su enunciado',
  () => {
    const documento = documentoDescargado();
    assert.deepEqual(Object.keys(documento).slice(-3), ['objetivos', 'tareas', 'solucionario']);
    assert.equal(documento.objetivos.at(-1)?.id, 'O2');
    assert.deepEqual(
      documento.tareas.map((tarea) => [tarea.id, tarea.enunciado]),
      mundo()
        .contenido()
        .tareas.map((tarea) => [tarea.id, tarea.enunciado]),
    );
  },
);

Then('las rúbricas de T1 y T2 no están junto a su tarea, sino al final con las respuestas', () => {
  const documento = documentoDescargado();
  for (const tarea of documento.tareas) {
    assert.ok(!('rubrica' in tarea), `${tarea.id} lleva su rúbrica junto a ella`);
  }
  assert.deepEqual(
    documento.solucionario.rubricas.map((rubrica) => [rubrica.tarea, rubrica.criterios]),
    mundo()
      .contenido()
      .tareas.map((tarea) => [tarea.id, tarea.rubrica]),
  );
});

Then('en el solucionario, la respuesta de {item} es {textos}', (id: string, respuestas: string[]) => {
  mundo().material.itemEnCurso = id;
  const respuesta = documentoDescargado().solucionario.respuestas.find((candidata) => candidata.pregunta === id);
  assert.deepEqual(presente(respuesta, `la respuesta de ${id}`).respuestas, respuestas);
});

Then('lleva el feedback {texto}', (feedback: string) => {
  const id = mundo().material.itemEnCurso;
  const respuesta = documentoDescargado().solucionario.respuestas.find((candidata) => candidata.pregunta === id);
  assert.equal(presente(respuesta, `la respuesta de ${id}`).feedback, feedback);
});

// --- Para leer: diagramas y fuentes ---------------------------------------------------------------

Then('la instrucción de O1 y el ejemplo resuelto E1 aparecen cada uno junto a su diagrama', () => {
  const objetivo = objetivoDelDocumento('O1');
  assert.match(presente(objetivo.diagrama, 'el diagrama de O1'), /^<svg\b/);
  assert.match(presente(objetivo.ejemplos.find((e) => e.id === 'E1')?.diagrama, 'el diagrama de E1'), /^<svg\b/);
});

Then('cada diagrama se ve como imagen, no como el texto del SVG', () => {
  // La página lo pinta con <img> (mate-descarga); aquí, que el SVG va aparte y no mezclado con el texto.
  const objetivo = objetivoDelDocumento('O1');
  assert.ok(!objetivo.instruccion.includes('<svg'), 'El SVG va dentro del texto de la instrucción');
  for (const ejemplo of objetivo.ejemplos) {
    assert.ok(!ejemplo.pasos.join('\n').includes('<svg'), `El SVG va dentro de los pasos de ${ejemplo.id}`);
  }
});

function fuenteDe(pieza: PiezaQueCita): FuenteCitada | undefined {
  const documento = documentoDescargado();
  const por: Readonly<Record<PiezaQueCita, () => FuenteCitada | undefined>> = {
    instruccion: () => objetivoDelDocumento('O1').fuente,
    ejemplo: () => objetivoDelDocumento('O1').ejemplos.find((ejemplo) => ejemplo.id === 'E1')?.fuente,
    item: () => preguntasDelDocumento(documento).find((pregunta) => pregunta.id === 'I1')?.fuente,
    tarea: () => documento.tareas.find((tarea) => tarea.id === 'T1')?.fuente,
  };
  return por[pieza]();
}

Then(
  '{pieza_que_cita} dice que su fuente es {texto}, página {int}',
  (pieza: PiezaQueCita, documento: string, pagina: number) => {
    const esperada: Pick<Fuente, 'documento' | 'lugar'> = { documento, lugar: `página ${String(pagina)}` };
    assert.deepEqual(fuenteDe(pieza), esperada);
  },
);

Then('el documento no contiene {texto}', (texto: string) => {
  comprobarQueNoLleva([texto], 'El documento');
});

Then('el documento tiene I2 sin ninguna fuente', () => {
  const pregunta = presente(
    preguntasDelDocumento().find((candidata) => candidata.id === 'I2'),
    'la pregunta I2',
  );
  assert.equal(pregunta.fuente, undefined, 'I2 dice una fuente que no tiene');
  assert.ok(!('fuente' in pregunta), 'I2 lleva una fuente vacía');
});

// --- Para Anki -----------------------------------------------------------------------------------

Then('el fichero tiene {int} tarjetas, una por pregunta', (cantidad: number) => {
  const tarjetas = tarjetasDescargadas();
  assert.equal(tarjetas.length, cantidad);
  assert.deepEqual(
    tarjetas.map((tarjeta) => tarjeta.item),
    mundo()
      .contenido()
      .items.filter((item) => item.reservado !== true)
      .map((item) => item.id),
    'Una tarjeta por pregunta, en el orden del contenido',
  );
});

Then('el fichero sigue teniendo {int} tarjetas', (cantidad: number) => {
  assert.equal(tarjetasDescargadas().length, cantidad);
});

Then('la tarjeta de {item} lleva delante {datos_de_tarjeta}', (id: string, datos: DatosDeTarjeta) => {
  const tarjeta = tarjetaDe(id);
  assert.equal(tarjeta.delante.enunciado, datos.enunciado);
  assert.deepEqual(tarjeta.delante.opciones, datos.opciones);
  assert.ok(tarjeta.detras.respuestas.includes(datos.respuesta), `Detrás de ${id} falta «${datos.respuesta}»`);
  assert.ok(tarjeta.etiqueta.includes(datos.dominio), 'La etiqueta no dice el dominio');
  assert.ok(tarjeta.etiqueta.includes(datos.objetivo), 'La etiqueta no dice el objetivo');
  assert.doesNotMatch(tarjeta.etiqueta, /\s/, 'Anki separa las etiquetas con espacios');
});

Then('el fichero no tiene ninguna tarjeta de E1, de E2, de T1 ni de T2', () => {
  const ids = tarjetasDescargadas().map((tarjeta) => tarjeta.item);
  for (const id of ['E1', 'E2', 'T1', 'T2']) {
    assert.ok(!ids.includes(id), `Hay una tarjeta de ${id}`);
  }
});

Then('no tiene ninguna tarjeta con la instrucción de O1 ni la de O2', () => {
  const instrucciones = mundo()
    .contenido()
    .objetivos.map((objetivo) => objetivo.instruccion);
  comprobarQueNoLleva(instrucciones, 'El fichero');
});

Then(
  'la tarjeta de {item} tiene el enunciado completo delante, y su respuesta y su etiqueta en sus campos',
  (id: string) => {
    const tarjeta = tarjetaDe(id);
    assert.equal(tarjeta.delante.enunciado, mundo().contenido().item(id).enunciado);
    assert.ok(tarjeta.detras.respuestas.length > 0, 'La tarjeta no lleva su respuesta');
    assert.match(tarjeta.etiqueta, /^\S+$/, 'La etiqueta no cabe en su campo');
  },
);

Then('detrás de la tarjeta de {item} están {textos}', (id: string, respuestas: string[]) => {
  mundo().material.itemEnCurso = id;
  assert.deepEqual(tarjetaDe(id).detras.respuestas, respuestas);
});

Then('el feedback {texto}', (feedback: string) => {
  assert.equal(tarjetaDe(mundo().material.itemEnCurso).detras.feedback, feedback);
});

Then('la tarjeta de {item} no dice {texto} ni la página {int}', (id: string, documento: string, pagina: number) => {
  const texto = JSON.stringify(tarjetaDe(id));
  assert.ok(!texto.includes(documento), `La tarjeta dice ${documento}`);
  assert.ok(!texto.includes(`página ${String(pagina)}`), `La tarjeta dice la página ${String(pagina)}`);
  assert.ok(!texto.includes('La regla R1 también se aplica'), 'La tarjeta cita el fragmento');
});

// --- Para leer y para Anki -----------------------------------------------------------------------

Then('lo descargado no tiene O4, E9, T9 ni I9', () => {
  comprobarQueNoLleva(['O4', 'E9', 'T9', 'I9'], 'Lo descargado');
});

Then('lo descargado no tiene I4 ni su respuesta', () => {
  comprobarQueNoLleva(['I4', 'respuesta reservada'], 'Lo descargado');
});

Then('lo descargado tiene {item}', (id: string) => {
  assert.ok(textoDescargado().includes(`"${id}"`), `Lo descargado no tiene ${id}`);
});

Then('no obtiene nada', () => {
  const descarga = presente(mundo().material.descarga, 'ninguna descarga');
  assert.equal(descarga.resultado.ok, false, 'La aplicación dio algo');
});

Then('la aplicación le dice {texto}', (motivo: string) => {
  const { resultado } = presente(mundo().material.descarga, 'ninguna descarga');
  assert.ok(!resultado.ok, 'La aplicación aceptó la descarga');
  assert.equal(resultado.motivo, motivo);
  assert.equal(resultado.causa, 'diagnostico_pendiente');
});

Then('puede descargar {texto} {forma_de_descarga}', (dominio: string, forma: FormaDeDescarga) => {
  const { resultado } = pedirDescarga(dominio, forma);
  assert.ok(resultado.ok, resultado.ok ? '' : `La aplicación no deja descargar: ${resultado.motivo}`);
});
