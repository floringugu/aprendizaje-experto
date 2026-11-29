import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { EstadoDeTarjeta } from '../../../src/aplicacion/bucle.ts';
import { calibracionDelBucle, comoPalabra, siluetaConDibujo } from '../soporte/calibracion.ts';
import { presente } from '../soporte/comprobar.ts';
import { respuestaPara } from '../soporte/contenido.ts';
import { filasDelDominio } from '../soporte/csv.ts';
import { hayResultado, plan } from '../soporte/experimento.ts';
import { textosPermitidosDelResultado } from '../soporte/experimento-resultado.ts';
import { mundo } from '../soporte/mundo.ts';
import {
  anotarAntesDeAbrir,
  filasAntesDeAbrir,
  fotoAntesDeAbrir,
  fotoDelProgreso,
  pantallasVistas,
  siguienteBucle,
  tarjetasDelBucle,
  textosPermitidos,
  verLaPantalla,
} from '../soporte/pantalla-de-calibracion.ts';
import {
  acertar,
  confianzaPrevia,
  conDatosParaLaSilueta,
  conSiluetasYTarjetas,
  conTarjeta,
  ETIQUETAS,
  hacerLaPrueba,
  incluirItems,
  intentosPrevios,
  itemsDelPlan,
  reservadoDeLaPrueba,
} from '../soporte/tarjetas.ts';
import { enPuntos } from '../soporte/tipos-de-tarjetas.ts';
import type { AciertosDeTotal, CuentaDeEtiqueta, ItemConConfianza } from '../soporte/tipos-de-tarjetas.ts';
import type { GrupoDeItems } from '../../../src/aplicacion/bucle.ts';

// Pasos de las tarjetas de la prueba de retención (CALI-5) y de la pantalla única de cada bucle (CALI-6).

/** Las etiquetas de las tarjetas, por el texto que las nombra en un escenario. */
const ESTADOS = new Map<string, EstadoDeTarjeta>([
  [ETIQUETAS.sigue_en_pie, 'sigue_en_pie'],
  [ETIQUETAS.fallada_en_la_prueba, 'fallada_en_la_prueba'],
]);

function estadoDe(etiqueta: string): EstadoDeTarjeta {
  return presente(ESTADOS.get(etiqueta), `la etiqueta de tarjeta «${etiqueta}»`);
}

function conTarjetas(): readonly string[] {
  return tarjetasDelBucle(mundo()).map((tarjeta) => tarjeta.item);
}

// --- La prueba de retención y lo que la persona hizo antes ---------------------------------------------

Given(
  'que la persona hizo desde el último bucle la prueba de retención de {objetivo} de la semana {int}',
  (objetivo: string, semana: number) => {
    hacerLaPrueba(mundo(), { objetivos: [objetivo], semana });
  },
);

Given(
  'que la persona hizo desde el último bucle la prueba de retención de la semana {int} de {objetivo} y la de {objetivo}',
  (semana: number, primero: string, segundo: string) => {
    hacerLaPrueba(mundo(), { objetivos: [primero, segundo], semana });
  },
);

Given(
  'que esa prueba incluye {int} ítems con una confianza de al menos el {fraccion} en su último intento anterior',
  (seguros: number, fraccion: number) => {
    incluirItems(mundo(), { seguros, otros: 0, desde: enPuntos(fraccion) });
  },
);

Given(
  'que las dos pruebas incluyen {int} ítems con una confianza de al menos el {fraccion} en su último intento anterior',
  (seguros: number, fraccion: number) => {
    incluirItems(mundo(), { seguros, otros: 0, desde: enPuntos(fraccion) });
  },
);

Given(
  'que esa prueba incluye {int} ítems con una confianza de al menos el {fraccion} en su último intento anterior y {int} con menos',
  (seguros: number, fraccion: number, otros: number) => {
    incluirItems(mundo(), { seguros, otros, desde: enPuntos(fraccion) });
  },
);

Given(
  'que la persona acertó {aciertos_de_total} y {aciertos_de_total}',
  (seguros: AciertosDeTotal, otros: AciertosDeTotal) => {
    acertar(mundo(), seguros);
    acertar(mundo(), otros);
  },
);

Given(
  'que el ítem {item} tenía una confianza del {fraccion} en su último intento antes de esa prueba',
  (item: string, fraccion: number) => {
    intentosPrevios(mundo(), { item, previos: [{ contexto: 'practica', confianza: enPuntos(fraccion) }] });
  },
);

Given(
  'que {item_con_confianza} y {item}, del {fraccion} en su último intento antes de esa prueba',
  (primero: ItemConConfianza, item: string, fraccion: number) => {
    const actual = mundo();
    intentosPrevios(actual, { item: primero.item, previos: [{ contexto: 'practica', confianza: primero.confianza }] });
    intentosPrevios(actual, { item, previos: [{ contexto: 'practica', confianza: enPuntos(fraccion) }] });
  },
);

