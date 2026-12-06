import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Sesion } from '../../../src/aplicacion/comun/sesiones.ts';
import {
  comprobarFeedbackVisto,
  darProblemas,
  empezarPractica,
  responderPrevios,
  sesionPendiente,
} from '../soporte/ayuda.ts';
import { elementoDe, esInstruccion, esPrevio, posicionDe, sesionConElementos } from '../soporte/ayuda-orden.ts';
import { mundo } from '../soporte/mundo.ts';
import { iniciarSesionDePractica } from '../soporte/sesion.ts';

// Pasos del intento de exploración de un objetivo nuevo (AYUD-5). El ítem de exploración se responde con el
// contexto «exploracion», con confianza y feedback como cualquier ítem (AYUD-5.8).

function sesionDelEscenario(): Sesion {
  return sesionConElementos(mundo().sesion);
}

// --- Lo que hace la persona ----------------------------------------------------------------------

const RESULTADOS: readonly (readonly [string, boolean])[] = [
  ['acierta', true],
  ['falla', false],
];

for (const [verbo, correcta] of RESULTADOS) {
  When(`la persona practica {objetivo} y ${verbo} el problema de exploración`, (objetivo: string) => {
    const actual = mundo();
    responderPrevios(actual, empezarPractica(actual, objetivo), { papel: 'exploracion', correcta });
  });
}

When('la persona practica {objetivo} y responde el problema de exploración', (objetivo: string) => {
  const actual = mundo();
  responderPrevios(actual, empezarPractica(actual, objetivo), { papel: 'exploracion', correcta: true });
});

When('la persona practica {objetivo} por primera vez y termina el problema de exploración', (objetivo: string) => {
  const actual = mundo();
  responderPrevios(actual, empezarPractica(actual, objetivo), { papel: 'exploracion', correcta: true });
});

// El ajuste semanal mira las respuestas de la última semana: la única fue la exploración, acertada.
Given(
  'que en la última semana la única respuesta de la persona a un problema de {objetivo} fue un acierto en el problema de exploración',
  (objetivo: string) => {
    const actual = mundo();
    actual.preparar(() => {
      darProblemas(actual, objetivo);
      const sesion = iniciarSesionDePractica(actual, { objetivo });
      responderPrevios(actual, sesion, { papel: 'exploracion', correcta: true });
    });
  },
);

// --- Lo que ve la persona ------------------------------------------------------------------------

Then('la sesión no presenta ningún problema de exploración', () => {
  assert.equal(posicionDe(sesionDelEscenario(), esPrevio('exploracion')), -1);
});

Then('lo primero que ve es la instrucción de {objetivo}', (objetivo: string) => {
  assert.equal(elementoDe(sesionDelEscenario(), 0, 'instruccion').instruccion.objetivo, objetivo);
});

function comprobarEmpiezaConExploracion(objetivo: string): void {
  const item = elementoDe(sesionDelEscenario(), 0, 'item');
  assert.equal(item.previo, 'exploracion', 'El primer elemento no es el problema de exploración');
  const contenido = mundo().contenido().item(item.item.id);
  assert.deepEqual([contenido.tipo, contenido.objetivo], ['problema', objetivo]);
}

Then('la sesión empieza con un problema de {objetivo}', comprobarEmpiezaConExploracion);

Then('empieza con el problema de exploración de {objetivo}', comprobarEmpiezaConExploracion);

Then(
  'antes de ese problema no se le ha mostrado la instrucción de {objetivo} ni el ejemplo resuelto {item}',
  (objetivo: string, ejemplo: string) => {
    const sesion = sesionDelEscenario();
    assert.equal(sesion.elementos[0]?.tipo, 'item', 'Antes del primer problema se le muestra algo');
    const problema = posicionDe(sesion, (elemento) => elemento.tipo === 'item');
    const instruccion = posicionDe(
      sesion,
      (elemento) => elemento.tipo === 'instruccion' && elemento.instruccion.objetivo === objetivo,
    );
    const ejemploVisto = posicionDe(
      sesion,
      (elemento) => elemento.tipo === 'ejemplo' && elemento.ejemplo.id === ejemplo,
    );
    assert.ok(instruccion === -1 || instruccion > problema, `La instrucción de ${objetivo} va antes del problema`);
    assert.ok(ejemploVisto === -1 || ejemploVisto > problema, `El ejemplo ${ejemplo} va antes del problema`);
  },
);

Then(
  'tras el feedback del problema, lo siguiente que presenta la sesión es la instrucción {texto}',
  (texto: string) => {
    const actual = mundo();
    assert.notEqual(actual.ayuda.itemRespondido, undefined, 'La persona no respondió el problema de exploración');
    const sesion = sesionPendiente(actual);
    assert.equal(elementoDe(sesion, 0, 'instruccion').instruccion.texto, texto);
    assert.equal(posicionDe(sesion, esInstruccion), 0);
  },
);

Then('no ve si ha acertado ni el feedback del problema hasta declarar su confianza', () => {
  assert.deepEqual(mundo().ayuda.recogida, { esperandoConfianza: true });
});

Then('después de declararla ve si su respuesta es correcta, la respuesta correcta y el feedback del problema', () => {
  comprobarFeedbackVisto(mundo());
});
