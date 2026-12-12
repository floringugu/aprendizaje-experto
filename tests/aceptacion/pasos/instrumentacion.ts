import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { DataTable } from '@cucumber/cucumber';
import type { ContextoRespuesta } from '../../../src/aplicacion/comun/sesiones.ts';
import { responder, retirarPasos } from '../soporte/acciones.ts';
import { presente } from '../soporte/comprobar.ts';
import { respuestaPara } from '../soporte/contenido.ts';
import {
  comprobarSoloLaCabecera,
  exportar,
  exportarTexto,
  filasDelDominio,
  ultimaFila,
  ultimoCsv,
  ultimoCsvTexto,
} from '../soporte/csv.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import { aPantalla, dominioDe, modeloDePantalla } from '../soporte/pantalla-abierta.ts';
import { instanteUtc, soloFecha } from '../soporte/reloj.ts';

// Pasos de la instrumentación y la exportación CSV (INST). Los nueve ficheros llevan coma como
// separador, una fila de cabecera y fechas ISO 8601.

const MS_POR_SEGUNDO = 1000;
const HORA_DE_RESPONDER = '09:00:00';
const ITEM_DE_PRUEBA = 'I1';
const FICHEROS_EXPORTABLES = [
  'respuestas.csv',
  'cambios_ayuda.csv',
  'objetivos_dominados.csv',
  'cambios_fase.csv',
  'examenes_finales.csv',
  'autoexplicaciones.csv',
  'experimentos.csv',
  'pantallas_calibracion.csv',
  'tarjetas_abiertas.csv',
];

// --- Cabeceras (INST-1.1) --------------------------------------------------------------------------

When('la persona exporta {fichero}', (fichero: string) => {
  exportarTexto(mundo(), fichero);
});

When('exporta {fichero}', (fichero: string) => {
  exportarTexto(mundo(), fichero);
});

Then('su cabecera es {texto}', (columnas: string) => {
  assert.equal(ultimoCsv(mundo()).cabecera.join(','), columnas);
});

// --- Una respuesta con su acierto, su latencia y su confianza (INST-1.2) ---------------------------

/** Dónde se le presenta el ítem a la persona y con qué contexto lo responderá (INST-1.2, INST-1.7). */
const DONDE_SE_PRESENTA: readonly (readonly [string, ContextoRespuesta])[] = [
  ['en una sesión de práctica', 'practica'],
  ['en la prueba de un experimento', 'experimento_prueba'],
];

// Primero se le presenta el ítem; la latencia se mide desde ese instante hasta que responde.
for (const [donde, contexto] of DONDE_SE_PRESENTA) {
  Given(
    `que el {instante} se le presenta a la persona el ítem {item} de {objetivo} ${donde}`,
    (instante: Date, item: string, objetivo: string) => {
      const actual = mundo();
      actual.contenido().asegurarItem(item, objetivo);
      actual.preparar(() => {
        actual.reloj.fijar(instante);
        actual.instrumentacion.contexto = contexto;
        actual.presentado = aceptado(actual.aplicacion().presentarItem({ dominio: actual.dominio, item, contexto }));
      });
    },
  );
}

// Ya en el instante de la presentación, la persona estudia el ejemplo y se le presenta de nuevo el ítem.
Given(
  'que {objetivo} tiene {int} paso(s) retirado(s) y la sesión le mostró antes un ejemplo resuelto',
  (objetivo: string, pasos: number) => {
    const actual = mundo();
    // Los pasos se retiraron semanas antes de la presentación, así que van al principio de la cola: el
    // reloj solo avanza.
    actual.prepararAntes(() => {
      retirarPasos(actual, objetivo, pasos);
    });
    actual.preparar(() => {
      const item = presente(actual.presentado, 'el ítem presentado').id;
      const ejemplo = presente(
        actual.contenido().objetivos.find((o) => o.id === objetivo)?.ejemplos_resueltos[0],
        'un ejemplo',
      );
      const app = actual.aplicacion();
      const contexto = actual.instrumentacion.contexto;
      aceptado(app.estudiarEjemplo({ dominio: actual.dominio, objetivo, ejemplo: ejemplo.id }));
      actual.presentado = aceptado(app.presentarItem({ dominio: actual.dominio, item, contexto }));
    });
  },
);

