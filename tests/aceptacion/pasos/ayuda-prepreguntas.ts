import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { ItemContenido } from '../../../src/aplicacion/comun/contenido.ts';
import type { Sesion } from '../../../src/aplicacion/comun/sesiones.ts';
import {
  agregarConOpciones,
  asegurarObjetivo,
  CONTEXTO_PREVIO,
  comprobarFeedbackVisto,
  darProblemasSiNoHay,
  empezarPractica,
  previosDe,
  reemplazarItems,
  responderCapturando,
  responderPrevios,
  sesionPendiente,
  tieneOpciones,
} from '../soporte/ayuda.ts';
import { elementoDe, esPrevio, posicionDe, prepreguntasDe, sesionConElementos } from '../soporte/ayuda-orden.ts';
import { mundo } from '../soporte/mundo.ts';
import { iniciarSesionDePractica } from '../soporte/sesion.ts';

// Pasos de las prepreguntas de un objetivo nuevo en la fase intermedia (AYUD-8). Una prepregunta es un ítem
// normal de tipo «hecho», con opciones y no reservado; se responde con el contexto «prepregunta».

function sesionDelEscenario(): Sesion {
  return sesionConElementos(mundo().sesion);
}

type DatosDelMezclado = [objetivo: string, sinOpciones: string, reservado: string, problema: string, ids: string[]];

// Cucumber compara los parámetros de la frase con `función.length`, que un resto de parámetros deja en 0, y la regla
// `max-params` del lint no deja declarar cinco. Se declara el resto y se le da la aridad de la frase.
function conAridad<Argumentos extends unknown[]>(
  parametros: number,
  paso: (...argumentos: Argumentos) => void,
): (...argumentos: Argumentos) => void {
  return Object.defineProperty(
    (...argumentos: Argumentos) => {
      paso(...argumentos);
    },
    'length',
    { value: parametros },
  );
}

// --- Los ítems del objetivo ----------------------------------------------------------------------

Given('que {objetivo} tiene los ítems {ids} de tipo «hecho» con opciones', (objetivo: string, ids: string[]) => {
  const actual = mundo();
  actual.preparar(() => {
    agregarConOpciones(actual, objetivo, ids);
  });
});

Given(
  'que {objetivo} tiene los ítems {ids} de tipo «hecho» con opciones, en ese orden',
  (objetivo: string, ids: string[]) => {
    const actual = mundo();
    actual.preparar(() => {
      agregarConOpciones(actual, objetivo, ids);
    });
  },
);

Given('que {objetivo} solo tiene los ítems {ids} de tipo «hecho» con opciones', (objetivo: string, ids: string[]) => {
  const actual = mundo();
  actual.preparar(() => {
    reemplazarItems(actual, objetivo, []);
    agregarConOpciones(actual, objetivo, ids);
  });
});

function esHechoConOpciones(item: ItemContenido, objetivo: string): boolean {
  return item.objetivo === objetivo && item.tipo === 'hecho' && tieneOpciones(item);
}

Given('que {objetivo} no tiene ítems de tipo «hecho» con opciones', (objetivo: string) => {
  const actual = mundo();
  actual.preparar(() => {
    asegurarObjetivo(actual, objetivo);
    const contenido = actual.contenido();
    contenido.items = contenido.items.filter((item) => !esHechoConOpciones(item, objetivo));
  });
});

const HECHOS_SIN_OPCIONES = 3;

Given('que {objetivo} solo tiene ítems de tipo «hecho» sin opciones', (objetivo: string) => {
  const actual = mundo();
  actual.preparar(() => {
    reemplazarItems(
      actual,
      objetivo,
      Array.from({ length: HECHOS_SIN_OPCIONES }, () => ({ tipo: 'hecho' as const, respuesta: { aceptadas: ['x'] } })),
    );
  });
});

// AYUD-5.9: con un solo problema, la primera sesión no tiene intento de exploración.
Given('que {objetivo} solo tiene un ítem de tipo «problema»', (objetivo: string) => {
  const actual = mundo();
  actual.preparar(() => {
    reemplazarItems(actual, objetivo, [{ tipo: 'problema' }]);
  });
});

// El mezclado de AYUD-8.5: solo H2 y H3 reúnen las cuatro condiciones de una prepregunta.
Given(
  'que {objetivo} tiene, en este orden, el ítem {item} de tipo «hecho» sin opciones, el ítem {item} de tipo «hecho» con opciones y reservado, el ítem {item} de tipo «problema» con opciones y los ítems {ids} de tipo «hecho» con opciones',
  conAridad(5, (...[objetivo, sinOpciones, reservado, problema, ids]: DatosDelMezclado) => {
    const actual = mundo();
    actual.preparar(() => {
      reemplazarItems(actual, objetivo, [
        { id: sinOpciones, tipo: 'hecho', respuesta: { aceptadas: ['x'] } },
        { id: reservado, tipo: 'hecho', reservado: true },
        { id: problema, tipo: 'problema' },
        ...ids.map((id) => ({ id, tipo: 'hecho' as const })),
      ]);
    });
  }),
);

