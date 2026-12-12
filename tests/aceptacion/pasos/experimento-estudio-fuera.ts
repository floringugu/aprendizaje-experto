import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { ContextoRespuesta } from '../../../src/aplicacion/comun/sesiones.ts';
import { progresoDe } from '../soporte/acciones.ts';
import { presente } from '../soporte/comprobar.ts';
import { filasDelDominio } from '../soporte/csv.ts';
import { OBJETIVO, avanzarHasta, irAlDia, itemsPorExperimento, pedirEtapa, plan } from '../soporte/experimento.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import { itemsDe } from '../soporte/sesion.ts';

// Pasos de CALI-9.6 a CALI-9.8, CALI-12.5 y CALI-13.1 a CALI-13.5 (los de CALI-9.1 a CALI-9.5 y CALI-13.4 están en
// `experimento-estudio.ts`): los ítems del experimento no salen en otra parte, y fuera del estudio de la mitad
// releída la persona siempre recuerda antes de ver la respuesta.

const ITEMS_INTERCALABLES = 4;
const PERSONA_SIN_DIAGNOSTICO = 1;
const FEEDBACK_DE_I1 = 'Porque b cumple la regla R1.';
/** Dónde se le puede presentar un ítem fuera del estudio de la mitad releída (CALI-13.2), con su contexto. */
const FUERA_DEL_ESTUDIO: readonly (readonly [string, ContextoRespuesta])[] = [
  ['en un repaso programado', 'repaso'],
  ['en una sesión intercalada', 'intercalado'],
  ['en una prueba de retención', 'retencion'],
  ['en un intento de exploración', 'exploracion'],
  ['en una prepregunta', 'prepregunta'],
];
const CLAVES_DEL_ITEM_RELEIDO = ['id', 'enunciado', 'opciones', 'respuestaCorrecta', 'explicacion', 'esperaMinima'];
// --- CALI-9.6: hasta la prueba, los ítems del experimento no salen en ninguna otra parte ------------------

Given('que {item} es uno de los ítems del experimento', (item: string) => {
  plan(mundo()).lugares.set(item, 'cualquiera');
  pedirEtapa(mundo(), 'empezado');
});

/**
 * La aplicación prepara una sesión; lo que presenta queda anotado para «{item} no se presenta» (`reservados-mast.ts`).
 * Un repaso, una prueba de retención o una sesión intercalada pueden no tener nada que presentar y rechazarse; la
 * sesión de práctica siempre tiene ítems de otros objetivos.
 */
function prepararSesion(tipo: 'practica' | 'repaso' | 'retencion', grupo?: string): void {
  const actual = mundo();
  avanzarHasta(actual, 'empezado');
  const filtro = grupo === undefined ? {} : { grupo };
  const sesion = actual.aplicacion().iniciarSesion({ dominio: actual.dominio, tipo, ...filtro });
  if (sesion.ok) {
    actual.sesion = sesion.valor;
    actual.recuperacion.presentaciones.push(...itemsDe(sesion.valor));
  } else {
    assert.ok(tipo !== 'practica' || grupo !== undefined, `No hay sesión de práctica: ${sesion.motivo}`);
  }
}

When('la aplicación prepara una sesión de práctica', () => {
  prepararSesion('practica');
});

When('la aplicación prepara un repaso programado', () => {
  prepararSesion('repaso');
});

When('la aplicación prepara una prueba de retención', () => {
  prepararSesion('retencion');
});

When('la aplicación prepara una sesión intercalada', () => {
  const actual = mundo();
  avanzarHasta(actual, 'empezado');
  actual.contenido().hacerIntercalables(ITEMS_INTERCALABLES);
  const agrupada = actual.contenido().categorias.find((categoria) => categoria.grupo_parecidas !== undefined);
  prepararSesion('practica', presente(agrupada?.grupo_parecidas, 'una categoría con grupo de parecidas'));
});

Then('no hay ningún repaso de {item} programado', (item: string) => {
  const actual = mundo();
  const repasos = aceptado(actual.listo().consultarRepasos({ dominio: actual.dominio }));
  assert.deepEqual(
    repasos.filter((repaso) => repaso.item === item),
    [],
    `${item} tiene un repaso programado`,
  );
});

// --- CALI-9.7 y CALI-12.5: el experimento no da ningún ítem por respondido -----------------------------------

Given(
  'que O2 tiene {int} ítems no reservados, {int} respondidos y acertados, y {int} en el experimento sin ningún intento',
  (noReservados: number, respondidos: number, enElExperimento: number) => {
    assert.equal(noReservados - respondidos, enElExperimento, 'Las cuentas del escenario no cuadran');
    Object.assign(plan(mundo()), { noReservados, respondidos });
    pedirEtapa(mundo(), 'empezado');
  },
);

When('la persona acierta los 20 ítems de la prueba del experimento', () => {
  const actual = mundo();
  const mitad = itemsPorExperimento(actual) / 2;
  Object.assign(plan(actual).aciertos, { releida: mitad, recuperada: mitad });
  avanzarHasta(actual, 'terminado');
});

