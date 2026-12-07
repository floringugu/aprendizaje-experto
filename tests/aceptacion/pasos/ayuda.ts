import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { EjemploPresentado, Sesion } from '../../../src/aplicacion/comun/sesiones.ts';
import { progresoDe, responderItems, responderProblemasDeLaSemana, retirarPasos } from '../soporte/acciones.ts';
import { presente } from '../soporte/comprobar.ts';
import { filasDelDominio } from '../soporte/csv.ts';
import { MS_POR_DIA } from '../soporte/reloj.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import {
  asegurarObjetivo,
  darProblemas,
  empezarPractica,
  practicarEnUnaSesionAnterior,
  presentarPrimerProblema,
} from '../soporte/ayuda.ts';
import { comprobarAlternancia, comprobarSoloProblemasDe } from '../soporte/ayuda-orden.ts';
import { ejemplosDe, itemsDe } from '../soporte/sesion.ts';

// Pasos de la ayuda adaptativa con retirada progresiva (AYUD). La ayuda son los pasos de los ejemplos
// resueltos; «sin ejemplos» quiere decir que se han retirado todos sus pasos.

const DIAS_SIN_RESPONDER = 1;
// `retirarPasos` deja el reloj 8 días después de cada bucle semanal.
const DIAS_DESDE_EL_ULTIMO_BUCLE = 8;

function practicar(objetivo: string): Sesion {
  return empezarPractica(mundo(), objetivo);
}

/** El ejemplo que estudió la persona; si no estudió ninguno, los de la sesión que empezó. */
function ejemplosVistos(): readonly EjemploPresentado[] {
  const estudiado = mundo().ayuda.ejemplo;
  return estudiado === undefined ? ejemplosDe(presente(mundo().sesion, 'la sesión')) : [estudiado];
}

function pasosRetirados(objetivo: string): number {
  return progresoDe(mundo(), objetivo).pasosRetirados;
}

function comprobarPasosRetirados(objetivo: string, esperados: number): void {
  assert.equal(pasosRetirados(objetivo), esperados);
}

// --- Contenido y estado de partida ---------------------------------------------------------------

Given(
  'que {objetivo} tiene el ejemplo resuelto {item} con los pasos {ids}',
  (objetivo: string, ejemplo: string, pasos: string[]) => {
    mundo().contenido().fijarEjemplo(objetivo, { id: ejemplo, pasos });
  },
);

Given('que {objetivo} tiene la ayuda completa', (objetivo: string) => {
  const actual = mundo();
  actual.preparar(() => {
    asegurarObjetivo(actual, objetivo);
    assert.equal(pasosRetirados(objetivo), 0, 'Al empezar, la ayuda es completa');
  });
});

Given('que {objetivo} tiene la ayuda completa y problemas', (objetivo: string) => {
  const actual = mundo();
  actual.preparar(() => {
    assert.equal(pasosRetirados(objetivo), 0, 'Al empezar, la ayuda es completa');
    darProblemas(actual, objetivo);
  });
});

Given('que {objetivo} tiene problemas', (objetivo: string) => {
  const actual = mundo();
  actual.preparar(() => {
    darProblemas(actual, objetivo);
  });
});

Given('que la persona practicó {objetivo} en una sesión anterior', (objetivo: string) => {
  const actual = mundo();
  actual.preparar(() => {
    practicarEnUnaSesionAnterior(actual, objetivo);
  });
});

// La persona nunca ha practicado nada si el escenario no dice lo contrario: no hay nada que preparar,
// solo se comprueba que el objetivo nombrado no tiene sesión previa de la persona.
Given('que la persona nunca ha practicado {objetivo}', (objetivo: string) => {
  const actual = mundo();
  actual.preparar(() => {
    assert.equal(
      actual.sesion,
      undefined,
      `La persona ya tiene una sesión cuando debería no haber practicado ${objetivo}`,
    );
  });
});

// Los pasos se retiran por el camino de verdad: bucles semanales con todos los problemas acertados.
Given('que {objetivo} tiene {int} paso(s) retirado(s)', (objetivo: string, pasos: number) => {
  const actual = mundo();
  actual.preparar(() => {
    retirarPasos(actual, objetivo, pasos);
  });
});

Given(
  'que en la última semana la persona acertó {int} de 20 problemas de {objetivo}',
  (aciertos: number, objetivo: string) => {
    const actual = mundo();
    actual.preparar(() => {
      responderProblemasDeLaSemana(actual, objetivo, aciertos);
    });
  },
);

Given('que en la última semana la persona no respondió ningún problema de {objetivo}', (objetivo: string) => {
  // Pasa la semana sin que la persona responda nada: antes se comprueba que el objetivo no tiene
  // ningún intento desde el último bucle (o desde el diagnóstico, si no ha habido bucle).
  const actual = mundo();
  actual.preparar(() => {
    const desde = actual.reloj.ahora().getTime() - DIAS_DESDE_EL_ULTIMO_BUCLE * MS_POR_DIA;
    const intentosDeLaSemana = filasDelDominio(actual, 'respuestas.csv').filter(
      (fila) => fila['objetivo'] === objetivo && new Date(`${fila['fecha'] ?? ''}Z`).getTime() > desde,
    );
    assert.deepEqual(intentosDeLaSemana, [], `La persona ya respondió problemas de ${objetivo} esta semana`);
    actual.reloj.avanzarDias(DIAS_SIN_RESPONDER);
  });
});

