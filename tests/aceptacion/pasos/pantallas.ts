import assert from 'node:assert/strict';
import { Before, Given, Then, When } from '@cucumber/cucumber';
import type { Preferencias, Tema } from '../../../src/aplicacion/pant/preferencias.ts';
import { aFase, progresoCompleto, progresoDe, responder, siguienteRepaso } from '../soporte/acciones.ts';
import { presente, rechazadoCon } from '../soporte/comprobar.ts';
import { respuestaPara } from '../soporte/contenido.ts';
import { filasDelDominio, leerCsv } from '../soporte/csv.ts';
import type { FilaCsv } from '../soporte/csv.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import { CAUSA_PRACTICA_EN_LA_APP, abrirPantalla, progresoDelPc } from '../soporte/pantalla-abierta.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { MS_POR_DIA, instanteUtc, soloFecha } from '../soporte/reloj.ts';

// Pasos de «Servidor y pantallas» (PANT): la web solo se abre en el propio PC y no deja practicar, la copia del progreso que
// sube el móvil, que sobrevive a un reinicio del servidor, y las preferencias. Todo pasa por los casos de uso de
// `Aplicacion` (docs/areas/PANT.md, «Cómo se prueban las pantallas»). Lo que el móvil practica lo preparan los pasos con los
// casos de siempre, en la persona 0, y su copia es el `progreso.json` que deja: la app del móvil todavía no existe
// aquí, salvo `abrirAplicacionDelMovil` para PANT-2.2 y PANT-2.3.

// La persona 0 de estos escenarios guarda su progreso en los ficheros de prueba; un reinicio es abrirla otra vez.
Before({ tags: '@PANT' }, function (this: Mundo) {
  this.pantallas.persistente = true;
});

const TEMAS: Readonly<Record<string, Tema>> = { automático: 'automatico', claro: 'claro', oscuro: 'oscuro' };

const HORA_DEL_REPASO = '09:00:00';

function aTema(nombre: string): Tema {
  return presente(TEMAS[nombre], `ningún tema llamado «${nombre}»`);
}

function abrirLaPantalla(nombre: string): void {
  abrirPantalla(mundo(), { nombre });
}

/**
 * Lo que el móvil dejó practicado: la copia es el `progreso.json` entero y llega a un servidor que arranca sin progreso, así
 * que lo que vea después solo puede venir de la copia.
 */
function subirLaCopia(actual: Mundo): void {
  const copia = presente(progresoDelPc(actual), 'el progreso que practicó el móvil');
  actual.externos.ficheros.olvidar('progreso.json');
  actual.reiniciarServidor();
  aceptado(actual.aplicacion().subirCopiaDelProgreso({ copia }));
}

function practicadoPorElMovil(actual: Mundo, cantidad: number, objetivo: string): void {
  actual.contenido().asegurarItemsPorObjetivo(cantidad);
  actual
    .contenido()
    .itemsDe(objetivo)
    .slice(0, cantidad)
    .forEach((item) => {
      responder(actual, { item: item.id, correcta: true });
    });
}

// --- PANT-1.4 y PANT-1.5: abrir las pantallas no cambia el progreso y el servidor no guarda lo que llega a la web ---
Given(
  'que el móvil subió una copia del progreso con {int} intentos de {objetivo}',
  (cantidad: number, objetivo: string) => {
    const actual = mundo();
    actual.preparar(() => {
      practicadoPorElMovil(actual, cantidad, objetivo);
      subirLaCopia(actual);
    });
  },
);

Given(
  'que el móvil subió una copia del progreso con {int} intentos de {objetivo}, y {objetivo} dominado',
  (cantidad: number, objetivo: string, dominado: string) => {
    const actual = mundo();
    actual.preparar(() => {
      practicadoPorElMovil(actual, cantidad, objetivo);
      dominarSinRepetir(actual, dominado);
      subirLaCopia(actual);
    });
  },
);

When(
  'la persona abre en el propio PC las pantallas {texto} y {texto} del dominio {texto}',
  (primera: string, segunda: string, dominio: string) => {
    const actual = mundo();
    actual.listo();
    [primera, segunda].forEach((nombre) => {
      abrirPantalla(actual, { nombre, dominio });
    });
  },
);

When(
  'llega al servidor la respuesta de {item} de {objetivo} con su confianza, sin que venga de una sincronización del móvil',
  (item: string, objetivo: string) => {
    const actual = mundo();
    const app = actual.listo();
    const delItem = actual.contenido().item(itemDelObjetivo(actual, item, objetivo));
    actual.ultimoResultado = app.recibirRespuestaEnLaWeb({
      dominio: actual.dominio,
      item,
      respuesta: respuestaPara(delItem, true),
      confianza: actual.confianza,
    });
  },
);

Then('el servidor no la guarda', () => {
  rechazadoCon(mundo().ultimoResultado, CAUSA_PRACTICA_EN_LA_APP);
});

