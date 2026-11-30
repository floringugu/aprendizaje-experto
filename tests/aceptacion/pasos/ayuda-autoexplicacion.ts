import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import type { Sesion } from '../../../src/aplicacion/sesiones.ts';
import { empezarPractica, explicarInstruccion, practicarEnUnaSesionAnterior, responderPrevios, sesionPendiente } from '../soporte/ayuda.ts';
import { comprobarOrden, elementoDe, esInstruccion, posicionDe, sesionConElementos } from '../soporte/ayuda-orden.ts';
import { presente } from '../soporte/comprobar.ts';
import { filasDelDominio, ultimaFila } from '../soporte/csv.ts';
import { mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { ejemplosDe } from '../soporte/sesion.ts';

// Pasos de la autoexplicación de la instrucción (AYUD-6) y del orden de la primera sesión de un objetivo
// nuevo (AYUD-6.7, AYUD-8.7).

function sesionDelEscenario(): Sesion {
  return sesionConElementos(mundo().sesion);
}

function esLaPeticion(elemento: Sesion['elementos'][number]): boolean {
  return elemento.tipo === 'autoexplicacion';
}

// --- Lo que hace la persona ----------------------------------------------------------------------

/** La persona empieza el objetivo, termina lo que va antes de la instrucción y envía la autoexplicación. */
function practicarYExplicar(objetivo: string, texto: string): void {
  const actual = mundo();
  responderPrevios(actual, empezarPractica(actual, objetivo), { papel: 'exploracion', correcta: true });
  explicarInstruccion(actual, { objetivo, texto });
}

When(
  'la persona practica {objetivo} por primera vez y escribe la autoexplicación {texto}',
  practicarYExplicar,
);

When('la persona practica {objetivo} por primera vez y envía como autoexplicación un texto vacío', (objetivo: string) => {
  practicarYExplicar(objetivo, '');
});

When(
  'la persona practica {objetivo} por primera vez y envía como autoexplicación solo tres espacios',
  (objetivo: string) => {
    practicarYExplicar(objetivo, '   ');
  },
);

Given(
  'que en su primera sesión de {objetivo} la persona ya ha escrito la autoexplicación de la instrucción',
  (objetivo: string) => {
    const actual = mundo();
    actual.preparar(() => {
      practicarEnUnaSesionAnterior(actual, objetivo);
    });
  },
);

// --- Lo que ve la persona ------------------------------------------------------------------------

Then('tras la instrucción de {objetivo} la aplicación no le pide que explique nada', (objetivo: string) => {
  const sesion = sesionDelEscenario();
  const instruccion = posicionDe(sesion, esInstruccion);
  assert.ok(instruccion >= 0, `La sesión no muestra la instrucción de ${objetivo}`);
  assert.equal(posicionDe(sesion, esLaPeticion), -1, 'La sesión pide una autoexplicación');
});

Then(
  'tras la instrucción de {objetivo} la aplicación le pide que explique con sus palabras el porqué de la instrucción',
  (objetivo: string) => {
    const sesion = sesionPendiente(mundo());
    assert.equal(elementoDe(sesion, 0, 'instruccion').instruccion.objetivo, objetivo);
    assert.equal(elementoDe(sesion, 1, 'autoexplicacion').objetivo, objetivo);
  },
);

Then('la autoexplicación queda registrada en autoexplicaciones.csv', () => {
  const actual = mundo();
  assert.equal(presente(actual.ayuda.autoexplicacion, 'la respuesta a la autoexplicación').ok, true);
  const fila = ultimaFila(actual, 'autoexplicaciones.csv');
  assert.deepEqual(
    [fila['objetivo'], fila['texto']],
    [actual.objetivoEnCurso, actual.ayuda.textoAutoexplicado],
  );
});

Then('la aplicación no le dice si es correcta ni le muestra ningún feedback sobre ella', () => {
  const resultado = presente(mundo().ayuda.autoexplicacion, 'la respuesta a la autoexplicación');
  assert.ok(resultado.ok, 'La aplicación rechazó la autoexplicación');
  assert.equal(resultado.valor, null);
});

function comprobarFilas(actual: Mundo, fichero: string, esperadas: number): void {
  assert.equal(filasDelDominio(actual, fichero).length, esperadas);
}

Then('respuestas.csv no recibe ninguna fila por ella', () => {
  const actual = mundo();
  comprobarFilas(actual, 'respuestas.csv', actual.ayuda.respuestasAntes);
});

Then('autoexplicaciones.csv no recibe ninguna fila', () => {
  comprobarFilas(mundo(), 'autoexplicaciones.csv', 0);
});

Then('la aplicación no le pide ninguna autoexplicación', () => {
  assert.equal(posicionDe(sesionDelEscenario(), esLaPeticion), -1);
});

Then('la sesión presenta, en este orden:', (tabla: DataTable) => {
  comprobarOrden(
    sesionDelEscenario(),
    tabla.hashes().map((fila) => fila['pieza'] ?? ''),
  );
});

// Una autoexplicación en blanco se rechaza, y la sesión sigue pidiéndola antes de pasar a ningún ejemplo.
Then(
  'la aplicación no la acepta y vuelve a pedirle que explique con sus palabras el porqué de la instrucción',
  () => {
    const actual = mundo();
    assert.equal(presente(actual.ayuda.autoexplicacion, 'la respuesta a la autoexplicación').ok, false);
    const sesion = sesionPendiente(actual);
    assert.ok(posicionDe(sesion, esLaPeticion) >= 0, 'La sesión ya no pide la autoexplicación');
  },
);

Then('la sesión no pasa al ejemplo resuelto {item}', (ejemplo: string) => {
  const sesion = sesionPendiente(mundo());
  const peticion = posicionDe(sesion, esLaPeticion);
  assert.ok(peticion >= 0, 'La sesión ya no pide la autoexplicación');
  const antes = ejemplosDe({ ...sesion, elementos: sesion.elementos.slice(0, peticion) });
  assert.deepEqual(
    antes.map((visto) => visto.id).filter((id) => id === ejemplo),
    [],
  );
});
