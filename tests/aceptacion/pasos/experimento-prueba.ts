import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { Mitad, PruebaDelExperimento } from '../../../src/aplicacion/cali/experimento.ts';
import { respuestaPara } from '../soporte/contenido.ts';
import { presente } from '../soporte/comprobar.ts';
import {
  avanzarHasta,
  diaDeLaPrueba,
  irAlDia,
  itemsPorExperimento,
  pedirEtapa,
  plan,
  seccion,
  seccionAbierta,
} from '../soporte/experimento.ts';
import type { Pantalla } from '../soporte/experimento.ts';
import { comprobarSinDatosDeMas } from '../soporte/experimento-resultado.ts';
import { aceptado, mundo } from '../soporte/mundo.ts';
import type { Mundo } from '../soporte/mundo.ts';

// Pasos de CALI-10 (la prueba del experimento: cuándo se puede hacer, qué presenta y que no caduca) y el «Cuando»
// de CALI-13.3. Los «Dado» anotan en el plan lo que ocurrió (`pedirEtapa`) y los «Cuando» llevan el experimento
// hasta la etapa que les toca con `avanzarHasta`; el reloj, que solo avanza, se pone en el día de la prueba después.

const ACCION_DE_RESPONDER = 'responder';
const ACCION_DE_HACER_LA_PRUEBA = 'hacer_la_prueba';
/** Lo que delataría de qué mitad es un ítem de la prueba. */
const DELATA_LA_MITAD = /mitad|releíd|releid|recuperad/i;
const PANTALLAS: Readonly<Record<string, Pantalla>> = { Hoy: 'hoy', Ajustes: 'ajustes' };
const MITADES: readonly Mitad[] = ['releida', 'recuperada'];

/** La persona llega al día de la prueba y la empieza; queda anotada en el plan. */
function empezarLaPrueba(actual: Mundo): PruebaDelExperimento {
  avanzarHasta(actual, 'estudiado');
  irAlDia(actual, diaDeLaPrueba(actual));
  const prueba = aceptado(actual.aplicacion().iniciarPrueba({ dominio: actual.dominio }));
  plan(actual).prueba = prueba;
  return prueba;
}

/** Se le presenta un ítem en la prueba, sea de la mitad que sea (CALI-10.7, CALI-13.3). */
function presentarEnLaPrueba(item: string): void {
  const actual = mundo();
  empezarLaPrueba(actual);
  actual.presentado = aceptado(
    actual.aplicacion().presentarItem({ dominio: actual.dominio, item, contexto: 'experimento_prueba' }),
  );
  actual.feedback = undefined;
}

// --- CALI-10.1 y CALI-10.2: la prueba queda programada a los días del plazo ---------------------------------

Given('que el estudio del experimento terminó el {fecha}', (fecha: string) => {
  plan(mundo()).fecha = fecha;
  pedirEtapa(mundo(), 'estudiado');
});

When('termina el estudio', () => {
  mundo().listo();
});

Then('la prueba del experimento queda programada para el {fecha}', (fecha: string) => {
  const enCurso = presente(seccion(mundo(), 'ajustes').enCurso, 'el experimento en curso');
  assert.equal(enCurso.aviso, `Prueba disponible el ${fecha}`);
});

// --- CALI-10.3 y CALI-10.4: la prueba se puede hacer desde la fecha ---------------------------------------------

function abrirElDia(fecha: string, nombre: string): void {
  const actual = mundo();
  // Primero se prepara el estudio, que va en su día; después la persona llega al de la fecha.
  actual.listo();
  irAlDia(actual, fecha);
  plan(actual).pantalla = presente(PANTALLAS[nombre], `la pantalla «${nombre}»`);
}

When('el {fecha} la persona abre la pantalla {texto}', abrirElDia);

// CALI-10.4: la prueba se hace en la app del móvil, y 10.3 sigue leyendo la pantalla sin decir dónde.
When('el {fecha} la persona abre la pantalla {texto} de la app del móvil', abrirElDia);

Then('no tiene ninguna opción para hacer la prueba', () => {
  const actual = mundo();
  const enCurso = presente(seccionAbierta(actual).enCurso, 'el experimento en curso');
  assert.ok(!enCurso.acciones.includes(ACCION_DE_HACER_LA_PRUEBA), 'Se ofrece hacer la prueba antes de la fecha');
  assert.equal(
    actual.aplicacion().iniciarPrueba({ dominio: actual.dominio }).ok,
    false,
    'La aplicación deja empezar la prueba antes de la fecha',
  );
});

