import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Mitad } from '../../../src/aplicacion/experimento.ts';
import type { ItemPresentado } from '../../../src/aplicacion/sesiones.ts';
import { respuestaPara } from '../soporte/contenido.ts';
import { presente } from '../soporte/comprobar.ts';
import { filasDelDominio } from '../soporte/csv.ts';
import { OBJETIVO, avanzarHasta, pedirEtapa, plan, recuperar } from '../soporte/experimento.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { anotarAntesDeAbrir } from '../soporte/pantalla-de-calibracion.ts';

// Pasos de CALI-9.1 a CALI-9.5 (cómo se estudian las dos mitades) y de CALI-13.4; el resto de CALI-9 y de CALI-13
// está en `experimento-estudio-fuera.ts`. El alta del experimento es la del soporte: los «Dado» anotan en el plan
// dónde está cada ítem y el «Cuando» lo ejecuta.

const MS_POR_SEGUNDO = 1000;
const CLAVES_DEL_ITEM_PRESENTADO = ['id', 'enunciado', 'opciones', 'objetivo', 'categoria', 'acciones'];
const MITADES: Readonly<Record<string, Mitad>> = { releída: 'releida', recuperada: 'recuperada' };

/** El ítem queda en esa mitad de un experimento en curso: el soporte lo empieza con la semilla que lo deja ahí. */
function colocar(item: string, mitad: Mitad): void {
  plan(mundo()).lugares.set(item, mitad);
  pedirEtapa(mundo(), 'empezado');
}

/** La persona ve un ítem de la mitad releída: con su respuesta y sin nada que responder (CALI-13.1). */
function verReleido(actual: Mundo, item: string): void {
  const visto = aceptado(actual.aplicacion().verItemReleido({ dominio: actual.dominio, item }));
  plan(actual).releido = visto;
  const opciones = visto.opciones === undefined ? {} : { opciones: visto.opciones };
  const presentado: ItemPresentado = { id: visto.id, enunciado: visto.enunciado, ...opciones, acciones: [] };
  actual.presentado = presentado;
  actual.feedback = undefined;
}

/** La mitad en la que el experimento en curso ha puesto el ítem. */
function mitadDe(actual: Mundo, item: string): Mitad {
  avanzarHasta(actual, 'empezado');
  return presente(
    plan(actual).items.find((candidato) => candidato.item === item),
    `${item} entre los ítems del experimento`,
  ).mitad;
}

function presentarEnElEstudio(item: string): void {
  const actual = mundo();
  if (mitadDe(actual, item) === 'releida') {
    verReleido(actual, item);
    return;
  }
  actual.presentado = aceptado(
    actual.aplicacion().presentarItem({ dominio: actual.dominio, item, contexto: 'experimento_estudio' }),
  );
  actual.feedback = undefined;
}

/** Las presentaciones que devuelve la aplicación para estudiar el experimento. */
function estudio(): ReturnType<typeof plan>['estudio'] & object {
  const actual = mundo();
  avanzarHasta(actual, 'empezado');
  const devuelto = aceptado(actual.aplicacion().consultarEstudio({ dominio: actual.dominio }));
  plan(actual).estudio = devuelto;
  return devuelto;
}

function presentacionesDeLaPasada(): ReturnType<typeof estudio>['presentaciones'] {
  const primera = estudio().presentaciones.filter((presentacion) => presentacion.pasada === 1);
  assert.notEqual(primera.length, 0, 'La primera pasada no presenta nada');
  return primera;
}

// --- El experimento en curso -----------------------------------------------------------------------------

Given('que hay un experimento en curso en O2 con sus 20 ítems repartidos', () => {
  pedirEtapa(mundo(), 'empezado');
});

// --- CALI-9.1 y CALI-9.2: las mismas pasadas, en una sola sesión, alternando -------------------------------

When('la persona estudia el experimento', () => {
  estudio();
});