Then('la copia del progreso sigue teniendo {int} intentos de {objetivo}', (cantidad: number, objetivo: string) => {
  intentosDe(objetivo, cantidad);
});

Then(
  'la copia del progreso sigue teniendo {int} intentos de {objetivo} y {objetivo} sigue dominado',
  (cantidad: number, objetivo: string, dominado: string) => {
    intentosDe(objetivo, cantidad);
    assert.equal(progresoDe(mundo(), dominado).estado, 'dominado', `${dominado} ya no está dominado`);
  },
);

// --- PANT-2.1 a 2.3: la copia del progreso sobrevive a un reinicio del servidor ----------------------------

Given(
  'que la persona respondió {int} ítems de {objetivo} y declaró su confianza en cada uno',
  (cantidad: number, objetivo: string) => {
    const actual = mundo();
    actual.preparar(() => {
      practicadoPorElMovil(actual, cantidad, objetivo);
    });
  },
);

/** Domina el objetivo sin repetir ítems: los que ya tienen intento se dejan, para que O1 siga con 20 intentos. */
function dominarSinRepetir(actual: Mundo, objetivo: string): void {
  const items = actual.contenido().itemsDe(objetivo);
  items.forEach((item) => {
    if (!actual.intentos.has(item.id)) {
      responder(actual, { item: item.id, correcta: true });
    }
  });
  aceptado(actual.aplicacion().evaluarObjetivo({ dominio: actual.dominio, objetivo }));
}

Given('que en la copia {ids} están dominados y la fase es {texto}', (objetivos: string[], fase: string) => {
  const actual = mundo();
  actual.preparar(() => {
    objetivos.forEach((objetivo) => {
      dominarSinRepetir(actual, objetivo);
    });
    aceptado(actual.aplicacion().evaluarFase({ dominio: actual.dominio }));
    assert.equal(progresoCompleto(actual).fase, aFase(fase));
    subirLaCopia(actual);
  });
});

/** El ítem, si es del objetivo que dice el escenario; si no, el paso falla. */
function itemDelObjetivo(actual: Mundo, item: string, objetivo: string): string {
  assert.equal(actual.contenido().item(item).objetivo, objetivo, `${item} no es de ${objetivo}`);
  return item;
}

// Con SM-2 el primer acierto de un ítem de tipo «hecho» programa el repaso para el día siguiente (PLAN-2.1):
// el reloj empieza el día anterior, antes que cualquier respuesta de la preparación.
Given(
  'que en la copia hay un repaso de {item} de {objetivo} programado para el {fecha}',
  (item: string, objetivo: string, fecha: string) => {
    const actual = mundo();
    const respuesta = new Date(instanteUtc(fecha, HORA_DEL_REPASO).getTime() - MS_POR_DIA);
    actual.prepararAntes(() => {
      actual.contenido().asegurarItem(item, objetivo);
      actual.establecerParametro('planificador_algoritmo', { principal: 'sm2', alternativa: 'fsrs' });
      actual.reloj.fijar(respuesta);
    });
  },
);

/**
 * La persona responde en la app del móvil, que abre en este momento; con la confianza declarada, el intento está completo
 * (CALI-1.1) y se guarda antes de que vea el feedback. Presenta el ítem y recoge la respuesta, y la persona cierra la app
 * antes de declarar la confianza si `conConfianza` es falso.
 */
function responderEnLaApp(item: string, objetivo: string, conConfianza: boolean): void {
  const actual = mundo();
  actual.preparar(() => {
    actual.contenido().asegurarItem(item, objetivo);
    // El diagnóstico previo ya lo terminó la preparación con la persona 0; la app lo hereda del `progreso.json`.
    const app = actual.abrirLaApp();
    actual.pantallas.app = app;
    const dominio = actual.dominio;
    const peticion = { dominio, item: itemDelObjetivo(actual, item, objetivo), contexto: 'practica' } as const;
    aceptado(app.presentarItem(peticion));
    aceptado(app.responderItem({ ...peticion, respuesta: respuestaPara(actual.contenido().item(item), true) }));
    if (conConfianza) {
      aceptado(app.declararConfianza({ dominio, item, confianza: actual.confianza }));
    }
  });
}

Given(
  'que la persona responde {item} de {objetivo} en la app y declara su confianza',
  (item: string, objetivo: string) => {
    responderEnLaApp(item, objetivo, true);
  },
);

Given(
  'que la persona responde {item} de {objetivo} en la app sin declarar su confianza',
  (item: string, objetivo: string) => {
    responderEnLaApp(item, objetivo, false);
  },
);

