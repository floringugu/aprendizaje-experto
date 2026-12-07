import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { progresoCompleto, responder } from '../soporte/acciones.ts';
import { fallarExploracion } from '../soporte/bucle.ts';
import { presente } from '../soporte/comprobar.ts';
import { sembrarPorAcierto } from '../soporte/examen-final.ts';
import { mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import {
  calcularRango,
  calcularRangoDelDominio,
  comprobarDominado,
  describirRango,
  dominarEl,
  dominarTodoEl,
  fechasDeLasPruebas,
  fotoDeLosFicheros,
  hacerPruebaDeRetencion,
  irAlDia,
} from '../soporte/rangos.ts';

// Pasos de los rangos de MAST (MAST-9 a MAST-12). El rango se calcula cada vez con `consultarRangoDeObjetivo`
// y `consultarRangoDeDominio`, que miran el reloj: los pasos «Dado» dejan al objetivo dominado en una fecha
// con unas pruebas de retención hechas, y el «Cuando» dice en qué fecha se calcula. Los «Entonces» vuelven a
// calcularlo, así que valen igual tras un «Cuando» que no lo calcula (MAST-11.1).

const PRIMER_EXAMEN = '2026-01-15';
const SEGUNDO_EXAMEN = '2026-04-15';
const ACIERTO_DEL_EXAMEN = 0.9;
const FASE_DE_LA_PERSONA_EXPERTA = 'avanzado_experto';
/** El texto que escribe el feature en lugar de `<pruebas>`: no, la del día o las de dos días. */
const PRUEBAS = '(ninguna prueba|la del \\d{4}-\\d{2}-\\d{2}|las del \\d{4}-\\d{2}-\\d{2} y \\d{4}-\\d{2}-\\d{2})';

function sinIntentos(actual: Mundo, objetivo: string): void {
  const conIntento = actual
    .contenido()
    .itemsDe(objetivo)
    .filter((item) => actual.intentos.has(item.id));
  assert.deepEqual(conIntento, [], `${objetivo} ya tiene intentos y el escenario dice que no`);
}

// --- Cómo está el objetivo ----------------------------------------------------------------------

Given('que la persona no ha hecho ningún intento en {objetivo}', (objetivo: string) => {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  actual.preparar(() => {
    sinIntentos(actual, objetivo);
  });
});

// El problema de exploración es el primer intento de un objetivo nuevo, y no cuenta para el rango (MAST-9.2).
Given(/^que la persona solo ha hecho el problema de exploración de (O\d+) \(AYUD-5\)$/, (objetivo: string) => {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  actual.preparar(() => {
    fallarExploracion(actual, objetivo);
  });
});

Given(
  'que {objetivo} quedó dominado el {fecha} con un acierto sin ayuda del {fraccion}',
  (objetivo: string, fecha: string, acierto: number) => {
    const actual = mundo();
    actual.objetivoEnCurso = objetivo;
    actual.preparar(() => {
      dominarEl(actual, { objetivo, fecha, acierto });
    });
  },
);

// «Ninguna prueba» no hace ninguna; cada fecha es una prueba hecha ese día y acertada como siempre.
Given(
  new RegExp(`^que la persona ha hecho ${PRUEBAS} de retención de (O\\d+) y (O\\d+) sigue dominado$`),
  (pruebas: string, objetivo: string, sigueDominado: string) => {
    const actual = mundo();
    assert.equal(sigueDominado, objetivo, 'El escenario habla de dos objetivos distintos');
    actual.objetivoEnCurso = objetivo;
    actual.preparar(() => {
      fechasDeLasPruebas(pruebas).forEach((fecha) => {
        hacerPruebaDeRetencion(actual, { objetivo, fecha });
      });
      comprobarDominado(actual, objetivo, true);
    });
  },
);

Given('que la persona no ha hecho ninguna prueba de retención de {objetivo}', (objetivo: string) => {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  actual.preparar(() => {
    assert.deepEqual(actual.maestria.pruebasHechas, [], 'La persona ya hizo pruebas de retención');
  });
});

Given(
  'que la persona hizo la prueba de retención del {fecha} y {objetivo} sigue dominado',
  (fecha: string, objetivo: string) => {
    const actual = mundo();
    actual.objetivoEnCurso = objetivo;
    actual.preparar(() => {
      hacerPruebaDeRetencion(actual, { objetivo, fecha });
      comprobarDominado(actual, objetivo, true);
    });
  },
);

// MAST-9.7: el rango se calcula tras reiniciar el servidor, así que el progreso tiene que estar en el disco.
Given(
  'que {objetivo} quedó dominado el {fecha} y la persona hizo la prueba de retención del {fecha}',
  (objetivo: string, dominado: string, prueba: string) => {
    const actual = mundo();
    actual.objetivoEnCurso = objetivo;
    actual.pantallas.persistente = true;
    actual.preparar(() => {
      dominarTodoEl(actual, { objetivo, fecha: dominado });
      hacerPruebaDeRetencion(actual, { objetivo, fecha: prueba });
    });
  },
);

// MAST-11.3: Diamante tras las dos pruebas, y el día indicado falla un ítem que sabía y vuelve a Bronce III.
Given('que {objetivo} fue Diamante y volvió a Bronce III el {fecha}', (objetivo: string, fecha: string) => {
  const actual = mundo();
  actual.objetivoEnCurso = objetivo;
  actual.preparar(() => {
    dominarEl(actual, { objetivo, fecha: '2026-03-02', acierto: 0.85 });
    hacerPruebaDeRetencion(actual, { objetivo, fecha: '2026-03-09' });
    hacerPruebaDeRetencion(actual, { objetivo, fecha: '2026-03-30' });
    assert.equal(calcularRango(actual, objetivo).rango, 'Diamante', `${objetivo} no llegó a Diamante`);
    irAlDia(actual, fecha);
    const acertado = actual
      .contenido()
      .itemsDe(objetivo)
      .find((item) => actual.intentos.get(item.id) === true);
    responder(actual, {
      item: presente(acertado, `un ítem acertado de ${objetivo}`).id,
      correcta: false,
      contexto: 'repaso',
    });
    assert.equal(describirRango(calcularRango(actual, objetivo)), 'Bronce III', `${objetivo} no volvió a Bronce III`);
  });
});

// --- Cómo está el dominio ------------------------------------------------------------------------

// Sin ningún examen final aprobado no hay nivel experto (TARE-3): no hay nada que sembrar.
Given(/^que la persona no ha alcanzado el nivel experto \(TARE-3\)$/, () => {
  const actual = mundo();
  actual.preparar(() => {
    assert.equal(actual.tareas.resultadoDelExamen, undefined, 'La persona ya entregó un examen final');
  });
});

// Dos exámenes finales aprobados con más de 3 meses de separación (TARE-3.1): la persona está en la fase experta.
Given(/^que la persona ha alcanzado el nivel experto \(TARE-3\)$/, () => {
  const actual = mundo();
  actual.preparar(() => {
    assert.equal(progresoCompleto(actual).fase, FASE_DE_LA_PERSONA_EXPERTA, 'Solo se alcanza en la fase avanzada');
    sembrarPorAcierto(actual, PRIMER_EXAMEN, ACIERTO_DEL_EXAMEN);
    sembrarPorAcierto(actual, SEGUNDO_EXAMEN, ACIERTO_DEL_EXAMEN);
  });
});

// --- Lo que hace la persona ----------------------------------------------------------------------

When('la aplicación calcula el rango de {objetivo}', (objetivo: string) => {
  const actual = mundo();
  actual.listo();
  actual.maestria.ficherosAntes = fotoDeLosFicheros(actual);
  calcularRango(actual, objetivo);
});

When('la aplicación calcula el rango de {objetivo} el {fecha}', (objetivo: string, fecha: string) => {
  const actual = mundo();
  actual.listo();
  irAlDia(actual, fecha);
  actual.maestria.ficherosAntes = fotoDeLosFicheros(actual);
  calcularRango(actual, objetivo);
});

When('la aplicación calcula el rango del dominio', () => {
  calcularRangoDelDominio(mundo());
});

// MAST-11.3: al dominarlo otra vez, sus pruebas de retención se programan de nuevo desde ese día.
When('{objetivo} queda dominado otra vez el {fecha}', (objetivo: string, fecha: string) => {
  const actual = mundo();
  actual.listo();
  dominarTodoEl(actual, { objetivo, fecha });
});

When(
  'la persona falla en la prueba de retención del {fecha} un ítem de {objetivo} que había acertado',
  (fecha: string, objetivo: string) => {
    const actual = mundo();
    actual.listo();
    irAlDia(actual, fecha);
    const acertado = actual
      .contenido()
      .itemsDe(objetivo)
      .find((item) => actual.intentos.get(item.id) === true);
    responder(actual, {
      item: presente(acertado, `un ítem acertado de ${objetivo}`).id,
      correcta: false,
      contexto: 'retencion',
    });
  },
);

// --- Lo que ve la persona ------------------------------------------------------------------------

Then('{objetivo} no tiene rango', (objetivo: string) => {
  assert.equal(describirRango(calcularRango(mundo(), objetivo)), 'sin rango', `Rango de ${objetivo}`);
});

Then('el rango de {objetivo} es {texto}', (objetivo: string, rango: string) => {
  assert.equal(describirRango(calcularRango(mundo(), objetivo)), rango, `Rango de ${objetivo}`);
});

Then('el rango de {objetivo} no tiene nivel', (objetivo: string) => {
  const rango = calcularRango(mundo(), objetivo);
  assert.notEqual(rango.rango, undefined, `${objetivo} no tiene rango`);
  assert.equal(rango.nivel, undefined, `El rango de ${objetivo} tiene un nivel`);
});

Then('calcular el rango no cambia ningún fichero de datos de la persona', () => {
  const actual = mundo();
  const antes = presente(actual.maestria.ficherosAntes, 'los ficheros antes de calcular el rango');
  assert.equal(fotoDeLosFicheros(actual), antes, 'Calcular el rango cambió un fichero de datos');
});

Then('las pruebas de retención hechas antes no cuentan para el rango', () => {
  const actual = mundo();
  assert.notEqual(actual.maestria.pruebasHechas.length, 0, 'El escenario no hizo ninguna prueba de retención antes');
  assert.equal(describirRango(calcularRango(actual, actual.objetivoEnCurso)), 'Plata');
});

Then('el rango del dominio es {texto}', (rango: string) => {
  assert.equal(calcularRangoDelDominio(mundo()), rango, 'Rango del dominio');
});

Then('el dominio no tiene rango', () => {
  assert.equal(calcularRangoDelDominio(mundo()), undefined, 'Rango del dominio');
});

Then('el rango del dominio sigue siendo {texto}', (rango: string) => {
  assert.equal(calcularRangoDelDominio(mundo()), rango, 'Rango del dominio');
});