// No usa `responder` porque este vuelve a presentar el ítem y la latencia saldría 0.
When(
  'la persona responde correctamente {decimal} segundos después y declara una confianza del {int} %',
  (segundos: number, confianza: number) => {
    const actual = mundo();
    const app = actual.listo();
    const item = presente(actual.presentado, 'el ítem presentado').id;
    actual.reloj.avanzarMs(Math.round(segundos * MS_POR_SEGUNDO));
    const peticion = { dominio: actual.dominio, item, contexto: actual.instrumentacion.contexto };
    const respuesta = respuestaPara(actual.contenido().item(item), true);
    aceptado(app.responderItem({ ...peticion, respuesta }));
    actual.feedback = aceptado(app.declararConfianza({ dominio: actual.dominio, item, confianza }));
  },
);

function comprobarLaFila(csv: string, fila: string, fichero: string): void {
  const lineas = csv.split('\n');
  assert.ok(lineas.includes(fila), `${fichero} no tiene la fila «${fila}»:\n${lineas.join('\n')}`);
}

Then('respuestas.csv tiene la fila {texto}', (fila: string) => {
  comprobarLaFila(exportarTexto(mundo(), 'respuestas.csv'), fila, 'respuestas.csv');
});

// --- Lo que tiene el último CSV exportado (INST-1.5 a INST-1.15) -----------------------------------

Then('tiene la fila {texto}', (fila: string) => {
  comprobarLaFila(ultimoCsvTexto(mundo()), fila, 'El fichero');
});

// Compara las columnas de la tabla con las filas del CSV, todas y en el orden dado.
Then('tiene estas filas:', (tabla: DataTable) => {
  const columnas = tabla.raw()[0] ?? [];
  const filas = ultimoCsv(mundo()).filas.map((fila) =>
    Object.fromEntries(columnas.map((columna) => [columna, fila[columna] ?? ''])),
  );
  assert.deepEqual(filas, tabla.hashes());
});

Then('tiene una fila de {item} con el contexto {texto}', (item: string, contexto: string) => {
  const suyas = ultimoCsv(mundo()).filas.filter((fila) => fila['item'] === item);
  assert.deepEqual(
    suyas.map((fila) => fila['contexto']),
    [contexto],
    `respuestas.csv no tiene una sola fila de ${item} con el contexto «${contexto}»`,
  );
});

// «I1» es un ítem y «O2», un objetivo: la fila es suya si lo nombra la columna `item` o la `objetivo`.
Then('no tiene ninguna fila de {item}', (id: string) => {
  const suyas = ultimoCsv(mundo()).filas.filter((fila) => fila['item'] === id || fila['objetivo'] === id);
  assert.deepEqual(suyas, [], `El fichero tiene filas de ${id}`);
});

// --- La exportación es completa y ordenada (INST-2) ------------------------------------------------

Given('que la persona no ha hecho ningún examen final', () => {
  // Es el estado de partida: todavía no se ha entregado ninguno.
});

Then('el fichero tiene solo la fila de cabecera', () => {
  comprobarSoloLaCabecera(ultimoCsv(mundo()));
});

function responderEnElDominio(dominio: string, fecha: string): void {
  const actual = mundo();
  actual.contenido(dominio).asegurarItem(ITEM_DE_PRUEBA);
  actual.preparar(() => {
    actual.reloj.fijar(instanteUtc(fecha, HORA_DE_RESPONDER));
    responder(actual, { item: ITEM_DE_PRUEBA, correcta: true, dominio });
  });
}

Given('que la persona respondió un ítem del dominio {texto} el {fecha}', responderEnElDominio);

Given('respondió un ítem del dominio {texto} el {fecha}', responderEnElDominio);