Given(
  'que declaró en {item} una confianza del {fraccion} y después, en un repaso, del {fraccion}',
  (item: string, primera: number, segunda: number) => {
    intentosPrevios(mundo(), {
      item,
      previos: [
        { contexto: 'practica', confianza: enPuntos(primera) },
        { contexto: 'repaso', confianza: enPuntos(segunda) },
      ],
    });
  },
);

Given(
  'que declaró en {item} una confianza del {fraccion} en una sesión de práctica',
  (item: string, fraccion: number) => {
    intentosPrevios(mundo(), { item, previos: [{ contexto: 'practica', confianza: enPuntos(fraccion) }] });
  },
);

Given(
  'que declaró en {item} una confianza del {fraccion} solo en el intento de exploración',
  (item: string, fraccion: number) => {
    intentosPrevios(mundo(), { item, previos: [{ contexto: 'exploracion', confianza: enPuntos(fraccion) }] });
  },
);

Given(
  'que declaró en {item} una confianza del {fraccion} solo en una prepregunta',
  (item: string, fraccion: number) => {
    intentosPrevios(mundo(), { item, previos: [{ contexto: 'prepregunta', confianza: enPuntos(fraccion) }] });
  },
);

Given(
  'que {item} es un reservado de esa prueba respondido con una confianza del {fraccion}',
  (item: string, fraccion: number) => {
    reservadoDeLaPrueba(mundo(), { item, confianza: enPuntos(fraccion) });
  },
);

Given('que {objetivo} tiene datos suficientes para su silueta', (objetivo: string) => {
  conDatosParaLaSilueta(mundo(), objetivo);
});

Given(
  'que el ítem {item} de {objetivo} tiene una tarjeta {texto}',
  (item: string, objetivo: string, etiqueta: string) => {
    conTarjeta(mundo(), { item, objetivo, estado: estadoDe(etiqueta) });
  },
);

Given('que la persona tiene siluetas y tarjetas por enseñar', () => {
  conSiluetasYTarjetas(mundo());
});

// --- El bucle y lo que la persona hace con la pantalla ---------------------------------------------------

When('la persona abre la tarjeta de {item}', (item: string) => {
  const actual = mundo();
  actual.listo();
  // Con un resultado de experimento que enseñar (CALI-11.9), la tarjeta es la de ese resultado y no la del bucle.
  if (actual.bucle.resultado === undefined && !hayResultado(actual)) {
    verLaPantalla(actual, false);
  }
  anotarAntesDeAbrir(actual);
  actual.ultimoResultado = actual.aplicacion().abrirTarjeta({ dominio: actual.dominio, item });
});

When('ve las dos pantallas de calibración, una en cada bucle', () => {
  const actual = mundo();
  verLaPantalla(actual, false);
  verLaPantalla(actual, true);
});

// --- Las tarjetas -----------------------------------------------------------------------------------------

Then('el paso de calibración muestra {texto}', (recuento: string) => {
  assert.equal(calibracionDelBucle(mundo()).recuento, recuento);
});

Then(
  '{int} tarjetas, una por cada ítem dado por seguro: {cuenta_de_etiqueta} y {cuenta_de_etiqueta}',
  (total: number, primeras: CuentaDeEtiqueta, segundas: CuentaDeEtiqueta) => {
    const tarjetas = tarjetasDelBucle(mundo());
    assert.deepEqual([...conTarjetas()].sort(), [...itemsDelPlan(mundo(), true)].sort());
    assert.equal(tarjetas.length, total);
    const con = (etiqueta: string): number =>
      tarjetas.filter((tarjeta) => tarjeta.estado === estadoDe(etiqueta)).length;
    assert.deepEqual([con(primeras.etiqueta), con(segundas.etiqueta)], [primeras.cantidad, segundas.cantidad]);
  },
);

Then('ninguna tarjeta de los {int} ítems con menos confianza', (total: number) => {
  const otros = itemsDelPlan(mundo(), false);
  assert.equal(otros.length, total);
  assert.deepEqual(
    conTarjetas().filter((item) => otros.includes(item)),
    [],
  );
});

Then('{item} tiene tarjeta', (item: string) => {
  assert.ok(conTarjetas().includes(item), `${item} no tiene tarjeta`);
});

Then('{item} no tiene tarjeta', (item: string) => {
  assert.ok(!conTarjetas().includes(item), `${item} tiene tarjeta`);
});

Then('solo {item} tiene tarjeta', (item: string) => {
  assert.deepEqual(conTarjetas(), [item]);
});

Then('el paso de calibración no muestra ninguna tarjeta', () => {
  assert.deepEqual(conTarjetas(), []);
});

Then('el paso de calibración muestra {int} tarjetas', (total: number) => {
  assert.equal(conTarjetas().length, total);
});