Then('ve la prueba del experimento, de {int} ítems, lista para hacerse', (items: number) => {
  const enCurso = presente(seccionAbierta(mundo()).enCurso, 'el experimento en curso');
  assert.ok(enCurso.acciones.includes(ACCION_DE_HACER_LA_PRUEBA), 'No se ofrece hacer la prueba');
  assert.equal(enCurso.itemsDeLaPrueba, items);
  assert.equal(items, itemsPorExperimento(mundo()), 'La prueba no tiene los ítems de las dos mitades');
});

// --- CALI-10.5: la prueba hecha más tarde vale igual -----------------------------------------------------------

When('la persona hace y termina la prueba el {fecha}', (fecha: string) => {
  const actual = mundo();
  plan(actual).fechaDeLaPrueba = fecha;
  avanzarHasta(actual, 'terminado');
});

Then('el resultado se calcula igual que si se hubiera hecho el {fecha}', (disponible: string) => {
  const actual = mundo();
  const datos = plan(actual);
  const resultado = presente(datos.resultado, 'el resultado del experimento');
  assert.ok(diaDeLaPrueba(actual) > disponible, `La prueba no se hizo después del ${disponible}`);
  MITADES.forEach((mitad) => {
    const pila = presente(
      resultado.pilas.find((candidata) => candidata.mitad === mitad),
      `la pila de la mitad ${mitad}`,
    );
    assert.equal(pila.aciertos, datos.aciertos[mitad], `Aciertos de la mitad ${mitad}`);
    assert.equal(pila.total, itemsPorExperimento(actual) / 2, `Ítems de la mitad ${mitad}`);
  });
});

Then('dice {texto}', (texto: string) => {
  const resultado = presente(plan(mundo()).resultado, 'el resultado del experimento');
  assert.equal(resultado.plazo, texto);
});

// --- CALI-10.6: cada ítem una vez y sin decir de qué mitad es --------------------------------------------------

When('la persona hace la prueba', () => {
  empezarLaPrueba(mundo());
});

Then('se presentan {int} ítems, uno por cada ítem de las dos mitades', (total: number) => {
  const datos = plan(mundo());
  const { items } = presente(datos.prueba, 'la prueba del experimento');
  assert.equal(items.length, total);
  assert.deepEqual(
    [...items].sort(),
    datos.items.map((candidato) => candidato.item).sort(),
    'La prueba no tiene los ítems del experimento',
  );
});

Then('cada ítem se presenta una sola vez', () => {
  const { items } = presente(plan(mundo()).prueba, 'la prueba del experimento');
  assert.equal(new Set(items).size, items.length, 'La prueba repite algún ítem');
});

Then('la persona no ve de qué mitad es cada ítem', () => {
  const actual = mundo();
  const { items } = presente(plan(actual).prueba, 'la prueba del experimento');
  assert.doesNotMatch(JSON.stringify(plan(actual).prueba), DELATA_LA_MITAD, 'La prueba dice de qué mitad es un ítem');
  const primero = presente(items[0], 'el primer ítem de la prueba');
  const visto = aceptado(
    actual.aplicacion().presentarItem({ dominio: actual.dominio, item: primero, contexto: 'experimento_prueba' }),
  );
  assert.doesNotMatch(JSON.stringify(visto), DELATA_LA_MITAD, 'El ítem presentado dice de qué mitad es');
});

// --- CALI-10.7 y CALI-13.3: cada ítem se responde sin ayuda y con la confianza declarada --------------------

When('se le presenta {item} a la persona en la prueba del experimento', presentarEnLaPrueba);

Then('responde eligiendo entre las opciones {textos}, como en la práctica', (opciones: string[]) => {
  const visto = presente(mundo().presentado, 'el ítem presentado');
  assert.deepEqual(visto.opciones, opciones);
  assert.ok(visto.acciones.includes(ACCION_DE_RESPONDER), `Falta la acción «${ACCION_DE_RESPONDER}»`);
});

Then('no ve cuál es la correcta ni el feedback hasta haber declarado su confianza', () => {
  const actual = mundo();
  const visto = presente(actual.presentado, 'el ítem presentado');
  comprobarSinDatosDeMas(visto);
  const item = actual.contenido().item(visto.id);
  assert.ok(!JSON.stringify(visto).includes(item.feedback), 'Se ve el feedback');
  assert.equal(actual.feedback, undefined, 'La persona no ha respondido y ya hay feedback');
  // Al responder, la aplicación pide la confianza y todavía no enseña nada más (CALI-1.1).
  const recogida = aceptado(
    actual.aplicacion().responderItem({
      dominio: actual.dominio,
      item: visto.id,
      contexto: 'experimento_prueba',
      respuesta: respuestaPara(item, true),
    }),
  );
  assert.equal(recogida.esperandoConfianza, true, 'Tras responder se ve el feedback sin declarar la confianza');
});