function comprobarFilaDeDatos(posicion: number, fecha: string, dominio: string): void {
  const fila = presente(
    exportar(mundo(), 'respuestas.csv').filas[posicion],
    `la fila de datos ${String(posicion + 1)}`,
  );
  assert.ok(fila['fecha']?.startsWith(fecha), `La fila ${String(posicion + 1)} es del ${fila['fecha'] ?? ''}`);
  assert.equal(fila['dominio'], dominio);
}

Then('la primera fila de datos es la del {fecha}, del dominio {texto}', (fecha: string, dominio: string) => {
  comprobarFilaDeDatos(0, fecha, dominio);
});

Then('la segunda es la del {fecha}, del dominio {texto}', (fecha: string, dominio: string) => {
  comprobarFilaDeDatos(1, fecha, dominio);
});

// La exportación es de la app del móvil (INST-2.3), que tiene el mismo núcleo que el servidor del PC: los CSV de los demás
// escenarios de INST salen del mismo caso de uso, así que la lista de descargas se pide por él también.
When('la persona abre la exportación de la app del móvil', () => {
  mundo().instrumentacion.exportaciones = aceptado(mundo().listo().listarExportaciones());
});

// «a.csv, b.csv y c.csv» → los tres nombres. Solo ficheros .csv: «puede descargar «ficticio» para leer» es de MATE-9.
Then(/^puede descargar ([a-z_]+\.csv.*)$/, (lista: string) => {
  assert.deepEqual(
    presente(mundo().instrumentacion.exportaciones, 'la lista de exportaciones').toSorted(),
    FICHEROS_EXPORTABLES.toSorted(),
  );
  assert.deepEqual(lista.split(/, | y /).toSorted(), FICHEROS_EXPORTABLES.toSorted());
});

// La web del PC no exporta nada (INST-2.4): sus pantallas son Hoy, Progreso y Ajustes (PANT-1).
const PANTALLAS_DE_LA_WEB = ['Hoy', 'Progreso', 'Ajustes'];

When('la persona abre en el propio PC las pantallas de la web', () => {
  const actual = mundo();
  actual.contenido().asegurarItem(ITEM_DE_PRUEBA);
  const aplicacion = actual.listo();
  const instrumentacion = actual.instrumentacion;
  instrumentacion.descargasDeLaWeb = aceptado(aplicacion.ofrecerDescargasEnLaWeb());
  instrumentacion.pantallasDeLaWeb = PANTALLAS_DE_LA_WEB.map((nombre) => {
    const pantalla = aPantalla(nombre);
    return modeloDePantalla(actual, { nombre: pantalla, dominio: dominioDe(actual, pantalla) });
  });
});

Then('no ve ninguna exportación ni ningún enlace para descargar un CSV', () => {
  const instrumentacion = mundo().instrumentacion;
  assert.deepEqual(presente(instrumentacion.descargasDeLaWeb, 'lo que ofrece la web'), []);
  const pantallas = presente(instrumentacion.pantallasDeLaWeb, 'las pantallas de la web');
  pantallas.forEach((modelo) => {
    assert.ok(!JSON.stringify(modelo).includes('.csv'), `La pantalla «${modelo.pantalla}» enseña un CSV`);
  });
});

// --- Los cambios de estado quedan registrados (AYUD, MAST) -----------------------------------------

Then('el cambio queda registrado en {fichero}', (fichero: string) => {
  const actual = mundo();
  const fila = ultimaFila(actual, fichero);
  assert.ok(fila['fecha']?.startsWith(soloFecha(actual.reloj.ahora())), `El último cambio de ${fichero} no es de hoy`);
});

Then('no se registra ningún cambio en {fichero}', (fichero: string) => {
  const actual = mundo();
  const hoy = soloFecha(actual.reloj.ahora());
  assert.deepEqual(
    filasDelDominio(actual, fichero).filter((fila) => fila['fecha']?.startsWith(hoy)),
    [],
  );
});

Then('la fase pasa de {texto} a {texto}', (anterior: string, nueva: string) => {
  const fila = ultimaFila(mundo(), 'cambios_fase.csv');
  assert.deepEqual([fila['fase_anterior'], fila['fase_nueva']], [anterior, nueva]);
});