Then('cada ítem de las dos mitades se presenta {int} veces', (veces: number) => {
  const actual = mundo();
  const presentaciones = presente(plan(actual).estudio, 'el estudio del experimento').presentaciones;
  const items = plan(actual).items;
  assert.notEqual(items.length, 0, 'El experimento no tiene ítems');
  items.forEach(({ item, mitad }) => {
    const suyas = presentaciones.filter((presentacion) => presentacion.item === item);
    assert.equal(suyas.length, veces, `${item} se presenta ${String(suyas.length)} veces`);
    assert.ok(
      suyas.every((presentacion) => presentacion.mitad === mitad),
      `${item} se presenta en las dos mitades`,
    );
  });
  assert.equal(presentaciones.length, items.length * veces, 'Se presenta algún ítem que no es del experimento');
});

Then('las {int} presentaciones son de una sola sesión', (total: number) => {
  const { presentaciones, sesion } = presente(plan(mundo()).estudio, 'el estudio del experimento');
  assert.equal(presentaciones.length, total);
  assert.notEqual(sesion, '', 'El estudio no dice a qué sesión pertenece');
});

When('la persona estudia una pasada del experimento', () => {
  presentacionesDeLaPasada();
});

Then(
  'la pasada presenta {int} ítems alternando uno de la mitad recuperada y, a continuación, uno de la releída',
  (total: number) => {
    const pasada = presentacionesDeLaPasada();
    assert.equal(pasada.length, total);
    pasada.forEach(({ item, mitad }, posicion) => {
      const esperada: Mitad = posicion % 2 === 0 ? 'recuperada' : 'releida';
      assert.equal(mitad, esperada, `La presentación ${String(posicion + 1)} (${item}) no es de la mitad ${esperada}`);
    });
  },
);

Then('presenta {int} ítems de cada mitad', (cuantos: number) => {
  const pasada = presentacionesDeLaPasada();
  (['releida', 'recuperada'] as const).forEach((mitad) => {
    assert.equal(pasada.filter((presentacion) => presentacion.mitad === mitad).length, cuantos, `Ítems de ${mitad}`);
  });
});

Then('dentro de cada mitad los ítems van en el orden de la práctica normal', () => {
  const ordenNormal = mundo()
    .contenido()
    .itemsDe(OBJETIVO)
    .map((item) => item.id);
  const pasada = presentacionesDeLaPasada();
  (['releida', 'recuperada'] as const).forEach((mitad) => {
    const presentados = pasada.filter((presentacion) => presentacion.mitad === mitad).map(({ item }) => item);
    assert.deepEqual(
      presentados,
      ordenNormal.filter((id) => presentados.includes(id)),
      `Los ítems de la mitad ${mitad} no siguen el orden del contenido`,
    );
  });
});

// --- CALI-9.3 y CALI-13.4: la mitad recuperada se estudia como cualquier práctica --------------------------

Given('que {item} está en la mitad {word}', (item: string, palabra: string) => {
  colocar(item, presente(MITADES[palabra], `la mitad «${palabra}»`));
});

Given('que {item} está en la mitad recuperada de un experimento en curso', (item: string) => {
  colocar(item, 'recuperada');
});

When('se le presenta {item} a la persona en el estudio', presentarEnElEstudio);

When('se le presenta {item} a la persona en el estudio del experimento', presentarEnElEstudio);

/** El ítem presentado no lleva ninguna respuesta aceptada, ni la correcta ni el feedback (RECU-1.2). */
function comprobarSinRespuestas(): void {
  const actual = mundo();
  const visto = presente(actual.presentado, 'el ítem presentado');
  assert.deepEqual(
    Object.keys(visto).filter((clave) => !CLAVES_DEL_ITEM_PRESENTADO.includes(clave)),
    [],
    'El ítem presentado trae datos de más',
  );
  const item = actual.contenido().item(visto.id);
  const texto = JSON.stringify(visto);
  assert.ok(!texto.includes(item.feedback), 'Se ve el feedback');
  if ('aceptadas' in item.respuesta) {
    item.respuesta.aceptadas.forEach((aceptada) => {
      assert.ok(!texto.includes(aceptada), `Se ve la respuesta aceptada «${aceptada}»`);
    });
  }
  assert.equal(actual.feedback, undefined, 'La persona no ha respondido y ya hay feedback');
}

