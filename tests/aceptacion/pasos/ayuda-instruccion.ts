import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Sesion } from '../../../src/aplicacion/comun/sesiones.ts';
import { asegurarObjetivo, darProblemas, presentarPrimerProblema } from '../soporte/ayuda.ts';
import {
  comprobarAlternancia,
  comprobarSoloProblemasDe,
  esInstruccion,
  instruccionesDe,
  posicionDe,
  sesionConElementos,
} from '../soporte/ayuda-orden.ts';
import { presente } from '../soporte/comprobar.ts';
import { hacerElDiagnosticoDeLaPersona } from './diagnostico.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { ejemplosDe, iniciarSesionDePractica, itemsDe } from '../soporte/sesion.ts';

// Pasos de la instrucción de la primera sesión de un objetivo (AYUD-4) y del diagrama (AYUD-7).

const DIAS_HASTA_EL_REPASO = 8;
const CABECERA_SVG = '<svg xmlns="http://www.w3.org/2000/svg">';

function diagramaDe(nombre: string): string {
  return `${CABECERA_SVG}<title>Diagrama de ${nombre}</title></svg>`;
}

function sesionDelEscenario(): Sesion {
  return sesionConElementos(mundo().sesion);
}

function textoDeLaInstruccion(actual: Mundo, objetivo: string): string {
  const encontrado = actual.contenido().objetivos.find((candidato) => candidato.id === objetivo);
  return presente(encontrado, `el objetivo ${objetivo}`).instruccion;
}

// --- El objetivo que se aprueba con la persona ya en su fase -------------------------------------

// El Antecedentes se encola antes de «la persona está en la fase…»: aquí solo se recuerda qué objetivo es y
// cada paso que lo toca lo mete en el contenido (`asegurarObjetivo`), ya con la persona en su fase.
Given(
  'que {objetivo} se aprobó en la revisión del material, sin dominarlo ni practicarlo, con la instrucción {texto} y el ejemplo resuelto {item}',
  (objetivo: string, instruccion: string, ejemplo: string) => {
    mundo().ayuda.objetivoNuevo = { id: objetivo, instruccion, ejemplo };
  },
);

Given(
  'que {objetivo} se aprobó en la revisión del material, sin dominarlo ni practicarlo, con la instrucción {texto}, el ejemplo resuelto {item} y problemas',
  (objetivo: string, instruccion: string, ejemplo: string) => {
    const actual = mundo();
    actual.ayuda.objetivoNuevo = { id: objetivo, instruccion, ejemplo };
    actual.preparar(() => {
      darProblemas(actual, objetivo);
    });
  },
);

Given('que {objetivo} tiene la instrucción {texto}', (objetivo: string, instruccion: string) => {
  const actual = mundo();
  actual.preparar(() => {
    asegurarObjetivo(actual, objetivo);
    const contenido = actual.contenido();
    contenido.objetivos = contenido.objetivos.map((existente) =>
      existente.id === objetivo ? { ...existente, instruccion } : existente,
    );
  });
});

// --- La instrucción antes de cualquier ejemplo (AYUD-4) ------------------------------------------

Then('la sesión empieza mostrando la instrucción {texto}', (texto: string) => {
  const primero = sesionDelEscenario().elementos[0];
  assert.equal(primero?.tipo, 'instruccion', 'La sesión no empieza por la instrucción');
  assert.equal(primero.instruccion.texto, texto);
});

Then('después alterna el ejemplo resuelto {item} con problemas de {objetivo}', (ejemplo: string, objetivo: string) => {
  const sesion = sesionDelEscenario();
  const resto = { ...sesion, elementos: sesion.elementos.slice(1) };
  assert.equal(presente(ejemplosDe(resto)[0], 'ningún ejemplo tras la instrucción').id, ejemplo);
  comprobarAlternancia(resto);
  comprobarSoloProblemasDe(resto, objetivo);
});

Then('no presenta ningún problema antes de la instrucción', () => {
  const sesion = sesionDelEscenario();
  const instruccion = posicionDe(sesion, esInstruccion);
  assert.ok(instruccion >= 0, 'La sesión no tiene instrucción');
  assert.deepEqual(
    sesion.elementos.slice(0, instruccion).filter((elemento) => elemento.tipo === 'item'),
    [],
  );
});

Then('la sesión muestra la instrucción {texto} antes del ejemplo resuelto {item}', (texto: string, ejemplo: string) => {
  const sesion = sesionDelEscenario();
  const instruccion = posicionDe(
    sesion,
    (elemento) => elemento.tipo === 'instruccion' && elemento.instruccion.texto === texto,
  );
  const ejemploResuelto = posicionDe(
    sesion,
    (elemento) => elemento.tipo === 'ejemplo' && elemento.ejemplo.id === ejemplo,
  );
  assert.ok(instruccion >= 0, `La sesión no muestra la instrucción «${texto}»`);
  assert.ok(ejemploResuelto > instruccion, `El ejemplo ${ejemplo} no va después de la instrucción`);
});

Then('no muestra ningún ejemplo resuelto antes de la instrucción', () => {
  const sesion = sesionDelEscenario();
  const instruccion = posicionDe(sesion, esInstruccion);
  assert.ok(instruccion >= 0, 'La sesión no tiene instrucción');
  assert.deepEqual(ejemplosDe({ ...sesion, elementos: sesion.elementos.slice(0, instruccion) }), []);
});

