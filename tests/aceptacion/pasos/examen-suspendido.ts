import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import { aFase, llegarAFase, progresoDe, responderItems } from '../soporte/acciones.ts';
import { presente } from '../soporte/comprobar.ts';
import { describirAcierto, idsDeObjetivos, preguntasSembradas, sembrarExamen } from '../soporte/examen-final.ts';
import type { PreguntaSembrada } from '../soporte/examen-final.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { AciertosDeTotal } from '../soporte/tipos-de-tarjetas.ts';

// Pasos del examen suspendido (TARE-5): los objetivos fallados vuelven a la práctica, y el examen vuelve
// cuando se dominan otra vez con intentos posteriores al examen. El examen se siembra ya corregido.

const PREGUNTAS_POR_OBJETIVO = 5;

Given('que la persona está en la fase {texto}, con {ids} dominados', (fase: string, objetivos: string[]) => {
  const actual = mundo();
  assert.deepEqual(objetivos, idsDeObjetivos(actual));
  actual.preparar(() => {
    llegarAFase(actual, aFase(fase));
  });
});

Given(
  'que, antes del examen, el último intento de {aciertos_de_total} ítems de {objetivo} fue correcto',
  (cuenta: AciertosDeTotal, objetivo: string) => {
    const actual = mundo();
    actual.preparar(() => {
      const items = actual.contenido().itemsDe(objetivo);
      assert.equal(items.length, cuenta.total);
      responderItems(actual, { items, aciertos: cuenta.aciertos });
    });
  },
);

Given(
  'que la persona suspendió un examen final de {texto} en el que falló {objetivo}',
  (dominio: string, fallado: string) => {
    const actual = mundo();
    assert.equal(actual.dominio, dominio);
    actual.preparar(() => {
      const preguntas = idsDeObjetivos(actual).flatMap((objetivo) =>
        preguntasSembradas(actual, {
          total: PREGUNTAS_POR_OBJETIVO,
          dudosas: 0,
          acertadas: objetivo === fallado ? 0 : PREGUNTAS_POR_OBJETIVO,
          objetivo,
        }),
      );
      sembrarExamen(actual, preguntas);
    });
  },
);

When(
  'la persona entrega un examen final de {texto} con este resultado por objetivo:',
  (dominio: string, tabla: DataTable) => {
    const actual = mundo();
    assert.equal(actual.dominio, dominio);
    actual.listo();
    const preguntas: PreguntaSembrada[] = tabla.hashes().flatMap((fila) =>
      preguntasSembradas(actual, {
        total: Number(fila['preguntas']),
        dudosas: Number(fila['dudosas']),
        acertadas: Number(fila['acertadas']),
        objetivo: fila['objetivo'] ?? '',
      }),
    );
    sembrarExamen(actual, preguntas);
  },
);

Then('el examen está suspendido, con un acierto de {acierto}', (acierto: string) => {
  const resultado = presente(mundo().tareas.resultadoDelExamen, 'el resultado del examen');
  assert.equal(resultado.aprobado, false);
  assert.equal(describirAcierto(resultado), acierto);
});

Then('{objetivo} deja de estar dominado y vuelve a la cola de práctica', (objetivo: string) => {
  const progreso = progresoDe(mundo(), objetivo);
  assert.notEqual(progreso.estado, 'dominado');
  assert.equal(progreso.enColaDePractica, true);
});

Then('{ids} siguen dominados', (objetivos: string[]) => {
  objetivos.forEach((objetivo) => {
    assert.equal(progresoDe(mundo(), objetivo).estado, 'dominado', `${objetivo} no sigue dominado`);
  });
});

/** Tras el examen, responde los `cuantos` primeros ítems del objetivo, acierta los `aciertos` primeros y lo evalúa. */
function responderTrasElExamen(objetivo: string, cuantos: number, aciertos: number): void {
  const actual = mundo();
  actual.listo();
  const items = actual.contenido().itemsDe(objetivo).slice(0, cuantos);
  assert.equal(items.length, cuantos);
  responderItems(actual, { items, aciertos });
  aceptado(actual.aplicacion().evaluarObjetivo({ dominio: actual.dominio, objetivo }));
}

When(
  'después del examen responde los {int} ítems de {objetivo} y acierta {int}',
  (cuantos: number, objetivo: string, aciertos: number) => {
    responderTrasElExamen(objetivo, cuantos, aciertos);
  },
);

When(
  'después del examen responde {int} de los ítems de {objetivo} y acierta {int}',
  (cuantos: number, objetivo: string, aciertos: number) => {
    responderTrasElExamen(objetivo, cuantos, aciertos);
  },
);