Then(
  'no ve ninguna de las respuestas aceptadas hasta haber respondido y declarado su confianza',
  comprobarSinRespuestas,
);

Then('no ve ninguna de las respuestas aceptadas hasta haber respondido', comprobarSinRespuestas);

Then(
  'después ve que su respuesta es correcta o incorrecta, la respuesta correcta y la explicación del contenido',
  () => {
    const actual = mundo();
    const { id } = presente(actual.presentado, 'el ítem presentado');
    const app = actual.aplicacion();
    const comun = { dominio: actual.dominio, item: id, contexto: 'experimento_estudio' as const };
    const item = actual.contenido().item(id);
    // Se responde mal: así se comprueba que dice que es incorrecta y, además, cuál es la correcta.
    aceptado(app.responderItem({ ...comun, respuesta: respuestaPara(item, false) }));
    const feedback = aceptado(
      app.declararConfianza({ dominio: actual.dominio, item: id, confianza: actual.confianza }),
    );
    actual.feedback = feedback;
    assert.equal(feedback.correcta, false, 'La respuesta equivocada sale como correcta');
    assert.equal(feedback.respuestaCorrecta, respuestaPara(item, true));
    assert.equal(feedback.explicacion, item.feedback);
  },
);

// --- CALI-9.4: ver un ítem releído no es un intento ---------------------------------------------------------

When('la persona ve {item} en el estudio', (item: string) => {
  const actual = mundo();
  mitadDe(actual, item);
  anotarAntesDeAbrir(actual);
  verReleido(actual, item);
});

Then('{item} sigue sin ningún intento ni ninguna confianza declarada', (item: string) => {
  const actual = mundo();
  assert.ok(!actual.intentos.has(item), `${item} tiene un intento`);
  // Cada intento, con su confianza, es una fila de respuestas.csv.
  assert.deepEqual(
    filasDelDominio(actual, 'respuestas.csv').filter((fila) => fila['item'] === item),
    [],
    `${item} tiene filas en respuestas.csv`,
  );
});

// --- CALI-9.5: el ítem releído no se pasa antes de lo que tardó el recuperado anterior --------------------

Given(
  'que la persona tardó {int} s en responder un ítem de la mitad recuperada, declarar su confianza y ver el feedback',
  (segundos: number) => {
    plan(mundo()).tardo = segundos;
    pedirEtapa(mundo(), 'empezado');
  },
);

When('se le presenta a continuación un ítem de la mitad releída y han pasado {int} s', (segundos: number) => {
  const actual = mundo();
  const presentaciones = estudio().presentaciones;
  const recuperado = presente(presentaciones[0], 'la primera presentación');
  const releido = presente(presentaciones[1], 'la segunda presentación');
  assert.equal(recuperado.mitad, 'recuperada');
  assert.equal(releido.mitad, 'releida');
  recuperar(actual, { item: recuperado.item, ms: plan(actual).tardo * MS_POR_SEGUNDO });
  verReleido(actual, releido.item);
  actual.reloj.avanzarMs(segundos * MS_POR_SEGUNDO);
});

Then('la persona puede pasar al ítem siguiente', () => {
  const actual = mundo();
  assert.ok(actual.aplicacion().pasarAlSiguiente({ dominio: actual.dominio }).ok, 'La persona no puede pasar');
});

Then('la persona no puede pasar al ítem siguiente', () => {
  const actual = mundo();
  assert.equal(actual.aplicacion().pasarAlSiguiente({ dominio: actual.dominio }).ok, false, 'La persona puede pasar');
});