function comprobarSinInstruccion(objetivo: string): void {
  const instrucciones = instruccionesDe(sesionDelEscenario()).filter((visto) => visto.objetivo === objetivo);
  assert.deepEqual(instrucciones, [], `La sesión muestra la instrucción de ${objetivo}`);
}

Then('la sesión no muestra la instrucción de {objetivo}', comprobarSinInstruccion);

Then('mientras responde un problema no ve la instrucción de {objetivo}', (objetivo: string) => {
  const actual = mundo();
  const sesion = sesionDelEscenario();
  assert.equal(instruccionesDe(sesion).length, 1, 'La sesión no muestra la instrucción: no hay nada que ocultar');
  const visto = presentarPrimerProblema(actual, sesion);
  assert.ok(!JSON.stringify(visto).includes(textoDeLaInstruccion(actual, objetivo)));
});

// --- Un objetivo dominado en el diagnóstico (AYUD-4.5) -------------------------------------------

// «En el diagnóstico la persona domina…» solo apunta lo que va a responder: el diagnóstico previo de los
// escenarios se cierra sin ítems y no dominaría nada. Si hay plan, la persona hace el diagnóstico antes de actuar.
function hacerElDiagnosticoSiHayPlan(actual: Mundo): void {
  if (actual.diagnostico.respuestas.size > 0) {
    actual.diagnosticoPrevio = false;
    hacerElDiagnosticoDeLaPersona();
  }
}

When('la persona empieza una sesión de práctica con {objetivo}', (objetivo: string) => {
  hacerElDiagnosticoSiHayPlan(mundo());
  iniciarSesionDePractica(mundo(), { objetivo });
});

// Si no toca repasar nada, la aplicación puede rechazar la petición: tampoco entonces se muestra la instrucción.
When('la persona hace un repaso programado de {objetivo}', (objetivo: string) => {
  const actual = mundo();
  hacerElDiagnosticoSiHayPlan(actual);
  const app = actual.listo();
  actual.reloj.avanzarDias(DIAS_HASTA_EL_REPASO);
  const resultado = app.iniciarSesion({ dominio: actual.dominio, tipo: 'repaso', objetivo });
  actual.sesion = resultado.ok ? resultado.valor : { tipo: 'repaso', intercalada: false, elementos: [] };
});

Then('no se le muestra la instrucción de {objetivo}', (objetivo: string) => {
  const sesion = presente(mundo().sesion, 'la sesión');
  assert.deepEqual(
    instruccionesDe(sesion).filter((visto) => visto.objetivo === objetivo),
    [],
  );
});

// --- El diagrama (AYUD-7) ------------------------------------------------------------------------

Given(
  'que la instrucción de {objetivo} y su ejemplo resuelto {item} tienen cada uno su diagrama',
  (objetivo: string, ejemplo: string) => {
    const contenido = mundo().contenido();
    contenido.objetivos = contenido.objetivos.map((existente) =>
      existente.id === objetivo
        ? {
            ...existente,
            diagrama: diagramaDe(objetivo),
            ejemplos_resueltos: existente.ejemplos_resueltos.map((resuelto) =>
              resuelto.id === ejemplo ? { ...resuelto, diagrama: diagramaDe(ejemplo) } : resuelto,
            ),
          }
        : existente,
    );
  },
);

Then('la instrucción de {objetivo} se muestra junto a su diagrama', (objetivo: string) => {
  const visto = instruccionesDe(sesionDelEscenario()).find((candidata) => candidata.objetivo === objetivo);
  assert.equal(presente(visto, `la instrucción de ${objetivo}`).diagrama, diagramaDe(objetivo));
});

Then('el ejemplo resuelto {item} se muestra junto a su diagrama', (ejemplo: string) => {
  assert.equal(presente(mundo().ayuda.ejemplo, 'el ejemplo estudiado').diagrama, diagramaDe(ejemplo));
});

Then('no muestra el diagrama de {item}, que podría dar el paso retirado', (ejemplo: string) => {
  const visto = presente(mundo().ayuda.ejemplo, 'el ejemplo estudiado');
  assert.equal(visto.id, ejemplo, `El ejemplo estudiado no es ${ejemplo}`);
  assert.equal(visto.diagrama, undefined);
  assert.doesNotMatch(JSON.stringify(visto), /<svg/);
});

Then('mientras responde un problema no ve ningún diagrama', () => {
  const actual = mundo();
  const problema = presente(itemsDe(sesionDelEscenario())[0], 'ningún problema en la sesión');
  const visto = aceptado(
    actual.listo().presentarItem({ dominio: actual.dominio, item: problema.id, contexto: 'practica' }),
  );
  assert.doesNotMatch(JSON.stringify(visto), /<svg|diagrama/);
});

Then('la aplicación no le pregunta por su estilo de aprendizaje ni si prefiere imágenes o texto', () => {
  const visto = presente(mundo().ayuda.ejemplo, 'el ejemplo estudiado');
  assert.doesNotMatch(JSON.stringify(visto), /estilo|prefier|imágenes/i);
});
