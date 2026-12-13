import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Tema } from '../../../src/aplicacion/pant/preferencias.ts';
import { MOTIVO_SIN_MATERIAL } from '../../../src/aplicacion/movil/movil.ts';
import { aModo } from '../soporte/acciones-de-temas.ts';
import { presente, rechazadoCon } from '../soporte/comprobar.ts';
import {
  abrirLaSesionDeRepasos,
  fijarElDiaDeLosRepasos,
  intentosEnElMovil,
  programarRepasosEnElMovilYEnElPc,
  sesionDeRepasosDelPc,
} from '../soporte/movil-practica.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';
import { itemsDe } from '../soporte/sesion.ts';

// Pasos de MOVI-4: sin conexión se practica con las reglas de siempre. La app del móvil es la persona 0 y el PC, la 1: el PC es
// la «lógica de siempre» con la que se compara (`soporte/movil-practica.ts`).

const FRASE_DE_CONECTARSE = 'conectarse a internet una vez';

// --- MOVI-4.1: los repasos del día son los del PC con los mismos datos ---
Given(
  'que hay repasos de {ids} de {ids} programados para el {fecha}',
  (items: string[], objetivos: string[], fecha: string) => {
    const actual = mundo();
    // Los ítems entran en el contenido antes de que el móvil congele su material: preparar corre después.
    items.forEach((item) => actual.contenido().asegurarItem(item, objetivos[0]));
    actual.preparar(() => {
      programarRepasosEnElMovilYEnElPc(actual, { items, fecha });
    });
  },
);

When('la persona abre la sesión de repasos el {fecha}', async (fecha: string) => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  fijarElDiaDeLosRepasos(actual, fecha);
  abrirLaSesionDeRepasos(actual, app);
});

When('la persona abre la sesión de repasos', async () => {
  const actual = mundo();
  abrirLaSesionDeRepasos(actual, await actual.listoAsincrono());
});

/** Los ítems que la app del móvil presentó en la sesión que abrió el «Cuando». */
function itemsPresentados(actual: Mundo): readonly string[] {
  return itemsDe(presente(actual.sesion, 'la sesión de repasos')).map((item) => item.id);
}

Then('los ítems de la sesión son {ids} de {ids}', (items: string[], objetivos: string[]) => {
  const actual = mundo();
  assert.deepEqual([...itemsPresentados(actual)].sort(), [...items].sort(), 'los ítems de la sesión de repasos');
  items.forEach((item) => {
    assert.equal(actual.contenido().item(item).objetivo, objetivos[0], `${item} no es de ${String(objetivos[0])}`);
  });
});

Then('son los mismos, en el mismo orden, que da la lógica de siempre con esos datos', () => {
  const actual = mundo();
  const delPc = itemsDe(sesionDeRepasosDelPc(actual)).map((item) => item.id);
  assert.ok(delPc.length > 0, 'la lógica de siempre no da ningún repaso: el escenario no prueba nada');
  assert.deepEqual(itemsPresentados(actual), delPc, 'los ítems del móvil, frente a los del PC');
});

// --- MOVI-4.2 y MOVI-4.3: lo practicado se guarda en el móvil con las reglas de guardado de siempre ---
Then('{ids} tiene {int} intentos registrados en el móvil', async (objetivos: string[], cantidad: number) => {
  const actual = mundo();
  await actual.listoAsincrono();
  objetivos.forEach((objetivo) => {
    const delObjetivo = intentosEnElMovil(actual).filter((fila) => fila['objetivo'] === objetivo);
    assert.equal(delObjetivo.length, cantidad, `intentos de ${objetivo} en el móvil`);
  });
});

Then('{ids} no tiene ningún intento registrado en el móvil', async (ids: string[]) => {
  const actual = mundo();
  await actual.listoAsincrono();
  ids.forEach((id) => {
    const encontrados = intentosEnElMovil(actual).filter((fila) => fila['objetivo'] === id || fila['item'] === id);
    assert.deepEqual(encontrados, [], `${id} tiene intentos registrados en el móvil`);
  });
});

Then('{ids} es {texto} y no tiene ningún intento registrado en el móvil', async (items: string[], estado: string) => {
  const actual = mundo();
  await actual.listoAsincrono();
  assert.equal(estado, 'nota dudosa', `el estado «${estado}» no es uno que sepa comprobar este paso`);
  items.forEach((item) => {
    const correccion = aceptado(
      actual.aplicacion().consultarCorreccionDePreguntaAbierta({ dominio: actual.dominio, item }),
    );
    assert.equal(correccion.notaDudosa, true, `${item} no tiene la nota dudosa`);
    assert.deepEqual(
      intentosEnElMovil(actual).filter((fila) => fila['item'] === item),
      [],
      `${item} tiene intentos registrados en el móvil`,
    );
  });
});

// --- MOVI-4.4: los ajustes se cambian sin conexión y se conservan ---
Given(
  'que la persona cambia el tema a {texto}, el modo a {texto} y apaga la vibración',
  (tema: string, modo: string) => {
    const actual = mundo();
    actual.preparar(() => {
      const app = actual.aplicacion();
      aceptado(app.elegirTema({ nombre: tema }));
      aceptado(app.cambiarPreferencias({ tema: aModo(modo), vibracion: false }));
    });
  },
);

Then('el tema es {texto}, el modo es {texto} y la vibración está apagada', async (tema: string, modo: string) => {
  const actual = mundo();
  const app = await actual.listoAsincrono();
  const modoElegido: Tema = aModo(modo);
  assert.deepEqual(
    { tema: app.consultarTemaElegido().nombre, modo: app.consultarPreferencias().tema },
    { tema, modo: modoElegido },
    'el tema y el modo del móvil',
  );
  assert.equal(app.consultarPreferencias().vibracion, false, 'la vibración sigue encendida');
});

// --- MOVI-4.5: sin haber recogido nunca el material hace falta conectarse una vez ---
Then('la app dice que para empezar tiene que conectarse a internet una vez', () => {
  const actual = mundo();
  rechazadoCon(actual.ultimoResultado, MOTIVO_SIN_MATERIAL);
  const rechazo = presente(actual.ultimoResultado, 'ninguna respuesta de la app');
  assert.ok(
    !rechazo.ok && rechazo.motivo.includes(FRASE_DE_CONECTARSE),
    'el aviso no dice que hay que conectarse una vez',
  );
});

Then('no le presenta ningún ítem', () => {
  const sesion = mundo().sesion;
  assert.deepEqual(sesion === undefined ? [] : itemsDe(sesion), [], 'la app presentó ítems');
});
