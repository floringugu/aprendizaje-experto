import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import type { NivelRubrica } from '../../../src/aplicacion/comun/contenido.ts';
import type { TareaListada, TareaPresentada } from '../../../src/aplicacion/tare/tareas.ts';
import { presente } from '../soporte/comprobar.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import {
  partirDeTextoProfesional,
  practicarEnOrden,
  practicarTarea,
  textoProfesionalPresentado,
} from '../soporte/tareas.ts';

// Pasos de las tareas representativas (TARE-1). La aplicación no puntúa las tareas.

function tareaActual(): TareaPresentada {
  mundo().listo();
  return presente(mundo().tareas.tareaPresentada, 'la tarea presentada');
}

// --- Contenido: la rúbrica de la tarea --------------------------------------------------------------

Given(
  'que la rúbrica de {tarea} tiene el criterio {texto} con estos niveles:',
  (tarea: string, criterio: string, tabla: DataTable) => {
    const niveles = tabla
      .hashes()
      .map((fila): NivelRubrica => ({ nivel: Number(fila['nivel']), descriptor: fila['descriptor'] ?? '' }));
    mundo().contenido().fijarRubrica(tarea, [{ criterio, niveles }]);
  },
);

// --- Practicar tareas (TARE-1) ----------------------------------------------------------------------

When('pide una tarea de práctica', () => {
  const actual = mundo();
  actual.tareas.tareaPresentada = aceptado(actual.listo().pedirTarea({ dominio: actual.dominio }));
});

Then('se le presenta {tarea} con su enunciado y su rúbrica', (tarea: string) => {
  const esperada = presente(
    mundo()
      .contenido()
      .tareas.find((candidata) => candidata.id === tarea),
    tarea,
  );
  const presentada = tareaActual();
  assert.equal(presentada.tarea, tarea);
  assert.equal(presentada.enunciado, esperada.enunciado);
  assert.deepEqual(presentada.rubrica, esperada.rubrica);
});

Given('que ha practicado {ids}', (tareas: readonly string[]) => {
  const actual = mundo();
  actual.preparar(() => {
    practicarEnOrden(actual, tareas);
  });
});

// --- Tareas que parten de un texto profesional (TARE-1.5) -------------------------------------------

Given('que {tarea} parte del texto profesional {texto}', (tarea: string, documento: string) => {
  const actual = mundo();
  actual.preparar(() => {
    partirDeTextoProfesional(actual, tarea, documento);
  });
});

// La aplicación presenta las tareas en el orden del contenido: pedir T3 es pedir tareas hasta que toca.
When('la persona pide la tarea {tarea}', (tarea: string) => {
  const actual = mundo();
  actual.preparar(() => {
    practicarTarea(actual, tarea);
  });
  actual.listo();
});

Then('se le presenta el texto profesional {texto}', (documento: string) => {
  assert.equal(textoProfesionalPresentado(tareaActual()), documento);
});

Then('el enunciado de {tarea} nombra {texto}', (tarea: string, documento: string) => {
  const presentada = tareaActual();
  assert.equal(presentada.tarea, tarea);
  assert.ok(presentada.enunciado.includes(documento), `El enunciado «${presentada.enunciado}» no nombra ${documento}`);
});

Then('{tarea} queda marcada como practicada', (tarea: string) => {
  const actual = mundo();
  const tareas: readonly TareaListada[] = aceptado(actual.listo().consultarTareas({ dominio: actual.dominio }));
  assert.equal(
    presente(
      tareas.find((candidata) => candidata.tarea === tarea),
      tarea,
    ).practicada,
    true,
  );
});

Given('que la persona ha hecho la tarea {tarea}', (tarea: string) => {
  const actual = mundo();
  actual.preparar(() => {
    practicarTarea(actual, tarea);
  });
});

Then('la aplicación no le asigna ninguna puntuación', () => {
  assert.doesNotMatch(JSON.stringify(tareaActual()), /puntu|nota|score/i);
});

Then('no le pide que puntúe su propio trabajo', () => {
  assert.equal(tareaActual().pideAutoevaluacion, false);
});