Then('los {int} ítems del experimento siguen sin ningún intento', (sinIntento: number) => {
  const actual = mundo();
  assert.equal(plan(actual).items.length, sinIntento, 'El experimento no tiene esos ítems');
  assert.equal(progresoDe(actual, OBJETIVO).itemsSinIntento, sinIntento, `Ítems sin ningún intento en ${OBJETIVO}`);
});

// --- CALI-9.8: si el estudio no termina el mismo día, se cancela ----------------------------------------------

Given('que el estudio empezó el {fecha} y le quedan presentaciones', (fecha: string) => {
  plan(mundo()).fecha = fecha;
  pedirEtapa(mundo(), 'empezado');
});

When('llega el {fecha}', (fecha: string) => {
  const actual = mundo();
  avanzarHasta(actual, 'empezado');
  irAlDia(actual, fecha);
});

Then('los ítems del experimento vuelven a la práctica normal', () => {
  const actual = mundo();
  const { items } = plan(actual);
  assert.notEqual(items.length, 0, 'El experimento no tenía ítems');
  items.forEach(({ item }) => {
    const presentado = actual.aplicacion().presentarItem({ dominio: actual.dominio, item, contexto: 'practica' });
    assert.ok(presentado.ok, `${item} no se puede presentar en la práctica`);
  });
  assert.ok(progresoDe(actual, OBJETIVO).itemsSinIntento >= items.length, 'Los ítems del experimento tienen intentos');
});

// --- CALI-13.1: la mitad releída se ve con su respuesta ---------------------------------------------------------

Given('que {item} está en la mitad releída de un experimento en curso', (item: string) => {
  const contenido = mundo().contenido();
  contenido.asegurarItem(item, OBJETIVO);
  contenido.cambiarItem(item, {
    respuesta: { opciones: ['a', 'b', 'c'], correcta: 'b' },
    feedback: FEEDBACK_DE_I1,
  });
  plan(mundo()).lugares.set(item, 'releida');
  pedirEtapa(mundo(), 'empezado');
});

Then('ve que la correcta es {texto} y el feedback {texto}', (correcta: string, feedback: string) => {
  const visto = presente(plan(mundo()).releido, 'el ítem releído');
  assert.equal(visto.respuestaCorrecta, correcta);
  assert.equal(visto.explicacion, feedback);
});

Then('no se le pide responder ni declarar su confianza', () => {
  const actual = mundo();
  const visto = presente(plan(actual).releido, 'el ítem releído');
  assert.deepEqual(
    Object.keys(visto).filter((clave) => !CLAVES_DEL_ITEM_RELEIDO.includes(clave)),
    [],
    'El ítem releído pide algo a la persona',
  );
  assert.deepEqual(presente(actual.presentado, 'el ítem presentado').acciones, [], 'Se le ofrece responder');
  assert.deepEqual(
    filasDelDominio(actual, 'respuestas.csv').filter((fila) => fila['item'] === visto.id),
    [],
    `${visto.id} tiene filas en respuestas.csv`,
  );
});

// --- CALI-13.2, CALI-13.3 y CALI-13.5: fuera del estudio de la mitad releída no hay modo releer ----------------

// La persona habitual ya hizo el diagnóstico (`listo()` lo termina): la sesión de práctica lo exige.
Given('que {item} no está en ningún experimento', (item: string) => {
  mundo().contenido().asegurarItem(item);
  mundo().listo();
});

FUERA_DEL_ESTUDIO.forEach(([donde, contexto]) => {
  When(`se le presenta {item} a la persona ${donde}`, (item: string) => {
    const actual = mundo();
    actual.presentado = aceptado(actual.listo().presentarItem({ dominio: actual.dominio, item, contexto }));
    actual.feedback = undefined;
  });
});

// El diagnóstico solo lo presenta a quien aún no lo ha hecho: otra persona, como en `reservados-mast.ts`.
When('se le presenta {item} a la persona en el diagnóstico', (item: string) => {
  const actual = mundo();
  actual.contenido().cambiarItem(item, { diagnostico: true });
  actual.listo();
  const app = actual.aplicacion(PERSONA_SIN_DIAGNOSTICO);
  aceptado(app.abrirDominio({ dominio: actual.dominio }));
  actual.presentado = aceptado(app.presentarItem({ dominio: actual.dominio, item, contexto: 'diagnostico' }));
  actual.feedback = undefined;
});

Given('que {item} está en la mitad releída de un experimento cuya prueba se hace hoy', (item: string) => {
  plan(mundo()).lugares.set(item, 'releida');
  pedirEtapa(mundo(), 'estudiado');
});

When('en la app del móvil la persona cancela el experimento', () => {
  const actual = mundo();
  avanzarHasta(actual, 'empezado');
  aceptado(actual.aplicacion().cancelarExperimento({ dominio: actual.dominio }));
});