// El ajuste semanal mira las respuestas de la última semana: las únicas fueron las prepreguntas, acertadas.
Given(
  'que en la última semana las únicas respuestas de la persona a ítems de {objetivo} fueron aciertos en sus prepreguntas',
  (objetivo: string) => {
    const actual = mundo();
    actual.preparar(() => {
      darProblemasSiNoHay(actual, objetivo);
      const sesion = iniciarSesionDePractica(actual, { objetivo });
      responderPrevios(actual, sesion, { papel: 'prepregunta', correcta: true });
    });
  },
);

// --- Lo que hace la persona ----------------------------------------------------------------------

const RESULTADOS: readonly (readonly [string, boolean])[] = [
  ['acierta', true],
  ['falla', false],
];

for (const [verbo, correcta] of RESULTADOS) {
  When(`la persona practica {objetivo} y ${verbo} las tres prepreguntas`, (objetivo: string) => {
    const actual = mundo();
    responderPrevios(actual, empezarPractica(actual, objetivo), { papel: 'prepregunta', correcta });
  });
}

When('la persona practica {objetivo} y responde la prepregunta {item}', (objetivo: string, item: string) => {
  const actual = mundo();
  const sesion = empezarPractica(actual, objetivo);
  assert.ok(
    previosDe(sesion, 'prepregunta').some(({ id }) => id === item),
    `La sesión no presenta ${item} como prepregunta`,
  );
  responderCapturando(actual, { item, correcta: true, contexto: CONTEXTO_PREVIO.prepregunta });
});

// --- Lo que ve la persona ------------------------------------------------------------------------

Then('la sesión no presenta ninguna prepregunta', () => {
  assert.deepEqual(prepreguntasDe(sesionDelEscenario()), []);
});

Then('la sesión presenta como prepreguntas {ids}, en ese orden', (ids: string[]) => {
  assert.deepEqual(prepreguntasDe(sesionDelEscenario()), ids);
});

Then('la sesión presenta como prepreguntas {ids}', (ids: string[]) => {
  assert.deepEqual(prepreguntasDe(sesionDelEscenario()), ids);
});

function comprobarNoSonPrepreguntas(ids: readonly string[]): void {
  const prepreguntas = prepreguntasDe(sesionDelEscenario());
  ids.forEach((id) => {
    assert.ok(!prepreguntas.includes(id), `La sesión presenta ${id} como prepregunta`);
  });
}

Then('no presenta {ids} ni {item} como prepreguntas', (ids: string[], item: string) => {
  comprobarNoSonPrepreguntas([...ids, item]);
});

Then('lo primero que ve es la prepregunta {item}', (item: string) => {
  const primero = elementoDe(sesionDelEscenario(), 0, 'item');
  assert.deepEqual([primero.previo, primero.item.id], ['prepregunta', item]);
});

Then(
  'tras las prepreguntas {ids}, lo siguiente que presenta la sesión es la instrucción {texto}',
  (ids: string[], texto: string) => {
    const sesion = sesionDelEscenario();
    assert.deepEqual(prepreguntasDe(sesion), ids);
    const ultima = sesion.elementos.findLastIndex((elemento) => esPrevio('prepregunta')(elemento));
    assert.equal(elementoDe(sesion, ultima + 1, 'instruccion').instruccion.texto, texto);
  },
);

Then(
  'tras el feedback de la última prepregunta, lo siguiente que presenta la sesión es la instrucción {texto}',
  (texto: string) => {
    const actual = mundo();
    assert.notEqual(actual.ayuda.itemRespondido, undefined, 'La persona no respondió ninguna prepregunta');
    assert.equal(elementoDe(sesionPendiente(actual), 0, 'instruccion').instruccion.texto, texto);
  },
);

Then('la sesión no repite ninguna prepregunta ni le pide que vuelva a intentarla', () => {
  const pendiente = sesionPendiente(mundo());
  assert.equal(posicionDe(pendiente, esPrevio('prepregunta')), -1, 'La sesión repite una prepregunta');
  const reintento = posicionDe(pendiente, (elemento) => elemento.tipo === 'item' && elemento.reintento === true);
  assert.equal(reintento, -1, 'La sesión pide volver a intentar una prepregunta');
});

Then('no presenta ninguna prepregunta antes del problema de exploración', () => {
  const sesion = sesionDelEscenario();
  const exploracion = posicionDe(sesion, esPrevio('exploracion'));
  const prepregunta = posicionDe(sesion, esPrevio('prepregunta'));
  assert.ok(exploracion >= 0 && prepregunta >= 0, 'La sesión no presenta exploración y prepreguntas');
  assert.ok(exploracion < prepregunta, 'Hay una prepregunta antes del problema de exploración');
});

Then('no ve si ha acertado ni el feedback de {item} hasta declarar su confianza', (item: string) => {
  const actual = mundo();
  assert.equal(actual.ayuda.itemRespondido, item, `La persona no respondió ${item}`);
  assert.deepEqual(actual.ayuda.recogida, { esperandoConfianza: true });
});

Then(
  'después de declararla ve si su respuesta es correcta, la respuesta correcta y el feedback de {item}',
  (item: string) => {
    const actual = mundo();
    assert.equal(actual.ayuda.itemRespondido, item, `La persona no respondió ${item}`);
    comprobarFeedbackVisto(actual);
  },
);