// --- Lo que hace la persona ----------------------------------------------------------------------

When('la persona practica {objetivo}', practicar);

When('la persona practica {objetivo} por primera vez', practicar);

When(
  'la persona acierta {int} problemas seguidos de {objetivo} a mitad de semana',
  (cantidad: number, objetivo: string) => {
    const actual = mundo();
    actual.listo();
    actual.contenido().asegurarProblemas(objetivo, cantidad);
    const problemas = actual
      .contenido()
      .itemsDe(objetivo)
      .filter((item) => item.tipo === 'problema');
    responderItems(actual, { items: problemas.slice(0, cantidad), aciertos: cantidad });
  },
);

When('la persona estudia el ejemplo resuelto {item}', (ejemplo: string) => {
  const actual = mundo();
  actual.listo();
  asegurarObjetivo(actual, actual.ayuda.objetivoNuevo?.id ?? '');
  const objetivo = actual
    .contenido()
    .objetivos.find((candidato) => candidato.ejemplos_resueltos.some((existente) => existente.id === ejemplo));
  actual.ayuda.ejemplo = aceptado(
    actual.listo().estudiarEjemplo({
      dominio: actual.dominio,
      objetivo: presente(objetivo, `un objetivo con ${ejemplo}`).id,
      ejemplo,
    }),
  );
});

// --- Lo que ve la persona ------------------------------------------------------------------------

Then(
  'la sesión alterna el ejemplo resuelto {item} con sus {int} pasos y un problema de {objetivo}',
  (ejemplo: string, pasos: number, objetivo: string) => {
    const sesion = presente(mundo().sesion, 'la sesión');
    comprobarAlternancia(sesion);
    const visto = presente(ejemplosDe(sesion)[0], 'ningún ejemplo en la sesión');
    assert.deepEqual([visto.id, visto.pasos.length], [ejemplo, pasos]);
    comprobarSoloProblemasDe(sesion, objetivo);
  },
);

Then('mientras responde un problema no ve el ejemplo resuelto', () => {
  const actual = mundo();
  const sesion = presente(actual.sesion, 'la sesión');
  const visto = presentarPrimerProblema(actual, sesion);
  const pasos = ejemplosDe(sesion).flatMap((ejemplo) => ejemplo.pasos);
  assert.ok(pasos.length > 0, 'La sesión no tiene ejemplo cuyos pasos buscar');
  assert.deepEqual(
    pasos.filter((paso) => JSON.stringify(visto).includes(paso)),
    [],
  );
});

Then('el ejemplo resuelto {item} muestra los pasos {ids}', (ejemplo: string, pasos: string[]) => {
  const visto = ejemplosVistos().find((candidato) => candidato.id === ejemplo);
  assert.deepEqual(presente(visto, `el ejemplo ${ejemplo}`).pasos, pasos);
});

Then('no muestra el paso {item}', (paso: string) => {
  const pasos = ejemplosVistos().flatMap((ejemplo) => ejemplo.pasos);
  assert.ok(pasos.length > 0, 'No se muestra ningún paso');
  assert.ok(!pasos.includes(paso), `Se muestra el paso ${paso}`);
});

Then('la sesión solo presenta problemas de {objetivo}', (objetivo: string) => {
  const sesion = presente(mundo().sesion, 'la sesión');
  assert.equal(itemsDe(sesion).length, sesion.elementos.length, 'Hay elementos que no son problemas');
  comprobarSoloProblemasDe(sesion, objetivo);
});

Then('no muestra ningún ejemplo resuelto', () => {
  assert.deepEqual(ejemplosDe(presente(mundo().sesion, 'la sesión')), []);
});

Then('{objetivo} tiene {int} paso(s) retirado(s)', comprobarPasosRetirados);

Then('{objetivo} sigue con {int} paso(s) retirado(s)', comprobarPasosRetirados);

Then('{objetivo} sigue con {int} paso(s) retirado(s) hasta el siguiente bucle semanal', comprobarPasosRetirados);

Then(
  'la siguiente sesión de {objetivo} vuelve a alternar el ejemplo resuelto {item}, con el paso {item}, y problemas',
  (objetivo: string, ejemplo: string, paso: string) => {
    const sesion = practicar(objetivo);
    comprobarAlternancia(sesion);
    const visto = ejemplosDe(sesion).find((candidato) => candidato.id === ejemplo);
    assert.deepEqual(presente(visto, `el ejemplo ${ejemplo}`).pasos, [paso]);
  },
);

Then('la aplicación no le pide que explique ningún paso', () => {
  assert.deepEqual(presente(mundo().ayuda.ejemplo, 'el ejemplo estudiado').instruccionesAutoexplicacion, []);
});

Then('no le muestra ninguna instrucción de autoexplicación', () => {
  // Solo los textos que ve la persona: los nombres internos de los campos no cuentan.
  const ejemplo = presente(mundo().ayuda.ejemplo, 'el ejemplo estudiado');
  for (const texto of [...ejemplo.pasos, ...ejemplo.instruccionesAutoexplicacion]) {
    assert.doesNotMatch(texto, /explic/i);
  }
});