Then('el paso de calibración muestra las {int} tarjetas de {objetivo}', (total: number, objetivo: string) => {
  const tarjetas = tarjetasDelBucle(mundo());
  assert.deepEqual(
    { total: tarjetas.length, deOtros: tarjetas.filter((tarjeta) => tarjeta.objetivo !== objetivo).length },
    { total, deOtros: 0 },
  );
});

Then('en el siguiente bucle muestra las {int} tarjetas de {objetivo}', (total: number, objetivo: string) => {
  const actual = mundo();
  siguienteBucle(actual);
  const tarjetas = tarjetasDelBucle(actual);
  assert.deepEqual(
    { total: tarjetas.length, deOtros: tarjetas.filter((tarjeta) => tarjeta.objetivo !== objetivo).length },
    { total, deOtros: 0 },
  );
});

Then('en el bucle que sigue a ese no muestra ninguna tarjeta', () => {
  const actual = mundo();
  siguienteBucle(actual);
  assert.deepEqual(conTarjetas(), []);
});

// --- Las siluetas, cuando hay tarjetas por enseñar ------------------------------------------------------

Then('no muestra ninguna silueta', () => {
  assert.deepEqual(calibracionDelBucle(mundo()).siluetas, []);
});

Then('muestra la silueta de {grupo_de_items} de {objetivo}', (grupo: GrupoDeItems, objetivo: string) => {
  siluetaConDibujo(mundo(), grupo, objetivo);
});

Then(
  'el bucle siguiente muestra la silueta de {grupo_de_items} de {objetivo}',
  (grupo: GrupoDeItems, objetivo: string) => {
    const actual = mundo();
    siguienteBucle(actual);
    siluetaConDibujo(actual, grupo, objetivo);
  },
);

// --- Abrir una tarjeta (CALI-5.6) --------------------------------------------------------------------------

Then('ve el enunciado de {item}, su respuesta correcta y la confianza que declaró', (item: string) => {
  const actual = mundo();
  const abierta = presente(actual.ultimoResultado, 'el resultado de abrir la tarjeta');
  assert.ok(abierta.ok, 'La aplicación no deja abrir la tarjeta');
  const contenido = actual.contenido().item(item);
  assert.deepEqual(abierta.valor, {
    item,
    enunciado: contenido.enunciado,
    respuestaCorrecta: respuestaPara(contenido, true),
    confianza: confianzaPrevia(actual, item),
  });
});

Then('{fichero} no gana ninguna fila', (fichero: string) => {
  const actual = mundo();
  assert.equal(filasDelDominio(actual, fichero).length, filasAntesDeAbrir(actual));
});

Then('los objetivos dominados, la fase y las fechas de repaso no cambian', () => {
  const actual = mundo();
  assert.equal(fotoDelProgreso(actual), fotoAntesDeAbrir(actual));
});

// --- Los textos de las pantallas (CALI-6) --------------------------------------------------------------------

Then(
  'la silueta de {grupo_de_items} de {objetivo} dice {texto}',
  (grupo: GrupoDeItems, objetivo: string, frase: string) => {
    assert.equal(siluetaConDibujo(mundo(), grupo, objetivo).frase, frase);
  },
);

Then('la pantalla no muestra ningún otro texto sobre cómo estudiar', () => {
  // La pantalla es la del resultado del experimento (CALI-11.3) o la del bucle (CALI-6).
  const resultado = plan(mundo()).resultado;
  const textos = resultado === undefined ? calibracionDelBucle(mundo()).textos : resultado.textos;
  const permitidos =
    resultado === undefined ? textosPermitidos(calibracionDelBucle(mundo())) : textosPermitidosDelResultado(resultado);
  assert.deepEqual(
    textos.filter((texto) => !permitidos.has(texto)),
    [],
  );
});

Then('ningún texto de las pantallas contiene {textos} ni {texto}', (palabras: string[], ultima: string) => {
  const vetadas = [...palabras, ultima].map(comoPalabra);
  const textos = pantallasVistas(mundo()).flatMap((pantalla) => pantalla.textos);
  assert.notEqual(textos.length, 0, 'Las pantallas no enseñan ningún texto');
  assert.deepEqual(
    textos.filter((texto) => vetadas.some((palabra) => palabra.test(texto))),
    [],
  );
});

Then(
  'las tarjetas se llaman {texto} y los textos de las siluetas empiezan por el objetivo y el grupo de ítems',
  (nombre: string) => {
    const [conTarjetasVistas, conSiluetasVistas] = pantallasVistas(mundo());
    assert.ok(
      presente(conTarjetasVistas, 'la pantalla de las tarjetas').tarjetas.length > 0,
      `La primera pantalla no enseña ${nombre}`,
    );
    const siluetas = presente(conSiluetasVistas, 'la pantalla de las siluetas').siluetas;
    assert.notEqual(siluetas.length, 0, 'La segunda pantalla no enseña siluetas');
    for (const silueta of siluetas) {
      assert.match(silueta.titulo, new RegExp(`^${silueta.objetivo}, (?:ítems practicados|casos nuevos)`));
    }
  },
);