// Presenta el ítem y recoge la respuesta, pero la persona cierra la aplicación antes de declarar la confianza.
Given('que la persona responde {item} de {objetivo} sin declarar su confianza', (item: string, objetivo: string) => {
  const actual = mundo();
  actual.preparar(() => {
    actual.contenido().asegurarItem(item, objetivo);
    const app = actual.aplicacion();
    const peticion = {
      dominio: actual.dominio,
      item: itemDelObjetivo(actual, item, objetivo),
      contexto: 'practica',
    } as const;
    aceptado(app.presentarItem(peticion));
    aceptado(app.responderItem({ ...peticion, respuesta: respuestaPara(actual.contenido().item(item), true) }));
  });
});

When('se reinicia el servidor', () => {
  mundo().reiniciarServidor();
});

When('la persona abre la pantalla {texto}( en el propio PC)', abrirLaPantalla);

/** Cierra la app del móvil y la abre otra vez sobre los mismos ficheros. */
function cerrarYAbrirLaApp(): Mundo {
  const actual = mundo();
  actual.listo();
  actual.pantallas.app = actual.abrirLaApp();
  return actual;
}

// El feedback lo muestra la app a quien responde, y cerrarla mata esa pantalla: solo hace falta que el ítem se respondiera.
When('la app se cierra sin que la persona haya visto el feedback de {item}', (item: string) => {
  assert.ok(mundo().pantallas.app !== undefined, `La persona no respondió ${item} en la app`);
  cerrarYAbrirLaApp();
});

When('la app se cierra', cerrarYAbrirLaApp);

/** Los intentos del dominio en `respuestas.csv`: los de la app del móvil si el escenario abrió una, y si no, los del PC. */
function intentosRegistrados(): readonly FilaCsv[] {
  const actual = mundo();
  const app = actual.pantallas.app;
  if (app === undefined) {
    return filasDelDominio(actual, 'respuestas.csv');
  }
  const csv = leerCsv(aceptado(app.exportarCsv({ fichero: 'respuestas.csv' })));
  return csv.filas.filter((fila) => fila['dominio'] === actual.dominio);
}

function intentosDe(objetivo: string, cantidad: number): void {
  const delObjetivo = intentosRegistrados().filter((fila) => fila['objetivo'] === objetivo);
  assert.equal(delObjetivo.length, cantidad, `Intentos de ${objetivo}`);
}

Then('{objetivo} tiene {int} intento(s) registrado(s)', intentosDe);

Then('{objetivo} tiene {int} intento(s) registrado(s) en la app', intentosDe);

Then('{objetivo} no tiene ningún intento registrado en la app', (objetivo: string) => {
  intentosDe(objetivo, 0);
});

Then('{ids} siguen dominados y la fase sigue siendo {texto}', (objetivos: string[], fase: string) => {
  const actual = mundo();
  objetivos.forEach((objetivo) => {
    assert.equal(progresoDe(actual, objetivo).estado, 'dominado', `${objetivo} ya no está dominado`);
  });
  assert.equal(progresoCompleto(actual).fase, aFase(fase));
});

Then(
  'el repaso de {item} de {objetivo} sigue programado para el {fecha}',
  (item: string, objetivo: string, fecha: string) => {
    const actual = mundo();
    assert.equal(soloFecha(siguienteRepaso(actual, itemDelObjetivo(actual, item, objetivo))), fecha);
  },
);

Then('es el intento de {item}', (item: string) => {
  assert.deepEqual(
    intentosRegistrados().map((fila) => fila['item']),
    [item],
  );
});

Then('{item} sigue sin intento', (item: string) => {
  assert.deepEqual(
    intentosRegistrados().filter((fila) => fila['item'] === item),
    [],
    `${item} tiene intentos registrados`,
  );
});

// --- PANT-3: los ajustes ---------------------------------------------------------------------------

Given('que la persona nunca ha cambiado sus ajustes', () => {
  const actual = mundo();
  actual.preparar(() => {
    assert.equal(actual.externos.ficheros.leer('preferencias.json'), undefined, 'Ya hay preferencias guardadas');
  });
});

When('abre la pantalla {texto}', abrirLaPantalla);

Given('que la persona cambia el tema a {texto} y apaga la vibración', (tema: string) => {
  const actual = mundo();
  actual.preparar(() => {
    aceptado(actual.aplicacion().cambiarPreferencias({ tema: aTema(tema), vibracion: false }));
  });
});

/** Las preferencias que muestra la pantalla de Ajustes que se abrió en el «Cuando». */
function preferenciasMostradas(): Preferencias {
  const pantalla = aceptado(presente(mundo().pantallas.pantalla, 'ninguna pantalla abierta'));
  if (pantalla.pantalla !== 'ajustes') {
    throw new Error(`La pantalla abierta es «${pantalla.pantalla}», no la de Ajustes`);
  }
  return pantalla.preferencias;
}

Then('el tema es {texto}', (tema: string) => {
  assert.equal(preferenciasMostradas().tema, aTema(tema));
});

Then('la vibración está encendida', () => {
  assert.equal(preferenciasMostradas().vibracion, true);
});

Then('la vibración está apagada', () => {
  assert.equal(preferenciasMostradas().vibracion, false);
});
